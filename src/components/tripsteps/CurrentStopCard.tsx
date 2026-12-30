import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { Marker } from "@/components/ui/RouteStops";
import { Fonts } from "@/constants/fonts";
import { Palette, Radius, type AppTheme } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import type { StopProgress } from "@/hooks/useStopProgress";
import type { ShipmentStop } from "@/types/shipment";
import { type Coord, formatDuration, formatMiles, stopCoord } from "@/utils/geo";
import { callNumber, dialableNumber } from "@/utils/phone";
import { stopAppointment, stopSubtitle, stopTitle } from "@/utils/stops";
import {
  estimateArrival,
  formatDayClock,
  formatWeekdayClock,
  parseInstant,
  punctuality,
  type Punctuality,
} from "@/utils/tripEta";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Alert, Linking, Platform, Pressable, StyleSheet, View } from "react-native";

interface CurrentStopCardProps {
  /** The stop to show, as /shipments has it (names, appointment window). */
  stop?: ShipmentStop | null;
  /** The same stop as /progress has it, once that has loaded. */
  progress?: StopProgress | null;
  /** Where this stop falls in driving order, from 1. */
  position?: number;
  /** How many stops the load has. */
  total: number;
  /** Every stop is finished. */
  delivered: boolean;
  /** The driver's latest fix, or null without one. */
  userLocation: Coord | null;
  /** Every stop in driving order, from /progress, for the progress bar on the band. */
  progressStops?: StopProgress[];
}

/* One segment per stop on the band's progress bar. */
type SegmentState = "done" | "current" | "todo";

interface Stat {
  label: string;
  value: string;
  sub?: string;
  /** Shrink the value to fit its column instead of cutting it short. */
  shrinkToFit?: boolean;
}

/*
| The pill shares the details row with the other figures, so its own text
| stays to one short word or two; the heading above it says what it is
| about. "Arrived on time" in the pill itself wrapped and spilled past it.
*/
type Tone = "good" | "warn" | "bad";

const PILLS: Record<
  Punctuality,
  { heading: string; label: string; tone: Tone; icon: keyof typeof MaterialCommunityIcons.glyphMap }
> = {
  on_time: { heading: "Status", label: "On time", tone: "good", icon: "check-circle" },
  at_risk: { heading: "Status", label: "At risk", tone: "warn", icon: "clock-alert" },
  late: { heading: "Status", label: "Late", tone: "bad", icon: "alert-circle" },
  arrived_on_time: { heading: "Arrival", label: "On time", tone: "good", icon: "check-circle" },
  arrived_late: { heading: "Arrival", label: "Late", tone: "bad", icon: "alert-circle" },
};

const toneColors = (tone: Tone, theme: AppTheme) =>
  tone === "good"
    ? { fg: theme.successText, bg: theme.successTint }
    : tone === "warn"
      ? { fg: theme.warningText, bg: theme.warningTint }
      : { fg: theme.dangerText, bg: theme.dangerTint };

const typeLabel = (type?: string | null): string | null => {
  const t = (type ?? "").trim().toLowerCase();
  if (t === "pickup") return "Pickup";
  if (t === "delivery") return "Delivery";
  // "Intermediate", "Intermediate 2": the position already says which stop it is.
  return null;
};

