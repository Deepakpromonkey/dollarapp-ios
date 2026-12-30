import { Fonts } from "@/constants/fonts";
import { Palette, Radius } from "@/constants/theme";
import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import { LiveCamera, type CaptureResult } from "@/components/LiveCamera";
import NavHeader from "@/components/NavHeader";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import StickyFooter from "@/components/ui/StickyFooter";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useShipments } from "@/hooks/useShipments";
import { api, ApiError } from "@/lib/api";
import { invalidate } from "@/lib/invalidate";
import { friendlyError } from "@/lib/loadApi";
import { extractVin } from "@/utils/ocr";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import TextRecognition from "@react-native-ml-kit/text-recognition";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type CameraTarget = "vin_image" | "tractor_image" | "trailer_image" | null;
type Slot = Exclude<CameraTarget, null>;

const SLOTS: Slot[] = ["vin_image", "tractor_image", "trailer_image"];

const SLOT_LABELS: Record<Slot, string> = {
    vin_image: "VIN plate photo",
    tractor_image: "Tractor image",
    trailer_image: "Trailer image",
};

/* How long Confirm waits for text still being read before sending without it. */
const TEXT_WAIT_MS = 15_000;

/*
| Far beyond anything a plate produces, but a photo of a page of print can run
| to thousands of characters, and the API should not reject the photos' text
| for being long.
*/
const MAX_TEXT_LENGTH = 5000;

const EMPTY_SLOTS = { vin_image: null, tractor_image: null, trailer_image: null };
const EMPTY_TEXTS = { vin_image: "", tractor_image: "", trailer_image: "" };
const IDLE_SLOTS = { vin_image: false, tractor_image: false, trailer_image: false };

/*
 * Loads whose equipment photos this session has already uploaded.
 *
 * Keyed by shipment, not a single boolean. A bare flag stayed true for the rest
 * of the session once any load had been verified, so the next load rendered its
 * stop cards as though it had been photographed too — and "Mark arrival" then
 * failed on the server with a message the card offered no way to act on. Which
 * is exactly what a driver sees as "it asks for the VIN but there is no button".
 *
 * Only an optimistic echo of what the server already knows, so the UI can move
 * on without waiting for the next refresh. The server stays the authority.
 */
const locallyVerified = new Set<string>();

export function markEquipmentVerified(uuid: string): void {
    locallyVerified.add(uuid);
}

export function isEquipmentVerifiedLocally(
    uuid: string | null | undefined,
): boolean {
    return !!uuid && locallyVerified.has(uuid);
}

