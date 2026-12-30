import AppText from '@/components/AppText';
import Card from '@/components/ui/Card';
import Chip from '@/components/ui/Chip';
import IconBadge from '@/components/ui/IconBadge';
import RouteStops, { type RoutePoint } from '@/components/ui/RouteStops';
import { Fonts } from '@/constants/fonts';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import type { StopProgress } from '@/hooks/useStopProgress';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Shipment, ShipmentStop } from '@/types/shipment';
import { stopAppointment, stopSubtitle, stopTitle } from '@/utils/stops';
import { formatDayClock, parseInstant } from '@/utils/tripEta';
import type { TripBadge } from '@/utils/tripStatus';
import { StyleSheet, View } from 'react-native';

interface TripCardProps {
  /** The first pickup (or first stop). */
  origin?: ShipmentStop;
  /** The final delivery (or last stop). */
  destination?: ShipmentStop;
  /** How many stops the load has, so the ones in between can be counted. */
  stopCount: number;
  badge: TripBadge;
  shipment?: Shipment | null;
  /** Every stop in driving order, to list them all with how each stands. */
  stops?: ShipmentStop[];
  /** The same stops from /progress: when each was reached and finished. */
  progress?: StopProgress[];
  /** The stop under way now, marked "Now"; null once the trip is done. */
  currentStopId?: number | null;
}

type StopKind = 'pickup' | 'delivery' | 'other';

const stopKind = (stop: ShipmentStop): StopKind => {
  const type = (stop.stop_type ?? '').trim().toLowerCase();
  return type === 'pickup' || type === 'delivery' ? type : 'other';
};

/*
| What the line under a stop says: when it was finished or reached, from
| /progress, else when the driver is expected there. An exact appointment is
| shown in the phone's time; otherwise the broker's own date and time.
*/
function stopTime(stop: ShipmentStop, progress?: StopProgress): string | null {
  const completedAt = parseInstant(progress?.completed_at);
  if (completedAt) return `Done ${formatDayClock(completedAt)}`;
  const arrivedAt = parseInstant(progress?.arrived_at);
  if (arrivedAt) return `Arrived ${formatDayClock(arrivedAt)}`;

  const appointment = stopAppointment(stop);
  if (appointment.at) return `Appt ${formatDayClock(appointment.at)}`;
  const line = [
    appointment.date,
    appointment.time ? [appointment.time, appointment.timezone].filter(Boolean).join(' ') : null,
  ]
    .filter(Boolean)
    .join(', ');
  return line ? `Appt ${line}` : null;
}

/** "IN TRANSIT" -> "In transit", for display only. */
const sentenceCase = (text: string) =>
  text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : text;

/*
| Drawn from the stops themselves, not from map waypoints. A stop without
| coordinates cannot go on the map, but it still has a name, and gating this
| card on coordinates used to hide it, PRO, truck and carrier included,
| whenever one stop had not been located.
*/
export default function TripCard({
  origin,
  destination,
  stopCount,
  badge,
  shipment,
  stops,
  progress,
  currentStopId,
}: TripCardProps) {
  const theme = useAppTheme();

  const badgeTone = badge.tone === 'success' ? 'green' : badge.tone === 'neutral' ? 'grey' : 'brand';
  const between = Math.max(0, stopCount - 2);

  /*
  | Every stop, in order, three tight lines each: the stop's type with how it
  | stands at the right (done and when, "Now", or the appointment), its name,
  | one line of address. The stop under way has its full details in the card
  | at the top, so here it only says "Now". Without the stops (never
  | expected) it falls back to the first and last, as before.
  */
  const progressById = new Map((progress ?? []).map((p) => [p.stop_id, p]));
  const allStops: RoutePoint[] = (stops ?? []).map((stop, index) => {
    const kind = stopKind(stop);
    const p = progressById.get(stop.id);
    const done = !!p?.completed_at;
    const now = !done && currentStopId != null && stop.id === currentStopId;
    const time = now ? null : stopTime(stop, p);
    return {
      key: String(stop.id),
      kind: kind === 'pickup' ? 'pickup' : kind === 'delivery' ? 'drop' : 'stop',
      label: kind === 'pickup' ? 'Pickup' : kind === 'delivery' ? 'Delivery' : `Stop ${index + 1}`,
      title: stopTitle(stop),
      subtitle: stopSubtitle(stop),
      done,
      aside: now ? (
        <View style={[styles.nowTag, { backgroundColor: theme.accentTint }]}>
          <AppText style={[styles.nowText, { color: theme.accentText }]}>Now</AppText>
        </View>
      ) : time ? (
        <View style={styles.aside}>
          <MaterialCommunityIcons
            name={done ? 'check-circle' : 'clock-outline'}
            size={13}
            color={done ? theme.success : theme.secondaryText}
          />
          <AppText
            style={[styles.asideText, { color: done ? theme.successText : theme.secondaryText }]}
            numberOfLines={1}
          >
            {time}
          </AppText>
        </View>
      ) : null,
    };
  });

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="h3" style={{ color: theme.text }}>
          Load details
        </AppText>
        <Chip label={sentenceCase(badge.label)} tone={badgeTone} />
      </View>

      {/* The route: a green dot for each pickup, a red pin for each drop. */}
      {allStops.length > 0 ? (
        <RouteStops points={allStops} dense />
      ) : (
        <RouteStops
          points={[
            { kind: 'pickup', label: 'From', title: stopTitle(origin), subtitle: stopSubtitle(origin) },
            { kind: 'drop', label: 'To', title: stopTitle(destination), subtitle: stopSubtitle(destination) },
          ]}
          betweenNote={between > 0 ? `+${between} ${between === 1 ? 'stop' : 'stops'} in between` : null}
        />
      )}

      <View style={[styles.divider, { backgroundColor: theme.border }]} />

      <View style={styles.info}>
        <InfoLine icon="pound" label="PRO no." value={shipment?.pro_number || '--'} />
        <InfoLine
          icon="truck-trailer"
          label="Truck / trailer"
          value={`${shipment?.truck_number || '--'} / ${shipment?.trailer_number || '--'}`}
        />
        <InfoLine icon="domain" label="Carrier" value={shipment?.carrier_name || '--'} />
      </View>
    </Card>
  );
}

function InfoLine({
  icon,
  label,
  value,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value: string;
}) {
  const theme = useAppTheme();

  return (
    <View style={styles.infoLine}>
      <IconBadge icon={icon} size="sm" />
      <View style={styles.infoText}>
        <AppText variant="tiny" style={{ color: theme.secondaryText }}>
          {label}
        </AppText>
        <AppText variant="label" style={{ color: theme.text }} numberOfLines={1}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  info: {
    gap: 12,
  },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  // minWidth 0 lets a long name truncate instead of pushing the rest aside.
  infoText: {
    flex: 1,
    minWidth: 0,
  },
  // On the tag's line, and no taller than it, so the route's markers stay level.
  nowTag: {
    height: 16,
    paddingHorizontal: 7,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  nowText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    lineHeight: 14,
  },
  aside: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    minWidth: 0,
  },
  asideText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
    flexShrink: 1,
  },
});
