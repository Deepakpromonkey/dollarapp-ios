import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import AppText from "@/components/AppText";
import LoadDrawer from "@/components/LoadDrawer";
import LoadHeader from "@/components/LoadHeader";
import RetryNotice from "@/components/loads/RetryNotice";
import ShipmentCard from "@/components/loads/ShipmentCard";
import SectionHeader from "@/components/SectionHeader";
import Card from "@/components/ui/Card";
import HeroHeader from "@/components/ui/HeroHeader";
import IconBadge from "@/components/ui/IconBadge";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useRefreshOnFocusAndForeground } from "@/hooks/useRefreshOnFocusAndForeground";
import { useShipments } from "@/hooks/useShipments";
import type { Shipment } from "@/types/shipment";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";

export default function LoadsScreen() {
    const theme = useAppTheme();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const { active, upcoming, past, loading, error, refresh } = useShipments();
    const [pulling, setPulling] = useState(false);

    useRefreshOnFocusAndForeground(refresh);

    /* The spinner follows the driver's pull, not the quiet refresh on focus. */
    const onPull = useCallback(async () => {
        setPulling(true);
        try {
            await refresh();
        } finally {
            setPulling(false);
        }
    }, [refresh]);

    // Nothing loaded and the request failed: "No active loads" would be a guess.
    const nothingLoaded =
        active.length === 0 && upcoming.length === 0 && past.length === 0;
    const showSections = !(error && nothingLoaded);

    // Every active load: showing only the first made any other one vanish from this tab.
    const activePreview = active;
    const upcomingPreview = upcoming.slice(0, 2);
    const pastPreview = past.slice(0, 2);

    const renderLoads = (
        loads: Shipment[],
        emptyLabel: string,
        isActive = false,
    ) => {
        if (loading && loads.length === 0) {
            return (
                <ActivityIndicator
                    color={theme.text}
                    style={{ marginVertical: 16 }}
                />
            );
        }

        // A quiet card the size of a row, so an empty section keeps its shape.
        if (loads.length === 0) {
            return (
                <Card style={styles.empty}>
                    <IconBadge icon="truck-outline" tone="grey" />
                    <AppText variant="label1" style={{ color: theme.secondaryText, flex: 1 }}>
                        {emptyLabel}
                    </AppText>
                </Card>
            );
        }

        return loads.map((s) => (
            <ShipmentCard
                key={s.id}
                shipment={s}
                isActive={isActive}
                onPress={() => router.push(`/loads/${s.id}`)}
            />
        ));
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.headerBg }]}>
            <HeroHeader
                bar={<LoadHeader onBlue onMenuPress={() => setDrawerOpen(true)} />}
                title="Loads"
                subtitle="Manage your current and upcoming transport schedule."
                overlap={SHEET_OVERLAP}>
                {/* How many loads are live and coming up, at a glance. */}
                {!nothingLoaded ? (
                    <View style={styles.summary}>
                        <View style={[styles.summaryPill, { backgroundColor: theme.headerButton }]}>
                            <AppText style={[styles.summaryValue, { color: theme.onHeader }]}>
                                {active.length}
                            </AppText>
                            <AppText style={[styles.summaryLabel, { color: theme.onHeaderMuted }]}>
                                active
                            </AppText>
                        </View>
                        <View style={[styles.summaryPill, { backgroundColor: theme.headerButton }]}>
                            <AppText style={[styles.summaryValue, { color: theme.onHeader }]}>
                                {upcoming.length}
                            </AppText>
                            <AppText style={[styles.summaryLabel, { color: theme.onHeaderMuted }]}>
                                upcoming
                            </AppText>
                        </View>
                    </View>
                ) : null}
            </HeroHeader>

            {/* A rounded sheet over the band; the band stays put while this scrolls. */}
            <ScrollView
                style={[styles.sheet, { backgroundColor: theme.background }]}
                contentContainerStyle={styles.content}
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
                            nothingLoaded
                                ? "Couldn't get your loads"
                                : "Couldn't update your loads"
                        }
                        message={error}
                        onRetry={onPull}
                        busy={pulling}
                        style={styles.notice}
                    />
                ) : upcoming.length > 0 ? (
                    <View
                        style={[
                            styles.banner,
                            { backgroundColor: theme.accentTint },
                        ]}>
                        <IconBadge icon="check-decagram" tone="brand" style={{ backgroundColor: theme.card }} />
                        <AppText
                            variant="label"
                            style={{ color: theme.text, flex: 1 }}>
                            Your next scheduled load is ready.
                        </AppText>
                    </View>
                ) : null}

                {showSections && (
                    <>
                        <View style={styles.section}>
                            <SectionHeader label="Active" dot="accent" />
                            <View style={styles.list}>{renderLoads(activePreview, "No active loads", true)}</View>
                        </View>

                        <View style={styles.section}>
                            <SectionHeader
                                label="Upcoming"
                                right={
                                    <Pressable
                                        onPress={() =>
                                            router.push("/loads/upcoming")
                                        }
                                        hitSlop={8}>
                                        <AppText
                                            variant="label"
                                            style={{ color: theme.accentText }}>
                                            See all
                                        </AppText>
                                    </Pressable>
                                }
                            />
                            <View style={styles.list}>{renderLoads(upcomingPreview, "No upcoming loads")}</View>
                        </View>

                        <View style={styles.section}>
                            <SectionHeader
                                label="Past"
                                right={
                                    <Pressable
                                        onPress={() => router.push("/loads/past")}
                                        hitSlop={8}>
                                        <AppText
                                            variant="label"
                                            style={{ color: theme.accentText }}>
                                            See all
                                        </AppText>
                                    </Pressable>
                                }
                            />
                            <View style={styles.list}>{renderLoads(pastPreview, "No past loads")}</View>
                        </View>
                    </>
                )}
            </ScrollView>

            <LoadDrawer
                visible={drawerOpen}
                onClose={() => setDrawerOpen(false)}
            />
        </View>
    );
}

/* How far the rounded sheet reaches up over the blue band. */
const SHEET_OVERLAP = 24;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    summary: {
        flexDirection: "row",
        gap: 8,
        paddingHorizontal: 20,
        paddingTop: 14,
    },
    summaryPill: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: Radius.pill,
    },
    summaryValue: {
        fontFamily: Fonts.bold,
        fontSize: 15,
        lineHeight: 20,
    },
    summaryLabel: {
        fontFamily: Fonts.medium,
        fontSize: 13,
        lineHeight: 18,
    },
    sheet: {
        flex: 1,
        marginTop: -SHEET_OVERLAP,
        borderTopLeftRadius: Radius.sheet,
        borderTopRightRadius: Radius.sheet,
    },
    content: {
        paddingTop: 20,
        paddingBottom: 32,
        paddingHorizontal: 16,
    },
    notice: {
        marginBottom: 24,
    },
    /* "Your next load is ready": a soft blue strip, like a delivery app's promo banner. */
    banner: {
        marginBottom: 24,
        borderRadius: Radius.lg,
        paddingHorizontal: 14,
        paddingVertical: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    section: {
        marginBottom: 24,
    },
    list: {
        gap: 12,
    },
    empty: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
});