export default function EquipmentVerificationScreen() {
    const theme = useAppTheme();
    const { uuid, activated } = useLocalSearchParams<{ uuid: string; activated?: string }>();

    /*
    | Equipment is verified for a load the driver has started; the server
    | refuses the photos before that. Said here, before three photos are
    | taken for nothing. My Trip opens this screen only for a load it knows
    | is activated, and says so: right after Activate the list can still be
    | on its way with the old answer. A load the list doesn't know, or a list
    | being refreshed, is left to the server, whose refusal is handled below.
    */
    const { active, upcoming, past, loading } = useShipments();
    const load = uuid ? [...active, ...upcoming, ...past].find((s) => s.uuid === uuid) : undefined;
    // Not on `refreshing`: a refresh keeps the last answer, and flipping on it
    // swapped the form for the lock (camera and all) every time the list reloaded.
    const notStarted = activated !== "1" && !loading && !!load && !load.is_activated;
    const openLoad = () => {
        if (uuid) router.replace({ pathname: "/loads/[id]", params: { id: uuid } });
    };

    const [photos, setPhotos] = useState<Record<Slot, string | null>>(EMPTY_SLOTS);
    const [texts, setTexts] = useState<Record<Slot, string>>(EMPTY_TEXTS);
    /* A photo still being compressed or read. */
    const [busy, setBusy] = useState<Record<Slot, boolean>>(IDLE_SLOTS);

    const [cameraTarget, setCameraTarget] = useState<CameraTarget>(null);
    const [submitting, setSubmitting] = useState(false);
    const [waitingForText, setWaitingForText] = useState(false);

    /*
    | Each photo is compressed and read on its own, and a retake can start
    | before the previous shot has finished. One shared "processing" flag let
    | Confirm send while a read was still running (its text then arrived
    | empty), and a slow read of the old photo could land after the retake's
    | and overwrite it. Now every capture gets a number, only the newest
    | capture for a slot may write that slot, and Confirm waits for whatever
    | is still running. The refs hold the newest values for the submit, which
    | reads them after waiting, when its own render's state is out of date.
    */
    const captureCount = useRef(0);
    const newestCapture = useRef<Partial<Record<Slot, number>>>({});
    const pendingWork = useRef<Partial<Record<Slot, Promise<void>>>>({});
    const photosRef = useRef<Record<Slot, string | null>>({ ...EMPTY_SLOTS });
    const textsRef = useRef<Record<Slot, string>>({ ...EMPTY_TEXTS });

    const setPhoto = (slot: Slot, uri: string) => {
        photosRef.current[slot] = uri;
        setPhotos((prev) => ({ ...prev, [slot]: uri }));
    };

    const setText = (slot: Slot, text: string) => {
        textsRef.current[slot] = text;
        setTexts((prev) => ({ ...prev, [slot]: text }));
    };

    const canComplete = SLOTS.every((slot) => !!photos[slot] || busy[slot]);
    const reading = SLOTS.some((slot) => busy[slot]);

    const openCamera = (slot: Slot) => {
        if (!submitting) setCameraTarget(slot);
    };

    const handleCapture = (result: CaptureResult) => {
        const slot = cameraTarget;
        if (!slot) return;

        setCameraTarget(null);

        const capture = ++captureCount.current;
        newestCapture.current[slot] = capture;
        const isNewest = () => newestCapture.current[slot] === capture;

        /*
        | Nothing from the photo being replaced may be sent: its text is cleared
        | now, and so is the photo the submit would read (the old thumbnail stays
        | on screen until the new copy is ready).
        */
        setText(slot, "");
        photosRef.current[slot] = null;
        setBusy((prev) => ({ ...prev, [slot]: true }));

        // Read the original full-size image: smaller copies read worse.
        const read = TextRecognition.recognize(result.uri)
            .then((ocr) => {
                if (isNewest()) setText(slot, ocr.text.trim());
            })
            .catch((err: unknown) => {
                console.warn(`[OCR] ${slot} failed:`, err);
            });

        // Upload a copy at most 1280px wide, 70% quality (~200-400KB).
        const compress = manipulateAsync(
            result.uri,
            [{ resize: { width: 1280 } }],
            { compress: 0.7, format: SaveFormat.JPEG },
        )
            .then((compressed) => compressed.uri)
            .catch((err: unknown) => {
                console.warn("[compress] failed, using original:", err);
                return result.uri;
            })
            .then((uri) => {
                if (isNewest()) setPhoto(slot, uri);
            });

        pendingWork.current[slot] = Promise.all([read, compress]).then(() => {
            if (isNewest()) setBusy((prev) => ({ ...prev, [slot]: false }));
        });
    };

    /* Everything still running, but never longer than TEXT_WAIT_MS. */
    const settlePendingWork = async () => {
        const work = SLOTS.map((slot) => pendingWork.current[slot]).filter(
            (job): job is Promise<void> => !!job,
        );
        if (work.length === 0) return;

        let timer: ReturnType<typeof setTimeout> | undefined;
        await Promise.race([
            Promise.all(work),
            new Promise<void>((resolve) => {
                timer = setTimeout(resolve, TEXT_WAIT_MS);
            }),
        ]);
        clearTimeout(timer);
    };

    const handleComplete = async () => {
        if (submitting) return;

        if (!canComplete) {
            const missing = SLOTS.filter((slot) => !photos[slot] && !busy[slot])
                .map((slot) => `• ${SLOT_LABELS[slot]}`)
                .join("\n");
            Alert.alert("Incomplete", `Please complete:\n${missing}`);
            return;
        }

        if (!uuid) {
            Alert.alert("Error", "Shipment ID missing. Please try again.");
            return;
        }

        setSubmitting(true);
        try {
            setWaitingForText(true);
            await settlePendingWork();
            setWaitingForText(false);

            const images = photosRef.current;
            const missing = SLOTS.filter((slot) => !images[slot]);
            if (missing.length > 0) {
                Alert.alert(
                    "Incomplete",
                    `Please retake:\n${missing.map((slot) => `• ${SLOT_LABELS[slot]}`).join("\n")}`,
                );
                return;
            }

            const formData = new FormData();
            for (const slot of SLOTS) {
                formData.append(slot, {
                    uri: images[slot]!,
                    name: `${slot}.jpg`,
                    type: "image/jpeg",
                } as unknown as Blob);
            }

            await api.upload(`/shipments/${uuid}/verify-equipment`, formData);

            /*
            | Sent as read, line breaks and all: the broker shows this text
            | as is. The photos are what the load needs, so if only the text
            | fails to save the driver is not sent back to take them again.
            */
            const text = textsRef.current;
            try {
                await api.post(`/shipments/${uuid}/verify-equipment-ocr`, {
                    vin_text: text.vin_image.slice(0, MAX_TEXT_LENGTH),
                    tractor_text: text.tractor_image.slice(0, MAX_TEXT_LENGTH),
                    trailer_text: text.trailer_image.slice(0, MAX_TEXT_LENGTH),
                });
            } catch (err: unknown) {
                console.warn("[OCR] Text not saved:", err);
            }

            markEquipmentVerified(uuid);
            // The trip's next step and My Equipment both depend on this.
            invalidate("profile", "trip");
            // Opened from a link there may be nothing to go back to.
            if (router.canGoBack()) router.back();
            else router.replace("/(tabs)/trip");
        } catch (err: unknown) {
            // Started nowhere yet: the list here was out of date.
            if (err instanceof ApiError && err.status === 400 && /activate/i.test(err.message)) {
                invalidate("shipments", "trip");
                Alert.alert(
                    "Start this load first",
                    "This load hasn't been activated yet. Open the load and tap Activate Load, then verify your equipment.",
                    [
                        { text: "Not now", style: "cancel" },
                        { text: "Open load", onPress: openLoad },
                    ],
                );
                return;
            }
            Alert.alert(
                "Verification Failed",
                friendlyError(err, "Equipment verification failed. Please try again."),
            );
        } finally {
            setWaitingForText(false);
            setSubmitting(false);
        }
    };

    /* A soft hint only. A worn plate must not stop a driver from continuing. */
    const vinHint = (): PhotoHint | undefined => {
        if (!photos.vin_image) return undefined;
        if (busy.vin_image) return { text: "Reading the VIN…", tone: "muted" };

        const vin = extractVin(texts.vin_image);
        return vin
            ? { text: `VIN ${vin.vin}`, tone: "good" }
            : { text: "Couldn't read a VIN. Retake it if you can.", tone: "warn" };
    };

    // Without a load there is nothing to verify; said now, not after three photos.
    if (!uuid) {
        return (
            <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: theme.background }]}>
                <NavHeader title="Verify Equipment" />
                <View style={styles.lockedWrap}>
                    <Card style={styles.locked} padding={24}>
                        <IconBadge icon="alert-circle-outline" tone="amber" size="lg" />
                        <AppText variant="h3" style={{ ...styles.lockedTitle, color: theme.text }}>
                            No load selected
                        </AppText>
                        <AppText variant="caption" style={{ ...styles.lockedBody, color: theme.secondaryText }}>
                            Open your load on My Trip and verify the equipment from there.
                        </AppText>
                        <AppButton
                            title="Go to My Trip"
                            onPress={() => router.replace("/(tabs)/trip")}
                            style={styles.lockedButton}
                        />
                    </Card>
                </View>
            </SafeAreaView>
        );
    }

    if (notStarted) {
        return (
            <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: theme.background }]}>
                <NavHeader title="Verify Equipment" />
                <View style={styles.lockedWrap}>
                    <Card style={styles.locked} padding={24}>
                        <IconBadge icon="lock-outline" tone="amber" size="lg" />
                        <AppText variant="h3" style={{ ...styles.lockedTitle, color: theme.text }}>
                            Activate this load first
                        </AppText>
                        <AppText variant="caption" style={{ ...styles.lockedBody, color: theme.secondaryText }}>
                            Equipment is verified for a load you have started. Open the load and tap Activate
                            Load, then come back to take the photos.
                        </AppText>
                        <AppButton
                            title="Open load"
                            icon="truck-outline"
                            onPress={openLoad}
                            style={styles.lockedButton}
                        />
                    </Card>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: theme.background }]}>
            {/* Live camera modal */}
            <Modal
                visible={!!cameraTarget}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setCameraTarget(null)}>
                <View style={styles.cameraContainer}>
                    <LiveCamera
                        accessLevel="full"
                        onCapture={handleCapture}
                        onClose={() => setCameraTarget(null)}
                        showFlip
                        showCapture
                        // Drawn by the camera under its close button, so the two never overlap.
                        title={
                            cameraTarget === "vin_image"
                                ? "Capture VIN plate"
                                : cameraTarget === "tractor_image"
                                    ? "Capture tractor"
                                    : "Capture trailer"
                        }
                        style={styles.camera}
                    />
                </View>
            </Modal>

            <NavHeader title="Verify Equipment" />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}>

                {/* What this screen is for, beside a badge. */}
                <Card style={styles.intro}>
                    <IconBadge icon="shield-check-outline" tone="brand" />
                    <AppText variant="label1" style={{ color: theme.secondaryText, flex: 1 }}>
                        Provide your VIN number and capture photos of the
                        tractor and trailer to unlock your first check-in.
                    </AppText>
                </Card>

                {/* Step 1 — VIN Image */}
                <PhotoCapture
                    step="Step 1: VIN plate photo"
                    label="VIN plate"
                    sublabel="Clear photo of the VIN plate"
                    icon="card-account-details-outline"
                    uri={photos.vin_image}
                    hint={vinHint()}
                    onCapture={() => openCamera("vin_image")}
                    onRetake={() => openCamera("vin_image")}
                    theme={theme}
                />

                {/* Step 2 — Tractor Image */}
                <PhotoCapture
                    step="Step 2: Tractor photo"
                    label="Tractor"
                    sublabel="Full side view of your tractor"
                    icon="truck"
                    uri={photos.tractor_image}
                    onCapture={() => openCamera("tractor_image")}
                    onRetake={() => openCamera("tractor_image")}
                    theme={theme}
                />

                {/* Step 3 — Trailer Image */}
                <PhotoCapture
                    step="Step 3: Trailer photo"
                    label="Trailer"
                    sublabel="Full side view of your trailer"
                    icon="truck-trailer"
                    uri={photos.trailer_image}
                    onCapture={() => openCamera("trailer_image")}
                    onRetake={() => openCamera("trailer_image")}
                    theme={theme}
                />

                {reading && (
                    <View
                        style={[
                            styles.processingBanner,
                            { backgroundColor: theme.accentTint },
                        ]}>
                        <ActivityIndicator size="small" color={theme.accentText} />
                        <AppText
                            variant="caption"
                            style={{ color: theme.accentText, fontFamily: Fonts.semiBold }}>
                            Reading text from your photos…
                        </AppText>
                    </View>
                )}

                {/* Info note: plain text on the page, no box */}
                <View style={styles.infoNote}>
                    <MaterialCommunityIcons
                        name="information-outline"
                        size={18}
                        color={theme.secondaryText}
                    />
                    <AppText
                        variant="caption"
                        style={{ color: theme.secondaryText, flex: 1 }}>
                        All three photos are required. The text on them, like the VIN, is read automatically for your broker.
                    </AppText>
                </View>
            </ScrollView>

            {/* Submit button, kept at the bottom of the screen */}
            <StickyFooter>
                <Pressable
                    style={({ pressed }) => [
                        styles.completeBtn,
                        {
                            backgroundColor: canComplete
                                ? theme.primaryButton
                                : theme.cardSecondary,
                            opacity: pressed && canComplete ? 0.85 : 1,
                        },
                    ]}
                    onPress={handleComplete}
                    disabled={submitting}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: submitting, busy: submitting }}>
                    {submitting ? (
                        <ActivityIndicator size="small" color={theme.onPrimary} />
                    ) : canComplete ? (
                        <MaterialCommunityIcons
                            name="check-decagram-outline"
                            size={20}
                            color={theme.onPrimary}
                        />
                    ) : null}
                    <AppText
                        variant="label"
                        style={{
                            ...styles.completeText,
                            color: canComplete ? theme.onPrimary : theme.secondaryText,
                        }}>
                        {submitting
                            ? waitingForText
                                ? "Reading photos…"
                                : "Submitting…"
                            : canComplete
                                ? "Confirm & continue"
                                : "Complete steps to continue"}
                    </AppText>
                </Pressable>
            </StickyFooter>
        </SafeAreaView>
    );
}


