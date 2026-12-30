import AppText from "@/components/AppText";
import NavHeader from "@/components/NavHeader";
import RetryNotice from "@/components/loads/RetryNotice";
import ShipmentCard from "@/components/loads/ShipmentCard";
import Card from "@/components/ui/Card";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useRefreshOnFocusAndForeground } from "@/hooks/useRefreshOnFocusAndForeground";
import { useShipments } from "@/hooks/useShipments";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function AllUpcomingScreen() {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();
    const { upcoming, loading, error, refresh } = useShipments();
    const [pulling, setPulling] = useState(false);

    useRefreshOnFocusAndForeground(refresh);

    const onPull = useCallback(async () => {
        setPulling(true);
        try {
            await refresh();
        } finally {
            setPulling(false);
        }
    }, [refresh]);

    return (
        <SafeAreaView
            edges={["top"]}
            style={[styles.screen, { backgroundColor: theme.background }]}>
            <NavHeader title="Upcoming loads" />

            {loading && upcoming.length === 0 ? (
                <View style={styles.center}>
                    <ActivityIndicator color={theme.primaryButton} size="large" />
                </View>
            ) : (
                // Kept on errors too, so pulling down is always a way to try again.
                <ScrollView
                    contentContainerStyle={[
                        styles.list,
                        { paddingBottom: insets.bottom + 32 },
                    ]}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={pulling}
                            onRefresh={onPull}
                            tintColor={theme.primaryButton}
                        />
                    }>
                    {error ? (
                        <RetryNotice
                            title={
                                upcoming.length === 0
                                    ? "Couldn't get your loads"
                                    : "Couldn't update your loads"
                            }
                            message={error}
                            onRetry={onPull}
                            busy={pulling}
                        />
                    ) : upcoming.length === 0 ? (
                        <Card style={styles.empty}>
                            <View style={[styles.emptyArt, { backgroundColor: theme.accentTint }]}>
                                <MaterialCommunityIcons
                                    name="calendar-blank-outline"
                                    size={32}
                                    color={theme.accentText}
                                />
                            </View>
                            <AppText
                                variant="h3"
                                style={{ color: theme.text, textAlign: "center" }}>
                                No upcoming loads
                            </AppText>
                        </Card>
                    ) : null}

                    {upcoming.map((s) => (
                        <ShipmentCard
                            key={s.id}
                            shipment={s}
                            onPress={() => router.push(`/loads/${s.id}`)}
                        />
                    ))}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    list: {
        paddingHorizontal: 16,
        paddingTop: 4,
        gap: 12,
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    /* Nothing to show: a centred card with the picture in a soft blue circle. */
    empty: {
        alignItems: "center",
        gap: 14,
        paddingVertical: 40,
    },
    emptyArt: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: "center",
        alignItems: "center",
    },
});
