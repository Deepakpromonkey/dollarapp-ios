import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import RouteStops from "@/components/ui/RouteStops";
import { Fonts } from "@/constants/fonts";
import { Radius, type AppTheme } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import type { Shipment, ShipmentStop } from "@/types/shipment";
import {
    destinationStop,
    originStop,
    stopAppointment,
    stopSubtitle,
    stopTitle,
} from "@/utils/stops";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View, type ViewStyle } from "react-native";

interface Props {
    shipment: Shipment;
    isActive?: boolean;
    onPress?: () => void;
}

export interface StatusTone {
    /** Text on the chip. */
    color: string;
    /** The chip's fill. */
    bg: string;
    /** The live dot, only while the load is under way. */
    dot?: string;
    /** The grey, neutral chip (it needs another fill on a grey card). */
    neutral?: boolean;
}

/*
| Status as a tinted pill: green with a live dot while the load is active,
| blue when it is coming up, grey once it is done.
*/
export function statusTone(status: string, theme: AppTheme): StatusTone {
    switch (status) {
        case "Active":
            return { color: theme.successText, bg: theme.successTint, dot: theme.success };
        case "Upcoming":
            return { color: theme.accentText, bg: theme.accentTint };
        default:
            return { color: theme.secondaryText, bg: theme.cardSecondary, neutral: true };
    }
}

/**
 * The load's status as a small pill. `onGrey` is for a chip sitting on a grey
 * card, where the grey "Past" pill would otherwise vanish into it.
 */
export function StatusChip({
    status,
    onGrey = false,
    style,
}: {
    status: string;
    onGrey?: boolean;
    style?: ViewStyle;
}) {
    const theme = useAppTheme();
    const tone = statusTone(status, theme);
    const bg = onGrey && tone.neutral ? theme.card : tone.bg;

    return (
        <View style={[styles.chip, { backgroundColor: bg }, style]}>
            {tone.dot ? (
                <View style={[styles.chipDot, { backgroundColor: tone.dot }]} />
            ) : null}
            <AppText variant="tiny" style={[styles.chipText, { color: tone.color }]}>
                {status}
            </AppText>
        </View>
    );
}

/** "2026-10-14, 11:00 India", leaving out whatever the broker did not fill in. */
export function appointmentLine(stop: ShipmentStop): string {
    const { date, time, timezone } = stopAppointment(stop);
    return [date, time ? [time, timezone].filter(Boolean).join(" ") : null]
        .filter(Boolean)
        .join(", ");
}

/*
| A white card per load, drawn as a trip: the load number beside a truck
| badge with its status, the route as a green pickup dot and a red drop pin
| on a dotted line, then the truck, carrier and stop count. The active load
| gets a blue edge so it stands out in the list.
*/
export default function ShipmentCard({ shipment, isActive = false, onPress }: Props) {
    const theme = useAppTheme();

    const stops = shipment.stops ?? [];
    const pickup = originStop(stops);
    const delivery = destinationStop(stops);

    return (
        <Card
            onPress={onPress}
            disabled={!onPress}
            padding={16}
            style={[
                styles.card,
                isActive && { borderColor: theme.primaryButton, borderWidth: 1.5 },
            ]}>
            <View style={styles.header}>
                <IconBadge icon="truck-outline" tone={isActive ? "brand" : "grey"} />
                <AppText
                    variant="title"
                    style={[styles.proNumber, { color: theme.text }]}
                    numberOfLines={1}>
                    {shipment.pro_number || shipment.shipment_no}
                </AppText>
                <StatusChip status={shipment.status} />
            </View>

            <RouteStops
                dense
                points={[
                    stopPoint("pickup", pickup),
                    stopPoint("drop", delivery),
                ]}
            />

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.meta}>
                <MetaItem icon="truck-outline" value={shipment.truck_number || "—"} />
                <MetaItem icon="domain" value={shipment.carrier_name || "—"} wide />
                <MetaItem
                    icon="map-marker-path"
                    value={`${stops.length} ${stops.length === 1 ? "stop" : "stops"}`}
                />
            </View>
        </Card>
    );
}

/** A stop as a route point; a missing stop shows a dash, as before. */
function stopPoint(kind: "pickup" | "drop", stop?: ShipmentStop) {
    if (!stop) return { kind, title: "—" };
    return {
        kind,
        title: stopTitle(stop),
        subtitle: stopSubtitle(stop),
        meta: appointmentLine(stop) || null,
    };
}

function MetaItem({
    icon,
    value,
    wide = false,
}: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    value: string;
    wide?: boolean;
}) {
    const theme = useAppTheme();

    return (
        <View style={[styles.metaItem, wide && styles.metaWide]}>
            <MaterialCommunityIcons name={icon} size={16} color={theme.secondaryText} />
            <AppText
                variant="caption"
                style={[styles.metaValue, { color: theme.text }]}
                numberOfLines={1}>
                {value}
            </AppText>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: 14,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    proNumber: {
        flex: 1,
        fontFamily: Fonts.bold,
        fontSize: 17,
    },
    chip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderRadius: Radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    chipDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    chipText: {
        fontFamily: Fonts.semiBold,
        fontSize: 12.5,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
    },
    meta: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
    },
    metaItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        flexShrink: 0,
        maxWidth: "35%",
    },
    metaWide: {
        flex: 1,
        flexShrink: 1,
        maxWidth: undefined,
    },
    metaValue: {
        fontFamily: Fonts.semiBold,
        flexShrink: 1,
    },
});