interface PhotoHint {
    text: string;
    tone: "good" | "warn" | "muted";
}

interface PhotoCaptureProps {
    /** The step's heading, e.g. "Step 1: VIN plate photo". */
    step: string;
    label: string;
    sublabel: string;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
    uri: string | null;
    /** What was read off the photo, shown in place of the retake tip. */
    hint?: PhotoHint;
    onCapture: () => void;
    onRetake: () => void;
    theme: ReturnType<typeof import("@/hooks/useAppTheme").useAppTheme>;
}

/*
| One photo slot, in its own card: the step's heading beside the slot's badge
| (green once taken), then a dashed tile to tap for the camera, or the photo
| itself with a round retake button on it.
*/
function PhotoCapture({
    step,
    label,
    sublabel,
    icon,
    uri,
    hint,
    onCapture,
    onRetake,
    theme,
}: PhotoCaptureProps) {
    const hintColor =
        hint?.tone === "good"
            ? theme.successText
            : hint?.tone === "warn"
                ? theme.warningText
                : theme.secondaryText;

    return (
        <Card>
            <View style={styles.cardRow}>
                <IconBadge icon={icon} tone={uri ? "green" : "brand"} />
                <View style={styles.cardTitle}>
                    <AppText variant="h3" style={{ color: theme.text }}>
                        {step}
                    </AppText>
                    <AppText
                        variant="caption"
                        style={{ color: theme.secondaryText }}>
                        {sublabel}
                    </AppText>
                </View>
            </View>

            {uri ? (
                <>
                    <View style={[styles.photoFrame, { backgroundColor: theme.cardSecondary }]}>
                        <Image
                            source={{ uri }}
                            style={styles.photo}
                            resizeMode="cover"
                        />
                        <Pressable
                            onPress={onRetake}
                            accessibilityLabel={`Retake ${label}`}
                            hitSlop={6}
                            style={({ pressed }) => [
                                styles.retakeBtn,
                                { backgroundColor: theme.card, opacity: pressed ? 0.7 : 1 },
                            ]}>
                            <MaterialCommunityIcons
                                name="camera-retake"
                                size={20}
                                color={theme.text}
                            />
                        </Pressable>
                    </View>
                    <View style={styles.photoMeta}>
                        <View style={styles.capturedRow}>
                            <MaterialCommunityIcons
                                name="check-circle"
                                size={16}
                                color={theme.successText}
                            />
                            <AppText
                                variant="label"
                                style={{ color: theme.successText }}>
                                Photo captured
                            </AppText>
                        </View>
                        {hint ? (
                            <AppText
                                variant="caption"
                                numberOfLines={2}
                                style={{ color: hintColor, fontFamily: Fonts.semiBold }}>
                                {hint.text}
                            </AppText>
                        ) : (
                            <AppText
                                variant="caption"
                                style={{ color: theme.secondaryText }}>
                                Tap retake to redo
                            </AppText>
                        )}
                    </View>
                </>
            ) : (
                <Pressable
                    style={({ pressed }) => [
                        styles.slot,
                        {
                            borderColor: theme.border,
                            backgroundColor: theme.cardSecondary,
                            opacity: pressed ? 0.7 : 1,
                        },
                    ]}
                    accessibilityRole="button"
                    onPress={onCapture}>
                    <IconBadge icon="camera-outline" tone="brand" />
                    <AppText
                        variant="label"
                        style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
                        Capture {label}
                    </AppText>
                </Pressable>
            )}
        </Card>
    );
}


