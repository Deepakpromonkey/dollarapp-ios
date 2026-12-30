import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import IconBadge, { type Tone } from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import PhotoCaptureModal from "@/components/PhotoCaptureModal";
import StopEventsCard from "@/components/loads/StopEventsCard";
import OtpInput from "@/components/signup/OtpInput";
import { useAppTheme } from "@/hooks/useAppTheme";
import type { StopProgress } from "@/hooks/useStopProgress";
import { ApiError, api } from "@/lib/api";
import { invalidate, onInvalidate } from "@/lib/invalidate";
import { friendlyError, loadApi } from "@/lib/loadApi";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import {
  ensureForegroundLocation,
  getPositionWithin,
  hasPreciseLocation,
  NO_POSITION_MESSAGE,
  PRECISE_LOCATION_MESSAGE,
  type LocationAccess,
} from "@/utils/currentPosition";
import { shrinkPhoto } from "@/utils/photos";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, StyleSheet, View } from "react-native";

const OTP_LENGTH = 6;

/*
| What the driver has filled in for a stop, kept outside the card.
|
| The card can be rebuilt while the driver is busy with it (the screen around
| it refreshing), and a rebuilt card used to start blank: the paperwork photo
| just taken was gone, and "Complete delivery" asked for it again. This lives
| in memory, so it survives a rebuilt card but not the whole app being closed.
| Kept per load and stop, dropped once the stop is done or the driver signs out.
*/
interface StopDraft {
  podUri: string | null;
  receiverName: string;
  condition: DeliveryCondition | null;
  seal: string;
}

type DeliveryCondition = "Clean" | "Claused";

const drafts = new Map<string, StopDraft>();
onInvalidate("session", () => drafts.clear());

/*
| The stop's code was texted to the contact: where it went (masked by the
| API) and when it may be sent again. Kept beside the drafts for the same
| reason, so a rebuilt card still says the code is on its way.
*/
interface CodeSend {
  sentTo: string | null;
  resendAt: number;
}

const codeSends = new Map<string, CodeSend>();
onInvalidate("session", () => codeSends.clear());

/* A route the server does not have yet (the app updated before the API): not the stop's fault. */
const isMissingRoute = (err: unknown) =>
  err instanceof ApiError && err.status === 404 && /could not be found|^not found\.?$/i.test(err.message);

/** "0:42", for the wait before the code can be texted again. */
const formatWait = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/*
| Why "Mark arrival" could not use the driver's location, shown under the
| button. A refused permission is final (App Review 5.1.1(iv)): no alert and no
| automatic trip to Settings, only this static text with a Settings button the
| driver can use or ignore. Precise Location switched off is shown the same
| way: only the driver can switch it back on, in Settings.
*/
type LocationIssue = Exclude<LocationAccess, "ok"> | "approximate";

const LOCATION_ISSUE_TEXT: Record<LocationIssue, string> = {
  denied: "Location access is required to mark arrival. Enable it in Settings to continue.",
  services_off: "Location Services are off. Turn them on in Settings to mark arrival.",
  approximate: PRECISE_LOCATION_MESSAGE,
};

interface Props {
  shipmentUuid: string;
  stop: StopProgress;
  /** Called with the stop list the action returned, so the screen can show it straight away. */
  onAdvance: (stops: StopProgress[]) => void;
  equipmentVerified?: boolean;
}

