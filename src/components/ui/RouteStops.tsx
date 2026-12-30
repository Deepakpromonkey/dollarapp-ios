import AppText from "@/components/AppText";
import { Fonts } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

export type RoutePointKind = "pickup" | "drop" | "stop";

export interface RoutePoint {
    key?: string;
    kind: RoutePointKind;
    title: string;
    /** The address line under the name. */
    subtitle?: string | null;
    /** A small extra line, such as the appointment. */
    meta?: string | null;
    /** A short tag above the name: "Pickup", "Drop", "Stop 2". */
    label?: string | null;
    /** A short note at the right end of the tag's line: a time, a status. No taller than that line. */
    aside?: ReactNode;
    /** A finished stop: drawn quieter. */
    done?: boolean;
    /** Something at the right end of the row: a chip, a time. */
    right?: ReactNode;
}

interface RouteStopsProps {
    points: RoutePoint[];
    /** Tighter rows, for cards in a list. */
    dense?: boolean;
    /** A quiet line between the first and second point, e.g. "+2 stops in between". */
    betweenNote?: string | null;
    /** Lines allowed for each name. */
    titleLines?: number;
    /** Lines allowed for each address. */
    subtitleLines?: number;
    style?: StyleProp<ViewStyle>;
}

/* Enough dashes for the tallest row; the column clips the rest. */
const DASHES = Array.from({ length: 24 }, (_, i) => i);
const TITLE_LINE = 20;
const LABEL_LINE = 16;

/*
| A load drawn as a trip: a green dot for the pickup, a red pin for the drop,
| grey rings for stops in between, joined by a dotted line. Used wherever a
| load appears, so every load looks like a route at a glance.
*/
export default function RouteStops({
    points,
    dense = false,
    betweenNote,
    titleLines = 1,
    subtitleLines = 1,
    style,
}: RouteStopsProps) {
    const theme = useAppTheme();
    const gap = dense ? 12 : 18;

    const dashes = (
        <View style={styles.connector}>
            {DASHES.map((i) => (
                <View key={i} style={[styles.dash, { backgroundColor: theme.routeLine }]} />
            ))}
        </View>
    );

    return (
        <View style={style}>
            {points.map((p, index) => {
                const isLast = index === points.length - 1;
                const hasLabelLine = !!p.label || !!p.aside;
                const markerTop = (hasLabelLine ? LABEL_LINE : 0) + (TITLE_LINE - MARKER_BOX) / 2;

                return (
                    <View key={p.key ?? `${p.kind}-${index}`}>
                        <View style={styles.row}>
                            <View style={styles.markerCol}>
                                <View style={{ height: markerTop }} />
                                <Marker kind={p.kind} />
                                {!isLast ? dashes : null}
                            </View>

                            <View
                                style={[
                                    styles.textCol,
                                    { paddingBottom: isLast ? 0 : gap },
                                ]}>
                                {p.aside ? (
                                    <View style={styles.labelRow}>
                                        <AppText
                                            variant="tiny"
                                            style={{ color: theme.secondaryText, lineHeight: LABEL_LINE }}
                                            numberOfLines={1}>
                                            {p.label ?? ""}
                                        </AppText>
                                        {p.aside}
                                    </View>
                                ) : p.label ? (
                                    <AppText
                                        variant="tiny"
                                        style={{ color: theme.secondaryText, lineHeight: LABEL_LINE }}
                                        numberOfLines={1}>
                                        {p.label}
                                    </AppText>
                                ) : null}
                                <View style={styles.titleRow}>
                                    <AppText
                                        style={[
                                            styles.title,
                                            { color: p.done ? theme.secondaryText : theme.text },
                                        ]}
                                        numberOfLines={titleLines}>
                                        {p.title}
                                    </AppText>
                                    {p.right ?? null}
                                </View>
                                {p.subtitle ? (
                                    <AppText
                                        variant="caption"
                                        style={{ color: theme.secondaryText }}
                                        numberOfLines={subtitleLines}>
                                        {p.subtitle}
                                    </AppText>
                                ) : null}
                                {p.meta ? (
                                    <View style={styles.metaRow}>
                                        <MaterialCommunityIcons
                                            name="clock-outline"
                                            size={13}
                                            color={theme.secondaryText}
                                        />
                                        <AppText
                                            variant="tiny"
                                            style={{ color: theme.secondaryText, flexShrink: 1 }}
                                            numberOfLines={1}>
                                            {p.meta}
                                        </AppText>
                                    </View>
                                ) : null}
                            </View>
                        </View>

                        {index === 0 && betweenNote && points.length > 1 ? (
                            <View style={styles.row}>
                                <View style={styles.markerCol}>{dashes}</View>
                                <View style={[styles.textCol, styles.noteCol]}>
                                    <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                                        {betweenNote}
                                    </AppText>
                                </View>
                            </View>
                        ) : null}
                    </View>
                );
            })}
        </View>
    );
}

const MARKER_BOX = 20;

/** The route's markers on their own: green dot, red pin, grey ring. */
export function Marker({ kind }: { kind: RoutePointKind }) {
    const theme = useAppTheme();

    if (kind === "pickup") {
        return (
            <View style={styles.markerBox}>
                <View style={[styles.pickup, { backgroundColor: theme.pickup }]}>
                    <View style={[styles.pickupHole, { backgroundColor: theme.card }]} />
                </View>
            </View>
        );
    }

    if (kind === "drop") {
        return (
            <View style={styles.markerBox}>
                <MaterialCommunityIcons name="map-marker" size={22} color={theme.drop} />
            </View>
        );
    }

    return (
        <View style={styles.markerBox}>
            <View
                style={[
                    styles.stop,
                    { borderColor: theme.secondaryText, backgroundColor: theme.card },
                ]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "stretch",
    },
    markerCol: {
        width: 24,
        alignItems: "center",
        marginRight: 12,
    },
    markerBox: {
        width: MARKER_BOX,
        height: MARKER_BOX,
        alignItems: "center",
        justifyContent: "center",
    },
    pickup: {
        width: 16,
        height: 16,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
    },
    pickupHole: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    stop: {
        width: 12,
        height: 12,
        borderRadius: 6,
        borderWidth: 3,
    },
    connector: {
        flex: 1,
        minHeight: 10,
        overflow: "hidden",
        alignItems: "center",
        paddingTop: 3,
        gap: 3,
    },
    dash: {
        width: 2,
        height: 3,
        borderRadius: 1,
    },
    textCol: {
        flex: 1,
        minWidth: 0,
    },
    noteCol: {
        paddingTop: 0,
        paddingBottom: 10,
        marginTop: -6,
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    // The tag on the left, its note pushed to the right, one tiny line tall.
    labelRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        height: LABEL_LINE,
    },
    title: {
        flex: 1,
        fontFamily: Fonts.semiBold,
        fontSize: 15,
        lineHeight: TITLE_LINE,
    },
    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        marginTop: 3,
    },
});