/*
| The stop the driver is heading to (or standing at), at the top of the trip
| sheet the way delivery apps show it: a blue band with the time left in big
| type and a white Navigate button, then the stop itself with the same
| marker the route uses (green pickup, red drop). Every figure is an on-phone estimate (see utils/tripEta)
| and shown with "≈"; with no GPS fix or no position for the stop it says "—"
| rather than guessing. The punctuality pill only appears when the stop has
| an appointment the API could pin to an exact time. Under the stop: who to
| ask for there, with a Call button, and a heads-up when it needs a code.
*/
export default function CurrentStopCard({
  stop,
  progress,
  position,
  total,
  delivered,
  userLocation,
  progressStops,
}: CurrentStopCardProps) {
  const theme = useAppTheme();

  // The estimate is "now + driving time", so it has to move on while the truck is parked.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const shown = stop ?? progress ?? null;

  /*
  | The two sources can disagree: /shipments puts "0","0" on a stop it could
  | not place and may lack appointment_at on an older API, while /progress
  | sends its own copy of both. Whichever has a usable value wins.
  */
  const target = stopCoord(stop) ?? stopCoord(progress);
  const fromStop = stopAppointment(stop);
  const appointment =
    fromStop.at || !progress ? fromStop : { ...fromStop, at: stopAppointment(progress).at };

  const arrivedAt = parseInstant(progress?.arrived_at);
  const completedAt = parseInstant(progress?.completed_at);
  const estimate = !arrivedAt && !delivered ? estimateArrival(userLocation, target, now) : null;

  const pill = punctuality({
    appointment: appointment.at,
    eta: estimate?.eta ?? null,
    arrivedAt,
  });

  const appointmentText = appointment.at
    ? formatDayClock(appointment.at, now)
    : appointment.time
      ? [appointment.time, appointment.timezone].filter(Boolean).join(" ")
      : null;

  const place = position && total ? `Stop ${position} of ${total}` : null;
  const kind = typeLabel(shown?.stop_type);
  const lead = delivered
    ? "Delivered"
    : !progress
      ? "Destination"
      : arrivedAt
        ? "At stop"
        : "Next stop";

  const stats: Stat[] = delivered
    ? [
        { label: "Delivered", value: completedAt ? formatDayClock(completedAt, now) : "—" },
        { label: "Arrived", value: arrivedAt ? formatDayClock(arrivedAt, now) : "—" },
      ]
    : arrivedAt
      ? [
          { label: "Arrived", value: formatDayClock(arrivedAt, now) },
          { label: "Appointment", value: appointmentText ?? "—" },
        ]
      : [
          {
            label: "Remaining",
            value: estimate ? `≈ ${formatDuration(estimate.minutes)}` : "—",
            sub: estimate
              ? `≈ ${formatMiles(estimate.miles)}`
              : !userLocation
                ? "No GPS fix"
                : !target
                  ? "Stop not on map"
                  : undefined,
          },
          {
            label: "Arrival",
            /*
            | With the weekday when it is not today. On a long run the
            | estimate lands tomorrow or later, and a bare "12:48 PM" next to
            | a dated appointment read as this afternoon. The weekday is the
            | shortest form that says so; it shrinks rather than lose its
            | AM/PM when the pill leaves this column narrow.
            */
            value: estimate ? formatWeekdayClock(estimate.eta, now) : "—",
            sub: appointmentText ? `Appt ${appointmentText}` : undefined,
            shrinkToFit: true,
          },
        ];

  /*
  | Driving directions in the phone's own maps app: Apple Maps on iOS, which
  | is always there, Google Maps on Android.
  */
  const navigate = () => {
    if (!target) return;
    const { latitude, longitude } = target;
    const url =
      Platform.OS === "ios"
        ? `http://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=d`
        : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    Linking.openURL(url).catch(() =>
      Alert.alert("Couldn't open maps", "Try again, or open your maps app and search for the stop."),
    );
  };

  const subtitle = stopSubtitle(shown);
  const pillStyle = pill ? PILLS[pill] : null;
  const pillColors = pillStyle ? toneColors(pillStyle.tone, theme) : null;
  const [primary, ...details] = stats;
  const showDetails = details.length > 0 || !!pillStyle;
  const markerKind = kind === "Pickup" ? "pickup" : kind === "Delivery" ? "drop" : "stop";
  // Blue while on the way (deep navy-blue at night), green once delivered.
  const bandColor = delivered ? theme.successStrong : theme.headerBg;

  /*
  | The trip so far as one bar across the band: a segment per stop, solid once
  | the stop is done, half-lit for the one under way. Only with two stops or
  | more, and only once /progress has said which are done.
  */
  const segments: SegmentState[] =
    progressStops && progressStops.length > 1
      ? progressStops.map((s) =>
          s.completed_at ? "done" : s.stop_id === progress?.stop_id ? "current" : "todo",
        )
      : [];
  const doneCount = segments.filter((s) => s === "done").length;

  /*
  | Who to ask for at the stop, as the broker entered them, with a button that
  | hands the number to the phone app. Not once the load is delivered.
  */
  const contactName = (stop?.contact_name || progress?.contact_name || "").trim();
  const contactPhone = (stop?.contact_phone || "").trim();
  const canCall = !!dialableNumber(contactPhone);
  const showContact = !delivered && (!!contactName || !!contactPhone);
  // Said up front, so the driver can ask for the code before reaching the dock.
  const needsCode = !delivered && !!progress?.requires_otp && !progress.otp_verified_at;

  return (
    <Card padding={0} style={styles.card}>
      <View style={[styles.band, { backgroundColor: bandColor }]}>
        <View pointerEvents="none" style={styles.orb} />

        <View style={styles.leadRow}>
          <View style={styles.leadLeft}>
            {delivered ? (
              <MaterialCommunityIcons name="check-circle" size={18} color={theme.onHeader} />
            ) : null}
            <AppText style={[styles.leadText, { color: theme.onHeader }]} numberOfLines={1}>
              {lead}
            </AppText>
            {kind && !delivered ? (
              <View style={[styles.kindChip, { backgroundColor: theme.headerButton }]}>
                <AppText style={[styles.kindText, { color: theme.onHeader }]}>{kind}</AppText>
              </View>
            ) : null}
          </View>
          {place && !delivered ? (
            <AppText style={[styles.placeText, { color: theme.onHeaderMuted }]} numberOfLines={1}>
              {place}
            </AppText>
          ) : null}
        </View>

        {/* The figure that matters most, big, with Navigate beside it. */}
        <View style={styles.heroRow}>
          <View style={styles.heroCol}>
            <AppText
              style={[styles.heroValue, { color: theme.onHeader }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {primary.value}
            </AppText>
            <View style={styles.heroMeta}>
              <AppText style={[styles.heroLabel, { color: theme.onHeaderMuted }]} numberOfLines={1}>
                {primary.label}
              </AppText>
              {primary.sub ? (
                <AppText style={[styles.heroSub, { color: theme.onHeader }]} numberOfLines={1}>
                  {primary.sub}
                </AppText>
              ) : null}
            </View>
          </View>

          {target && !delivered ? (
            <Pressable
              onPress={navigate}
              hitSlop={6}
              style={({ pressed }) => [styles.navigate, { opacity: pressed ? 0.85 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel="Navigate to this stop"
            >
              <MaterialCommunityIcons name="navigation-variant" size={19} color={bandColor} />
              <AppText style={[styles.navigateText, { color: bandColor }]}>Navigate</AppText>
            </Pressable>
          ) : null}
        </View>

        {segments.length > 0 ? (
          <View
            style={styles.segments}
            accessible
            accessibilityLabel={`${doneCount} of ${segments.length} stops done`}
          >
            {segments.map((state, i) => (
              <View
                key={i}
                style={[
                  styles.segment,
                  {
                    backgroundColor:
                      state === "done"
                        ? theme.onHeader
                        : state === "current"
                          ? "rgba(255,255,255,0.55)"
                          : "rgba(255,255,255,0.22)",
                  },
                ]}
              />
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.stopRow}>
          <View style={styles.markerWrap}>
            <Marker kind={markerKind} />
          </View>
          <View style={styles.stopText}>
            <AppText variant="h3" style={{ color: theme.text }} numberOfLines={2}>
              {stopTitle(shown)}
            </AppText>
            {subtitle ? (
              <AppText variant="caption" style={{ color: theme.secondaryText }} numberOfLines={2}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
        </View>

        {showDetails ? (
          <View style={[styles.details, { backgroundColor: theme.cardSecondary }]}>
            {details.map((stat) => (
              <View key={stat.label} style={styles.detail}>
                <AppText variant="tiny" style={{ color: theme.secondaryText }} numberOfLines={1}>
                  {stat.label}
                </AppText>
                <AppText
                  style={[styles.detailValue, { color: theme.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {stat.value}
                </AppText>
                {stat.sub ? (
                  <AppText variant="tiny" style={{ color: theme.secondaryText }} numberOfLines={1}>
                    {stat.sub}
                  </AppText>
                ) : null}
              </View>
            ))}

            {pillStyle && pillColors ? (
              <View style={styles.detail}>
                <AppText variant="tiny" style={{ color: theme.secondaryText }} numberOfLines={1}>
                  {pillStyle.heading}
                </AppText>
                <View style={[styles.pill, { backgroundColor: pillColors.bg }]}>
                  <MaterialCommunityIcons name={pillStyle.icon} size={14} color={pillColors.fg} />
                  <AppText numberOfLines={1} style={[styles.pillText, { color: pillColors.fg }]}>
                    {pillStyle.label}
                  </AppText>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {showContact ? (
          <View style={[styles.contact, { borderTopColor: theme.border }]}>
            <IconBadge icon="account-outline" size="sm" tone="grey" />
            <View style={styles.contactText}>
              <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                Site contact
              </AppText>
              <AppText style={[styles.contactName, { color: theme.text }]} numberOfLines={1}>
                {contactName || contactPhone}
              </AppText>
              {contactName && contactPhone ? (
                <AppText variant="caption" style={{ color: theme.secondaryText }} numberOfLines={1}>
                  {contactPhone}
                </AppText>
              ) : null}
            </View>
            {canCall ? (
              <Pressable
                onPress={() => callNumber(contactPhone)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={contactName ? `Call ${contactName}` : "Call the site contact"}
                style={({ pressed }) => [
                  styles.callButton,
                  { backgroundColor: theme.accentTint, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <MaterialCommunityIcons name="phone" size={18} color={theme.accentText} />
                <AppText style={[styles.callText, { color: theme.accentText }]}>Call</AppText>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {needsCode ? (
          <View style={[styles.codeNote, { backgroundColor: theme.warningTint }]}>
            <MaterialCommunityIcons name="shield-key-outline" size={18} color={theme.warningText} />
            <AppText variant="caption" style={[styles.codeText, { color: theme.warningText }]}>
              This stop needs a 6-digit code. After you arrive, you can text it to the site contact from here.
            </AppText>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 4,
  },
  // The band keeps the card's top corners itself: clipping the card would also clip its shadow.
  band: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    overflow: "hidden",
  },
  orb: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    right: -60,
    top: -90,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  leadRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  leadLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  leadText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  kindChip: {
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  kindText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
  },
  placeText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 10,
  },
  heroCol: {
    flex: 1,
    minWidth: 0,
  },
  heroValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  heroMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 1,
  },
  heroLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13.5,
    lineHeight: 18,
  },
  heroSub: {
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    lineHeight: 18,
    flexShrink: 1,
  },
  navigate: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    backgroundColor: Palette.white,
  },
  navigateText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    lineHeight: 20,
  },
  body: {
    padding: 16,
    gap: 14,
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  markerWrap: {
    paddingTop: 1,
  },
  stopText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  details: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    borderRadius: Radius.md,
  },
  detail: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  detailValue: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    lineHeight: 21,
    fontVariant: ["tabular-nums"],
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 1,
    maxWidth: "100%",
  },
  pillText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    lineHeight: 17,
    flexShrink: 1,
  },
  segments: {
    flexDirection: "row",
    gap: 4,
    marginTop: 14,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  contact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  contactText: {
    flex: 1,
    minWidth: 0,
  },
  contactName: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  callButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
  },
  callText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    lineHeight: 18,
  },
  codeNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
  },
  codeText: {
    flex: 1,
    fontFamily: Fonts.medium,
  },
});
