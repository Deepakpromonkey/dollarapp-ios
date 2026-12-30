import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import RouteStops from "@/components/ui/RouteStops";
import { type AppTheme } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

export type TripStatus = "clean" | "issue" | "pending";

export interface ProfileActivityItem {
    id: string;
    date: string;
    tripId: string;
    status: TripStatus;
    origin: string;
    originTime: string;
    destination: string;
    destinationTime: string;
}

interface ProfileActivityCardProps {
    item: ProfileActivityItem;
    onViewDetails?: () => void;
}

const statusConfig = (
    theme: AppTheme,
): Record<TripStatus, { label: string; color: string; bg: string }> => ({
    clean: { label: "Clean", color: theme.successText, bg: theme.successTint },
    issue: { label: "Issue", color: theme.dangerText, bg: theme.dangerTint },
    pending: { label: "Pending", color: theme.warningText, bg: theme.warningTint },
});

/*
| A load in a white card, drawn as a route: a green dot for the pickup, a red
| pin for the delivery, a dotted line between them. "View details" runs
| along the bottom of the card.
*/
export default function ProfileActivityCard({
    item,
    onViewDetails,
}: ProfileActivityCardProps) {
    const theme = useAppTheme();
    const cfg = statusConfig(theme)[item.status];

    return (
        <Card padding={0}>
            <View style={styles.body}>
                <View style={styles.topRow}>
                    <IconBadge icon="truck-outline" tone="brand" size="sm" />
                    <AppText
                        variant="label"
                        numberOfLines={1}
                        style={{ color: theme.text, flex: 1 }}>
                        ID: {item.tripId}
                    </AppText>
                </View>

                <RouteStops
                    points={[
                        {
                            kind: "pickup",
                            title: item.origin,
                            meta: item.originTime || null,
                        },
                        {
                            kind: "drop",
                            title: item.destination,
                            meta: item.destinationTime || null,
                        },
                    ]}
                />
            </View>

            <Pressable
                onPress={onViewDetails}
                style={({ pressed }) => [
                    styles.footer,
                    { borderTopColor: theme.border, opacity: pressed ? 0.6 : 1 },
                ]}>
                <AppText variant="label" style={{ color: theme.accentText }}>
                    View details
                </AppText>
                <MaterialCommunityIcons
                    name="chevron-right"
                    size={20}
                    color={theme.accentText}
                />
            </Pressable>
        </Card>
    );
}

const styles = StyleSheet.create({
    body: {
        padding: 16,
        gap: 14,
    },
    topRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    footer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
});