/*
| After an arrival or a completed stop, the journey ("trip") and the load lists
| ("shipments": activation, Active/Past) are announced as stale here, where the
| change is made. Answers to a stop's questions are announced by
| StopEventsCard itself, so it is not handed a refresh callback as well.
*/
export default function StopActionCard({
  shipmentUuid,
  stop,
  onAdvance,
  equipmentVerified = true,
}: Props) {
  const theme = useAppTheme();

  const draftKey = `${shipmentUuid}:${stop.stop_id}`;
  const saved = drafts.get(draftKey);

  const [busy, setBusy] = useState(false);
  const [locationIssue, setLocationIssue] = useState<LocationIssue | null>(null);
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [otpError, setOtpError] = useState(false);
  const [seal, setSeal] = useState(saved?.seal ?? "");
  const [receiverName, setReceiverName] = useState(saved?.receiverName ?? "");
  /*
  | Nothing is chosen until the driver chooses. "Clean" used to be picked
  | already, and a driver in a hurry who never touched it recorded damaged
  | freight as delivered clean.
  */
  const [condition, setCondition] = useState<DeliveryCondition | null>(saved?.condition ?? null);
  const [podUri, setPodUri] = useState<string | null>(saved?.podUri ?? null);
  const [cameraOpen, setCameraOpen] = useState(false);
  /* A picked photo is being shrunk; completing now would send the previous one. */
  const [preparingPhoto, setPreparingPhoto] = useState(false);

  useEffect(() => {
    drafts.set(draftKey, { podUri, receiverName, condition, seal });
  }, [draftKey, podUri, receiverName, condition, seal]);

  const [codeSend, setCodeSend] = useState<CodeSend | null>(() => codeSends.get(draftKey) ?? null);
  const [sendingCode, setSendingCode] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [clock, setClock] = useState(() => Date.now());

  // Ticks only while a wait is running, for the "Send again in 0:42" countdown.
  const resendAt = codeSend?.resendAt ?? 0;
  useEffect(() => {
    if (resendAt <= Date.now()) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setClock(t);
      if (t >= resendAt) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);
  const resendIn = Math.max(0, Math.ceil((resendAt - clock) / 1000));

  /*
  | The server keeps a code it has accepted. When the photo upload after it
  | failed, the server finishes the stop without the code, but this card asked
  | for it again, and by then the receiver had usually left.
  */
  const codeAccepted = !!stop.otp_verified_at;
  const needsOtp = stop.requires_otp && !codeAccepted;

  const where = [stop.stop_name, stop.city, stop.state]
    .filter(Boolean)
    .join(", ");

  const openEquipmentVerification = () =>
    router.push({
      pathname: "/trip/equipment-verification",
      // Stop cards are shown only for a load My Trip already knows is activated.
      params: { uuid: shipmentUuid, activated: "1" },
    });

  const remember = (send: CodeSend) => {
    codeSends.set(draftKey, send);
    setClock(Date.now());
    setCodeSend(send);
  };

  /*
  | Text the stop's code to the contact there: the code the broker's system
  | made with the load, to the number the broker entered. The driver never
  | sees it; the contact reads it out and the driver types it in below.
  */
  const sendCode = async () => {
    if (sendingCode || resendIn > 0) return;
    setSendingCode(true);
    setCodeError(null);
    try {
      const res = await loadApi.sendStopCode(shipmentUuid, stop.stop_id);
      const data = res.data?.data;
      const wait = Number(data?.resend_in_seconds);
      remember({
        sentTo: data?.sent_to ?? null,
        resendAt: Date.now() + (Number.isFinite(wait) && wait > 0 ? wait : 60) * 1000,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        // Sent a moment ago (from this card before a rebuild, say): wait as the API says.
        const wait = Number((err.body as { data?: { retry_after?: unknown } } | undefined)?.data?.retry_after);
        if (Number.isFinite(wait) && wait > 0) {
          remember({ sentTo: codeSend?.sentTo ?? null, resendAt: Date.now() + wait * 1000 });
        }
        setCodeError(err.message);
      } else if (isMissingRoute(err)) {
        setCodeError("Texting the code isn't available yet. Ask the contact or your broker for it.");
      } else {
        setCodeError(friendlyError(err, "The code could not be sent. Try again."));
      }
    } finally {
      setSendingCode(false);
    }
  };

  // The load page is where the Activate button lives.
  const openLoad = () =>
    router.push({ pathname: "/loads/[id]", params: { id: shipmentUuid } });

  const fail = (err: unknown, fallback: string) => {
    const message = err instanceof Error ? err.message : fallback;

    /*
    | Arriving at (or completing) a stop on a load that was never started is
    | refused with "Activate this load before starting the journey." Saying so
    | was not enough on its own: the driver standing at the dock still had to
    | work out where the Activate button was. Offer the way there.
    */
    const needsActivation =
      err instanceof ApiError && err.status === 400 && /activate/i.test(err.message);

    if (needsActivation) {
      Alert.alert(
        "Start this load first",
        "This load hasn't been activated yet. Open the load and tap Activate Load, then mark your arrival.",
        [
          { text: "Not now", style: "cancel" },
          { text: "Open load", onPress: openLoad },
        ],
      );
      return;
    }

    const isEquipmentGate =
      err instanceof ApiError &&
      err.status === 422 &&
      /equipment|vin|tractor|trailer/i.test(err.message);

    if (isEquipmentGate) {
      Alert.alert("Verify your equipment first", message, [
        { text: "Not now", style: "cancel" },
        { text: "Take photos", onPress: openEquipmentVerification },
      ]);
      return;
    }

    Alert.alert("Could not continue", message);
  };

  /*
  | Ask the server whether an action that looked like it failed went through.
  |
  | A slow photo upload can time out on the phone after the server has saved
  | it: the driver saw "Network Error", tried again, and was told the load was
  | already complete. If the server shows the stop done, it is done — move on.
  |
  | Only outcomes that could hide a success are checked: no answer at all, a
  | server or proxy error, or the server saying the stop has moved on. A wrong
  | code or being too far away is a plain "no" and is shown straight away. No
  | answer, or a gateway error, may still be finishing, so those look twice.
  */
  const confirmedOnServer = async (
    done: (s: StopProgress) => boolean,
    err: unknown,
  ): Promise<boolean> => {
    if (!(err instanceof ApiError)) return false;
    const unclear =
      err.status === 0 ||
      err.status >= 500 ||
      (err.status === 422 && /already complete|done in order/i.test(err.message));
    if (!unclear) return false;

    const stillFinishing = err.status === 0 || [502, 503, 504].includes(err.status);
    for (const wait of stillFinishing ? [0, 4000] : [0]) {
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      try {
        const res = await api.get<{ data: { stops: StopProgress[] } }>(
          `/shipments/${shipmentUuid}/progress`,
          { timeout: 8000 },
        );
        const stops = res.data?.data?.stops ?? [];
        const mine = stops.find((s) => s.stop_id === stop.stop_id);
        if (mine && done(mine)) {
          onAdvance(stops);
          invalidate("trip", "shipments");
          return true;
        }
      } catch {
        // Could not ask; fall back to reporting the original failure.
      }
    }
    return false;
  };

  const arrive = async () => {
    setBusy(true);
    setLocationIssue(null);
    try {
      /*
      | Only the foreground permission: marking arrival needs one fix, not
      | "Always". Tracking asks for that elsewhere; demanding it here kept a
      | driver standing at the dock from checking in.
      */
      const access = await ensureForegroundLocation();
      if (access !== "ok") {
        setLocationIssue(access);
        return;
      }

      /*
      | The server checks the driver is within 500 m. With Precise Location
      | off, iOS gives a position that can be kilometres off, and the rough fix
      | this used to ask for could be a few hundred metres off: the driver at
      | the dock was told "too far away". Nothing is asked here: only the
      | driver can switch it back on, so the text under the button says how.
      */
      if (!(await hasPreciseLocation())) {
        setLocationIssue("approximate");
        return;
      }

      const position = await getPositionWithin(Location.Accuracy.High);
      if (!position) {
        throw new Error(NO_POSITION_MESSAGE);
      }

      const res = await api.post<{ data: { stops: StopProgress[] } }>(
        `/shipments/${shipmentUuid}/stops/${stop.stop_id}/arrive`,
        {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
      );

      onAdvance(res.data?.data?.stops ?? []);
      invalidate("trip", "shipments");
    } catch (err) {
      if (await confirmedOnServer((s) => !!s.arrived_at, err)) return;
      fail(err, "Arrival was not recorded.");
    } finally {
      setBusy(false);
    }
  };

  /*
  | For paperwork photographed earlier; the in-app camera is the normal way.
  | "Compatible" has iOS hand over a JPEG instead of the HEIC it stores, which
  | the server rejects. The system picker needs no photo-library permission.
  */
  const choosePodFromPhotos = async () => {
    if (busy || preparingPhoto) return;
    try {
      const ImagePicker = await import("expo-image-picker");
      const result = await ImagePicker.launchImageLibraryAsync({
        quality: 0.6,
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (!result.canceled && result.assets?.length) {
        setPreparingPhoto(true);
        setPodUri(await shrinkPhoto(result.assets[0].uri));
      }
    } catch (err) {
      fail(err, "Could not open your photos.");
    } finally {
      setPreparingPhoto(false);
    }
  };

  const complete = async () => {
        if (preparingPhoto) return;
        const code = otp.join("");
        if (needsOtp && code.length !== OTP_LENGTH) {
            setOtpError(true);
            setTimeout(() => setOtpError(false), 700);
            return;
        }

        // Name only what is missing: "needs a photo" when the photo is there sent drivers to retake it.
        if (stop.is_final && !podUri) {
            Alert.alert("Almost there", "Take a photo of the paperwork first.");
            return;
        }
        if (stop.is_final && !receiverName.trim()) {
            Alert.alert("Almost there", "Enter the receiver's printed name.");
            return;
        }
        if (stop.is_final && !condition) {
            Alert.alert("Almost there", "Choose the delivery condition: Clean or Claused.");
            return;
        }

        setBusy(true);
        try {
            const form = new FormData();

            // 👇 FIX: Prevent React Native Network Error on empty FormData
            form.append("device_platform", "mobile");

            // Only a code still needed is sent; an accepted one is kept by the server.
            if (needsOtp) {
                form.append("otp", code);
            }

            if (stop.stop_type === "Pickup" && seal.trim()) {
                form.append("seal_number", seal.trim());
            }

            if (stop.is_final) {
                form.append("delivery_condition", condition!);
                form.append("receiver_printed_name", receiverName.trim());
                form.append("pod_image", {
                    uri: podUri!,
                    name: "pod.jpg",
                    type: "image/jpeg",
                } as unknown as Blob);
            }

            const res = await api.upload<{
                data: { stops: StopProgress[] };
            }>(`/shipments/${shipmentUuid}/stops/${stop.stop_id}/complete`, form);

            setOtp(Array(OTP_LENGTH).fill(""));
            drafts.delete(draftKey);
            onAdvance(res.data?.data?.stops ?? []);
            invalidate("trip", "shipments");
        } catch (err) {
            if (await confirmedOnServer((s) => !!s.completed_at, err)) {
                drafts.delete(draftKey);
                return;
            }
            fail(err, "This stop was not completed.");
        } finally {
            setBusy(false);
        }
    };

  /*
  | The badge beside the stop's name says what the stop wants now: blue to go,
  | amber when something must be done first, green once done, grey while it
  | waits its turn. Looks only: what shows below is decided as before.
  */
  const badge: { icon: IconName; tone: Tone } =
    stop.next_action === "done"
      ? { icon: "check-circle-outline", tone: "green" }
      : stop.next_action === "waiting"
        ? { icon: "lock-outline", tone: "grey" }
        : stop.next_action === "answer_questions"
          ? { icon: "comment-question-outline", tone: "amber" }
          : stop.next_action === "arrive"
            ? equipmentVerified
              ? { icon: "map-marker-radius-outline", tone: "brand" }
              : { icon: "truck-check-outline", tone: "amber" }
            : stop.is_final
              ? { icon: "package-variant-closed-check", tone: "brand" }
              : { icon: "truck-fast-outline", tone: "brand" };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBadge icon={badge.icon} tone={badge.tone} />
        <View style={styles.headerText}>
          <Chip
            label={`Stop ${stop.stop_number}: ${stop.stop_type}${stop.is_final ? " (final)" : ""}`}
            tone={stop.stop_type === "Pickup" ? "brand" : "green"}
          />
          <AppText variant="h3" style={{ color: theme.text }}>
            {where || `Stop ${stop.stop_number}`}
          </AppText>
        </View>
      </View>

      {stop.comment_to_driver ? (
        <View style={[styles.panel, { backgroundColor: theme.cardSecondary }]}>
          <MaterialCommunityIcons
            name="information-outline"
            size={18}
            color={theme.accentText}
            style={styles.panelIcon}
          />
          <AppText
            variant="caption"
            style={{ color: theme.text, flex: 1 }}
          >
            {stop.comment_to_driver}
          </AppText>
        </View>
      ) : null}

      {stop.next_action === "arrive" && (
        <>
          {equipmentVerified ? (
            <>
              <AppText
                variant="caption"
                style={{ ...styles.body, color: theme.secondaryText }}
              >
                Get within 500 m of this stop, then mark your arrival.
              </AppText>
              <AppButton
                title={busy ? "Checking your location..." : "Mark arrival"}
                icon="map-marker-check-outline"
                onPress={arrive}
                loading={busy}
                style={styles.mainAction}
              />
              {locationIssue && (
                <View style={[styles.notice, { backgroundColor: theme.dangerTint }]}>
                  <View style={styles.noticeRow}>
                    <MaterialCommunityIcons
                      name="map-marker-off-outline"
                      size={20}
                      color={theme.dangerText}
                      style={styles.panelIcon}
                    />
                    <AppText
                      variant="caption"
                      style={{ color: theme.dangerText, fontFamily: Fonts.medium, flex: 1 }}
                    >
                      {LOCATION_ISSUE_TEXT[locationIssue]}
                    </AppText>
                  </View>
                  <AppButton
                    title="Open Settings"
                    icon="cog-outline"
                    variant="secondary"
                    onPress={() => Linking.openSettings()}
                    style={{ ...styles.action, backgroundColor: theme.card }}
                  />
                </View>
              )}
            </>
          ) : (
            <>
              <AppText
                variant="caption"
                style={{ ...styles.body, color: theme.secondaryText }}
              >
                Photograph the VIN, tractor and trailer before marking arrival.
              </AppText>
              <AppButton
                title="Verify equipment"
                icon="camera-outline"
                onPress={openEquipmentVerification}
                style={styles.mainAction}
              />
            </>
          )}
        </>
      )}

      {stop.next_action === "answer_questions" && (
        <>
          <View style={[styles.panel, { backgroundColor: theme.warningTint }]}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={18}
              color={theme.warningText}
              style={styles.panelIcon}
            />
            <AppText
              variant="caption"
              style={{ color: theme.warningText, fontFamily: Fonts.semiBold, flex: 1 }}
            >
              {stop.events_outstanding} question
              {stop.events_outstanding === 1 ? "" : "s"} must be answered before
              you can leave this stop.
            </AppText>
          </View>
          {/*
          | Flat inside this card: the questions draw their own 16 side padding,
          | so they are pulled out to the card's edges and line up with the rest.
          */}
          <View style={styles.events}>
            <StopEventsCard
              shipmentUuid={shipmentUuid}
              stopId={stop.stop_id}
              title="Questions for this stop"
            />
          </View>
        </>
      )}

      {(stop.next_action === "verify_and_depart" ||
        stop.next_action === "complete_with_pod") && (
        <>
          {stop.requires_otp && codeAccepted ? (
            <View style={[styles.panel, { backgroundColor: theme.successTint }]}>
              <MaterialCommunityIcons
                name="check-circle"
                size={18}
                color={theme.successText}
                style={styles.panelIcon}
              />
              <AppText
                variant="caption"
                style={{ color: theme.successText, fontFamily: Fonts.semiBold, flex: 1 }}
              >
                The code for this stop was already accepted.
              </AppText>
            </View>
          ) : stop.requires_otp ? (
            <>
              <AppText
                variant="caption"
                style={{
                  ...styles.body,
                  color: theme.secondaryText,
                  marginBottom: 12,
                }}
              >
                The broker requires an OTP for this stop. Text the code to the
                contact, then type in the 6 digits they read out.
              </AppText>

              {codeSend ? (
                <View style={[styles.panel, styles.codeSent, { backgroundColor: theme.successTint }]}>
                  <MaterialCommunityIcons
                    name="message-check-outline"
                    size={18}
                    color={theme.successText}
                    style={styles.panelIcon}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText
                      variant="caption"
                      style={{ color: theme.successText, fontFamily: Fonts.semiBold }}
                    >
                      {codeSend.sentTo ? `Code sent to ${codeSend.sentTo}` : "Code sent to the contact"}
                    </AppText>
                    <AppText variant="caption" style={{ color: theme.successText }}>
                      Ask {stop.contact_name?.trim() || "them"} to read it out to you.
                    </AppText>
                  </View>
                </View>
              ) : null}

              {codeSend ? (
                <Pressable
                  onPress={sendCode}
                  disabled={sendingCode || resendIn > 0 || busy}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: sendingCode || resendIn > 0 || busy, busy: sendingCode }}
                  style={[styles.resendLink, (resendIn > 0 || busy) && { opacity: 0.5 }]}
                >
                  {sendingCode ? (
                    <ActivityIndicator size="small" color={theme.accentText} />
                  ) : (
                    <MaterialCommunityIcons name="refresh" size={16} color={theme.accentText} />
                  )}
                  <AppText variant="label" style={{ color: theme.accentText, fontFamily: Fonts.semiBold }}>
                    {resendIn > 0 ? `Send again in ${formatWait(resendIn)}` : "Send the code again"}
                  </AppText>
                </Pressable>
              ) : (
                <AppButton
                  title={
                    resendIn > 0
                      ? `Send again in ${formatWait(resendIn)}`
                      : stop.contact_name?.trim()
                        ? `Text the code to ${stop.contact_name.trim()}`
                        : "Text the code to the contact"
                  }
                  icon="message-text-outline"
                  variant="secondary"
                  onPress={sendCode}
                  loading={sendingCode}
                  disabled={resendIn > 0 || busy}
                  style={styles.sendCode}
                />
              )}

              {codeError ? (
                <AppText variant="caption" style={[styles.codeError, { color: theme.err }]}>
                  {codeError}
                </AppText>
              ) : null}

              <OtpInput
                value={otp}
                onChange={(v) => {
                  setOtp(v);
                  setOtpError(false);
                }}
                hasError={otpError}
                autoFocus={false}
              />
            </>
          ) : (
            <AppText
              variant="caption"
              style={{ ...styles.body, color: theme.secondaryText }}
            >
              No OTP is required for this stop. You may depart when ready.
            </AppText>
          )}

          {stop.stop_type === "Pickup" && (
            <View style={styles.field}>
              <AppText variant="label" style={{ ...styles.label, color: theme.text }}>
                Seal number
              </AppText>
              <AppInput
                value={seal}
                onChangeText={setSeal}
                editable={!busy}
                placeholder="Seal on the trailer"
              />
            </View>
          )}

          {stop.is_final && (
            <>
              <View style={styles.field}>
                <AppText variant="label" style={{ ...styles.label, color: theme.text }}>
                  Receiver&apos;s printed name
                </AppText>
                <AppInput
                  value={receiverName}
                  onChangeText={setReceiverName}
                  editable={!busy}
                  placeholder="Who signed for the load"
                />
              </View>

              <View style={styles.field}>
                <AppText variant="label" style={{ ...styles.label, color: theme.text }}>
                  Delivery condition
                </AppText>
                {/* Two choices, neither picked to start with; the chosen one turns blue. */}
                <View style={styles.row}>
                  {(["Clean", "Claused"] as const).map((option) => {
                    const chosen = condition === option;
                    return (
                      <Pressable
                        key={option}
                        onPress={() => setCondition(option)}
                        disabled={busy}
                        accessibilityRole="button"
                        accessibilityState={{ selected: chosen, disabled: busy }}
                        style={({ pressed }) => [
                          styles.choice,
                          {
                            backgroundColor: chosen ? theme.primaryButton : theme.card,
                            borderColor: chosen ? theme.primaryButton : theme.border,
                          },
                          busy && styles.dimmed,
                          pressed && styles.pressed,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={option === "Clean" ? "check-circle-outline" : "alert-circle-outline"}
                          size={20}
                          color={chosen ? theme.onPrimary : theme.secondaryText}
                        />
                        <AppText
                          variant="label"
                          style={{
                            fontFamily: Fonts.bold,
                            color: chosen ? theme.onPrimary : theme.text,
                          }}
                        >
                          {option}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
                <AppText
                  variant="caption"
                  style={{ color: theme.secondaryText, marginTop: 8 }}
                >
                  Clean: arrived fine. Claused: damage or shortage written on the paperwork.
                </AppText>
              </View>

              <View style={styles.field}>
                <AppText variant="label" style={{ ...styles.label, color: theme.text }}>
                  Proof of delivery
                </AppText>

                {podUri ? (
                  <>
                    <View
                      style={[styles.podPreview, { backgroundColor: theme.successTint }]}
                    >
                      <Image source={{ uri: podUri }} style={styles.podThumb} />
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.podAdded}>
                          <MaterialCommunityIcons
                            name="check-circle"
                            size={18}
                            color={theme.successText}
                          />
                          <AppText
                            variant="label"
                            style={{ color: theme.successText, fontFamily: Fonts.bold }}
                          >
                            Photo added
                          </AppText>
                        </View>
                        <AppText variant="caption" style={{ color: theme.secondaryText }}>
                          It is sent when you complete the delivery.
                        </AppText>
                      </View>
                    </View>

                    <AppButton
                      title="Retake photo"
                      icon="camera-retake-outline"
                      variant="secondary"
                      onPress={() => setCameraOpen(true)}
                      // Locked while sending: a photo swapped mid-upload looked attached but was not the one sent.
                      disabled={busy || preparingPhoto}
                      loading={preparingPhoto}
                      style={styles.action}
                    />
                  </>
                ) : (
                  // An empty photo slot: a dashed tile, tapped to open the camera.
                  <Pressable
                    onPress={() => setCameraOpen(true)}
                    // Locked while sending: a photo swapped mid-upload looked attached but was not the one sent.
                    disabled={busy || preparingPhoto}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: busy || preparingPhoto, busy: preparingPhoto }}
                    style={({ pressed }) => [
                      styles.podTile,
                      { borderColor: theme.border, backgroundColor: theme.cardSecondary },
                      busy && styles.dimmed,
                      pressed && styles.pressed,
                    ]}
                  >
                    {preparingPhoto ? (
                      <ActivityIndicator color={theme.accentText} />
                    ) : (
                      <>
                        <IconBadge icon="camera-outline" tone="brand" />
                        <AppText
                          variant="label"
                          style={{ color: theme.accentText, fontFamily: Fonts.bold }}
                        >
                          Take photo of the paperwork
                        </AppText>
                      </>
                    )}
                  </Pressable>
                )}

                <Pressable
                  onPress={choosePodFromPhotos}
                  disabled={busy || preparingPhoto}
                  hitSlop={8}
                  style={[styles.photosLink, (busy || preparingPhoto) && { opacity: 0.4 }]}
                >
                  <MaterialCommunityIcons
                    name="image-multiple-outline"
                    size={18}
                    color={theme.accentText}
                  />
                  <AppText
                    variant="label"
                    style={{ color: theme.accentText }}
                  >
                    or choose from your photos
                  </AppText>
                </Pressable>
              </View>

              <PhotoCaptureModal
                visible={cameraOpen}
                title="Proof of delivery"
                onCaptured={(photo) => {
                  setPodUri(photo.uri);
                  setCameraOpen(false);
                }}
                onClose={() => setCameraOpen(false)}
              />
            </>
          )}

          <AppButton
            title={
              busy
                ? "Submitting..."
                : stop.is_final
                  ? "Complete delivery"
                  : "Confirm and depart"
            }
            icon={stop.is_final ? "check-circle-outline" : "truck-fast-outline"}
            onPress={complete}
            loading={busy}
            disabled={preparingPhoto}
            style={styles.mainAction}
          />
        </>
      )}

      {stop.next_action === "done" && (
        <View style={styles.chipRow}>
          <Chip label="Completed" tone="green" icon="check-circle" />
          {stop.seal_number ? (
            <Chip label={`Seal ${stop.seal_number}`} tone="grey" icon="seal-variant" />
          ) : null}
        </View>
      )}

      {stop.next_action === "waiting" && (
        <AppText
          variant="caption"
          style={{ ...styles.body, color: theme.secondaryText }}
        >
          Finish the stops before this one first.
        </AppText>
      )}
    </Card>
  );
}

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const styles = StyleSheet.create({
  // A white card on the sheet's pale page, one per stop.
  card: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  // The badge, then the stop chip over the stop's name.
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  headerText: { flex: 1, minWidth: 0, alignItems: "flex-start", gap: 6 },
  body: { marginTop: 12 },
  // A tinted line inside the card: the broker's note, open questions, a code already accepted.
  panel: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: Radius.sm,
    padding: 12,
    marginTop: 12,
  },
  panelIcon: { marginTop: 1 },
  // Why the location could not be used, with the way to fix it.
  notice: {
    borderRadius: Radius.sm,
    padding: 12,
    marginTop: 12,
  },
  noticeRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  // Pulled out by the card's padding; its own bottom space stands in for some of the card's.
  events: { marginTop: 12, marginHorizontal: -16, marginBottom: -8 },
  // Texting the stop's code: the button, the "sent" line, the resend link, any error.
  sendCode: { marginBottom: 16 },
  codeSent: { marginTop: 0 },
  resendLink: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginTop: 10,
    marginBottom: 16,
  },
  codeError: { marginTop: -8, marginBottom: 16 },
  // The one big blue button of the step.
  mainAction: { marginTop: 16 },
  action: { marginTop: 12 },
  field: { marginTop: 18 },
  label: { marginBottom: 8 },
  row: { flexDirection: "row", gap: 12 },
  // Clean / Claused: white tiles with an edge, the chosen one blue.
  choice: {
    flex: 1,
    height: 52,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dimmed: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  podPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: Radius.md,
    padding: 12,
  },
  podThumb: { width: 64, height: 64, borderRadius: Radius.xs },
  podAdded: { flexDirection: "row", alignItems: "center", gap: 6 },
  podTile: {
    minHeight: 124,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
  },
  photosLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "center",
    marginTop: 12,
    paddingVertical: 6,
  },
});