const styles = StyleSheet.create({
    // Not started / no load: one card in the middle of the page.
    lockedWrap: {
        paddingHorizontal: 16,
        paddingTop: 24,
    },
    locked: {
        alignItems: "center",
        gap: 10,
    },
    lockedTitle: {
        textAlign: "center",
        marginTop: 6,
    },
    lockedBody: {
        textAlign: "center",
    },
    lockedButton: {
        alignSelf: "stretch",
        marginTop: 10,
    },
    screen: { flex: 1 },
    content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32, gap: 12 },

    intro: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },

    // A photo slot's card: badge and heading, then the tile or the photo.
    cardRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
    },
    cardTitle: { flex: 1, minWidth: 0, gap: 2 },

    // Not taken yet: a dashed tile to tap.
    slot: {
        marginTop: 14,
        minHeight: 112,
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderStyle: "dashed",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        padding: 16,
    },
    // Taken: the photo, with the retake button in its corner.
    photoFrame: {
        marginTop: 14,
        height: 168,
        borderRadius: Radius.md,
        overflow: "hidden",
    },
    photo: {
        width: "100%",
        height: "100%",
    },
    retakeBtn: {
        position: "absolute",
        top: 10,
        right: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
    },
    photoMeta: {
        marginTop: 10,
        gap: 4,
    },
    capturedRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },

    infoNote: {
        flexDirection: "row",
        gap: 8,
        alignItems: "flex-start",
        paddingHorizontal: 4,
        marginTop: 4,
    },

    processingBanner: {
        borderRadius: Radius.md,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: "row",
        gap: 10,
        alignItems: "center",
    },

    // The same size and shape as the app's big blue buttons.
    completeBtn: {
        height: 54,
        borderRadius: Radius.sm,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 16,
    },
    completeText: {
        fontFamily: Fonts.bold,
        fontSize: 16,
    },

    cameraContainer: { flex: 1, backgroundColor: Palette.black },
    camera: { flex: 1 },
});
