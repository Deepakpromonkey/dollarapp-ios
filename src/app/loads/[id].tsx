import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import NavHeader from "@/components/NavHeader";
import SectionHeader from "@/components/SectionHeader";
import RetryNotice from "@/components/loads/RetryNotice";
import {
    StatusChip,
    appointmentLine,
    statusTone,
} from "@/components/loads/ShipmentCard";
import StopEventsCard from "@/components/loads/StopEventsCard";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import RouteStops, { type RoutePoint } from "@/components/ui/RouteStops";
import StickyFooter from "@/components/ui/StickyFooter";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useRefreshOnFocusAndForeground } from "@/hooks/useRefreshOnFocusAndForeground";
import { useShipments } from "@/hooks/useShipments";
import { ApiError } from "@/lib/api";
import { invalidate } from "@/lib/invalidate";
import { friendlyError, loadApi } from "@/lib/loadApi";
import type { Shipment, ShipmentStop } from "@/types/shipment";
import { estimatedRouteMiles, formatMiles } from "@/utils/geo";
import { markLoadNotificationsRead } from "@/utils/notificationRouting";
import {
    destinationStop,
    orderedStops,
    originStop,
    stopTitle,
} from "@/utils/stops";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

type Glyph = keyof typeof MaterialCommunityIcons.glyphMap;

/*
| One detail of the load: its icon in a small blue square, a grey label and
| the value under it. A hairline, starting after the icon, sits above every
| row but a card's first.
*/
function InfoLine({
    icon,
    label,
    value,
    first = false,
}: {
    icon: Glyph;
    label: string;
    value: string | null | undefined;
    first?: boolean;
}) {
    const theme = useAppTheme();
    return (
        <View>
            {!first ? (
                <View style={[styles.infoDivider, { backgroundColor: theme.border }]} />
            ) : null}
            <View style={styles.infoLine}>
                <IconBadge icon={icon} size="sm" />
                <View style={styles.infoText}>
                    <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                        {label}
                    </AppText>
                    <AppText variant="label" style={{ color: theme.text }}>
                        {value || "—"}
                    </AppText>
                </View>
            </View>
        </View>
    );
}

/* A figure in a soft grey panel inside the summary card: distance, stops. */
function StatTile({
    icon,
    label,
    value,
    caption,
}: {
    icon: Glyph;
    label: string;
    value: string;
    caption?: string;
}) {
    const theme = useAppTheme();
    return (
        <View style={[styles.statTile, { backgroundColor: theme.cardSecondary }]}>
            <View style={styles.statLabel}>
                <MaterialCommunityIcons name={icon} size={14} color={theme.secondaryText} />
                <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                    {label}
                </AppText>
            </View>
            <AppText variant="title" style={{ color: theme.text, fontFamily: Fonts.bold }}>
                {value}
            </AppText>
            {caption ? (
                <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                    {caption}
                </AppText>
            ) : null}
        </View>
    );
}

type StopKind = "pickup" | "delivery" | "other";

function stopKind(stop: ShipmentStop): StopKind {
    const type = (stop.stop_type ?? "").trim().toLowerCase();
    return type === "pickup" || type === "delivery" ? type : "other";
}

/* Short place name for the chat header: the city when there is one. */
function placeName(stop?: ShipmentStop): string {
    return stop ? stop.city?.trim() || stopTitle(stop) : "";
}

/*
| Distance is worked out from the stops' coordinates (straight lines between
| them, stretched by a road factor), so it is labelled as an estimate. With a
| stop the broker never located there is nothing honest to show.
*/
function distanceTile(stops: ShipmentStop[]): { value: string; caption?: string } {
    if (stops.length < 2) return { value: "—" };

    const miles = estimatedRouteMiles(stops);
    return miles === null
        ? { value: "—", caption: "Stop location pending" }
        : { value: `≈ ${formatMiles(miles)}`, caption: "Estimated road distance" };
}

function CarrierDetails({ shipment }: { shipment: Shipment }) {
    return (
        <Card padding={0}>
            <InfoLine first icon="domain" label="Carrier name" value={shipment.carrier_name} />
            <InfoLine
                icon="card-account-details-outline"
                label="Carrier MC"
                value={shipment.carrier_mc}
            />
            <InfoLine icon="certificate-outline" label="Carrier DOT" value={shipment.carrier_dot} />
            <InfoLine icon="phone-outline" label="Carrier phone" value={shipment.carrier_phone} />
        </Card>
    );
}

function TruckDetails({ shipment }: { shipment: Shipment }) {
    return (
        <Card padding={0}>
            <InfoLine first icon="truck-outline" label="Truck #" value={shipment.truck_number} />
            <InfoLine icon="truck-trailer" label="Trailer #" value={shipment.trailer_number} />
            {(shipment.driver_phone_1 || shipment.driver_type) && (
                <>
                    <InfoLine icon="cellphone" label="Driver phone" value={shipment.driver_phone_1} />
                    <InfoLine icon="account-outline" label="Driver type" value={shipment.driver_type} />
                </>
            )}
        </Card>
    );
}


export default function LoadDetailScreen() {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { active, upcoming, past, loading, error, refresh } = useShipments();
    const [activating, setActivating] = useState(false);
    const [pulling, setPulling] = useState(false);
    const [lookedUp, setLookedUp] = useState(false);

    const onPull = useCallback(async () => {
        setPulling(true);
        try {
            await refresh();
        } finally {
            setPulling(false);
        }
    }, [refresh]);

    // The list is keyed by id, but every journey endpoint is keyed by uuid, so
    // match on either — a link built from one should not dead-end on the other.
    const shipment = useMemo(
        () =>
            [...active, ...upcoming, ...past].find(
                (s) => String(s.id) === id || s.uuid === id,
            ),
        [active, upcoming, past, id],
    );

    /*
    | Seeing the load is what "New load assigned" asked for, so its inbox row
    | is done with. The broker's push carries no inbox uuid, and the sync files
    | the row up to a minute after it, so this runs on every return to the
    | screen as well as when it opens: a later look clears a row that landed
    | after the first one. By uuid, which the route may not carry (the profile
    | links by id), hence the load the store found.
    */
    const shipmentUuid = shipment?.uuid ?? null;

    useEffect(() => {
        void markLoadNotificationsRead("load_assigned", shipmentUuid);
    }, [shipmentUuid]);

    const refreshOnReturn = useCallback(() => {
        void refresh();
        void markLoadNotificationsRead("load_assigned", shipmentUuid);
    }, [refresh, shipmentUuid]);

    useRefreshOnFocusAndForeground(refreshOnReturn);

    /*
    | A link from a push or the notification list can name a load assigned
    | after the list was last fetched. Ask the server once more before telling
    | the driver it does not exist.
    */
    useEffect(() => {
        if (shipment || lookedUp) return;

        let current = true;
        refresh().finally(() => {
            if (current) setLookedUp(true);
        });
        return () => {
            current = false;
        };
    }, [shipment, lookedUp, refresh]);

    const tone = statusTone(shipment?.status ?? "", theme);

    if (!shipment && (loading || !lookedUp)) {
        return (
            <SafeAreaView
                edges={["top"]}
                style={[styles.screen, { backgroundColor: theme.background }]}>
                <NavHeader title="Load details" />
                <View style={styles.center}>
                    <ActivityIndicator color={theme.primaryButton} size="large" />
                </View>
            </SafeAreaView>
        );
    }

    if (!shipment) {
        return (
            <SafeAreaView
                edges={["top"]}
                style={[styles.screen, { backgroundColor: theme.background }]}>
                <NavHeader title="Load details" />
                <ScrollView
                    contentContainerStyle={[
                        styles.centerScroll,
                        { paddingBottom: insets.bottom + 32 },
                    ]}
                    refreshControl={
                        <RefreshControl
                            refreshing={pulling}
                            onRefresh={onPull}
                            tintColor={theme.primaryButton}
                        />
                    }>
                    <Card style={styles.emptyCard}>
                        <View
                            style={[
                                styles.emptyArt,
                                { backgroundColor: error ? theme.dangerTint : theme.accentTint },
                            ]}>
                            <MaterialCommunityIcons
                                name="truck-alert-outline"
                                size={32}
                                color={error ? theme.dangerText : theme.accentText}
                            />
                        </View>
                        <AppText
                            variant="h3"
                            style={{ color: theme.text, textAlign: "center" }}>
                            {error ? "Couldn't open this load" : "Load not found"}
                        </AppText>
                        <AppText
                            variant="caption"
                            style={{ color: theme.secondaryText, textAlign: "center" }}>
                            {error ?? "It may have been removed or given to another driver."}
                        </AppText>
                        <AppButton
                            title="Try again"
                            onPress={onPull}
                            loading={pulling}
                            style={styles.retryButton}
                        />
                    </Card>
                </ScrollView>
            </SafeAreaView>
        );
    }

    const stops = orderedStops(shipment.stops);
    const pickup = originStop(stops);
    const delivery = destinationStop(stops);
    const distance = distanceTile(stops);
    const loadName = shipment.shipment_no || shipment.pro_number;

    const hasEvents = (stop?: ShipmentStop): stop is ShipmentStop =>
        (stop?.events?.length ?? 0) > 0;

    /*
    | Every stop in order on one route: a green dot for a pickup, a red pin
    | for a delivery, a ring for anything else. The stop's type sits above its
    | name and the full street address under it.
    */
    const routePoints = stops.map((stop): RoutePoint => {
        const kind = stopKind(stop);
        return {
            key: String(stop.id),
            kind: kind === "pickup" ? "pickup" : kind === "delivery" ? "drop" : "stop",
            label: stop.stop_type || "Stop",
            title: stopTitle(stop),
            subtitle: [stop.address, stop.city, stop.state, stop.zipcode]
                .filter(Boolean)
                .join(", "),
            meta: appointmentLine(stop),
            right:
                pickup && stop.id === pickup.id ? (
                    <View style={[styles.readyChip, { backgroundColor: tone.bg }]}>
                        <AppText
                            variant="tiny"
                            style={{ color: tone.color, fontFamily: Fonts.semiBold }}>
                            Pickup ready
                        </AppText>
                    </View>
                ) : undefined,
        };
    });

    /* The screen's one main action, kept in the bar at the bottom. */
    const showActivate = !!shipment.can_activate;
    const showBlocked =
        !shipment.can_activate && !shipment.is_activated && !!shipment.activation_blocked_by;
    const showOpenTrip = !!shipment.is_activated && shipment.status !== "Past";
    const hasFooter = showActivate || showBlocked || showOpenTrip;

    /**
     * Start the load. The API refuses a second activation, so a driver who
     * double-taps gets told it is already running rather than a silent no-op.
     */
    const activate = async () => {
        setActivating(true);
        try {
            await loadApi.activate(shipment.uuid);
            // My Trip, the Loads tab and this screen all show the load's state.
            invalidate("shipments", "trip");
            Alert.alert(
                "Load activated",
                "This load is now active. You can start your trip.",
                [{ text: "Go to trip", onPress: () => router.dismissTo("/(tabs)/trip") },
                 { text: "Stay here", style: "cancel" }],
            );
        } catch (err: unknown) {
            // Another load is under way (one at a time): say which, and offer the way to it.
            if (err instanceof ApiError && err.status === 409) {
                invalidate("shipments");
                Alert.alert("Finish your active load first", err.message, [
                    { text: "Not now", style: "cancel" },
                    { text: "Go to My Trip", onPress: () => router.dismissTo("/(tabs)/trip") },
                ]);
                return;
            }
            Alert.alert(
                "Could not activate",
                friendlyError(err, "Please try again."),
            );
        } finally {
            setActivating(false);
        }
    };

    return (
        <SafeAreaView
            edges={["top"]}
            style={[styles.screen, { backgroundColor: theme.background }]}>
            <NavHeader title="Load details" />

            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingBottom: hasFooter ? 24 : insets.bottom + 32 },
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
                        title="Couldn't update this load"
                        message={error}
                        onRetry={onPull}
                        busy={pulling}
                    />
                ) : null}

                {/* The load at a glance: its name and status, the whole route,
                    and how far and how many stops. */}
                <Card>
                    <View style={styles.summaryTop}>
                        <IconBadge icon="truck-outline" tone="brand" size="lg" />
                        <AppText
                            variant="h2"
                            numberOfLines={2}
                            style={[styles.summaryName, { color: theme.text }]}>
                            {loadName}
                        </AppText>
                        <StatusChip status={shipment.status} />
                    </View>

                    {routePoints.length > 0 ? (
                        <>
                            <View style={[styles.divider, { backgroundColor: theme.border }]} />
                            <RouteStops points={routePoints} titleLines={2} subtitleLines={2} />
                        </>
                    ) : null}

                    <View style={styles.stats}>
                        <StatTile
                            icon="map-marker-distance"
                            label="Distance"
                            value={distance.value}
                            caption={distance.caption}
                        />
                        <StatTile
                            icon="map-marker-multiple-outline"
                            label="Stops"
                            value={String(stops.length)}
                        />
                    </View>
                </Card>

                {/* Nothing else on this load can happen until it is started,
                    so its button waits in the bar at the bottom. */}
                {shipment.can_activate && (
                    <Card style={styles.statusCard}>
                        <IconBadge icon="play-circle-outline" tone="brand" />
                        <View style={styles.statusText}>
                            <AppText variant="h3" style={{ color: theme.text }}>
                                Ready to start?
                            </AppText>
                            <AppText variant="caption" style={{ color: theme.secondaryText }}>
                                Activating this load unlocks equipment verification and the trip steps.
                            </AppText>
                        </View>
                    </Card>
                )}

                {/* One load at a time: instead of an Activate button that would be refused, name the load in the way. */}
                {!shipment.can_activate && !shipment.is_activated && shipment.activation_blocked_by && (
                    <Card
                        style={[
                            styles.statusCard,
                            { backgroundColor: theme.warningTint, borderColor: theme.warningTint },
                        ]}>
                        <IconBadge
                            icon="alert-outline"
                            tone="amber"
                            style={{ backgroundColor: theme.card }}
                        />
                        <View style={styles.statusText}>
                            <AppText variant="h3" style={{ color: theme.text }}>
                                Finish your active load first
                            </AppText>
                            <AppText variant="caption" style={{ color: theme.secondaryText }}>
                                You are on {shipment.activation_blocked_by.shipment_no}. Complete it before
                                starting this load.
                            </AppText>
                        </View>
                    </Card>
                )}

                {/* A delivered load is still "activated" (it has a journey), but it is Past. */}
                {shipment.is_activated && shipment.status === "Past" && (
                    <Card style={styles.statusRow}>
                        <IconBadge icon="truck-check" tone="green" />
                        <AppText variant="label" style={{ color: theme.text, flex: 1 }}>
                            This load is delivered
                        </AppText>
                    </Card>
                )}

                {shipment.is_activated && shipment.status !== "Past" && (
                    <Card style={styles.statusRow}>
                        <IconBadge icon="check-decagram" tone="green" />
                        <AppText variant="label" style={{ color: theme.text, flex: 1 }}>
                            This load is active
                        </AppText>
                    </Card>
                )}

                {/* Talking to dispatch about this load. The badge is the count
                    of broker messages the driver has not opened. */}
                <Card>
                    <View style={styles.statusRow}>
                        <IconBadge icon="message-text-outline" tone="brand" />
                        <AppText variant="label" style={{ color: theme.text, flex: 1 }}>
                            Message dispatch
                        </AppText>
                        {shipment.unread_messages > 0 && (
                            <View
                                style={[
                                    styles.badge,
                                    { backgroundColor: theme.err },
                                ]}>
                                <AppText
                                    variant="tiny"
                                    style={{ color: theme.textCommon, fontFamily: Fonts.bold }}>
                                    {shipment.unread_messages}
                                </AppText>
                            </View>
                        )}
                    </View>
                    <AppButton
                        title={
                            shipment.unread_messages > 0
                                ? `Open chat (${shipment.unread_messages} new)`
                                : "Open chat"
                        }
                        variant="secondary"
                        onPress={() =>
                            router.push({
                                pathname: "/chat",
                                params: {
                                    uuid: shipment.uuid,
                                    title: [
                                        loadName,
                                        pickup && delivery
                                            ? `${placeName(pickup)} → ${placeName(delivery)}`
                                            : "",
                                    ]
                                        .filter(Boolean)
                                        .join(" · "),
                                },
                            })
                        }
                        style={{ marginTop: 14 }}
                    />
                </Card>

                <View style={styles.section}>
                    <SectionHeader label="Shipment details" />
                    <Card padding={0}>
                        <InfoLine
                            first
                            icon="file-document-outline"
                            label="Shipment no"
                            value={shipment.shipment_no}
                        />
                        <InfoLine icon="barcode" label="PRO number" value={shipment.pro_number} />
                        {shipment.trailer_number ? (
                            <>
                                <InfoLine
                                    icon="truck-trailer"
                                    label="Trailer #"
                                    value={shipment.trailer_number}
                                />
                                <InfoLine
                                    icon="crosshairs-gps"
                                    label="Tracking"
                                    value={shipment.tracking_number}
                                />
                            </>
                        ) : null}
                    </Card>
                </View>

                <View style={styles.section}>
                    <SectionHeader label="Carrier" />
                    <CarrierDetails shipment={shipment} />
                </View>

                {(shipment.truck_number || shipment.driver_phone_1) && (
                    <View style={styles.section}>
                        <SectionHeader label="Equipment" />
                        <TruckDetails shipment={shipment} />
                    </View>
                )}

                {/* The broker's questions. Only worth showing once the load is
                    running — before that there is nothing to answer them about,
                    and the API will not accept them anyway. */}
                {shipment.is_activated && hasEvents(pickup) && (
                    <View style={styles.section}>
                        <SectionHeader label="Pickup questions" />
                        <StopEventsCard
                            card
                            shipmentUuid={shipment.uuid}
                            stopId={pickup.id}
                            title={stopTitle(pickup)}
                        />
                    </View>
                )}

                {/* A one-stop load has the same stop at both ends: ask once. */}
                {shipment.is_activated && hasEvents(delivery) && delivery.id !== pickup?.id && (
                    <View style={styles.section}>
                        <SectionHeader label="Delivery questions" />
                        <StopEventsCard
                            card
                            shipmentUuid={shipment.uuid}
                            stopId={delivery.id}
                            title={stopTitle(delivery)}
                        />
                    </View>
                )}

            </ScrollView>

            {/* dismissTo, not push: pushing the tabs from here stacks a
                second copy of them over the first. */}
            {hasFooter ? (
                <StickyFooter>
                    {showActivate ? (
                        <AppButton
                            title={activating ? "Activating..." : "Activate load"}
                            onPress={activate}
                            loading={activating}
                        />
                    ) : null}
                    {showBlocked ? (
                        <AppButton
                            title="Go to My Trip"
                            onPress={() => router.dismissTo("/(tabs)/trip")}
                        />
                    ) : null}
                    {showOpenTrip ? (
                        <AppButton
                            title="Open trip"
                            onPress={() => router.dismissTo("/(tabs)/trip")}
                        />
                    ) : null}
                </StickyFooter>
            ) : null}
        </SafeAreaView>
    );
}


const styles = StyleSheet.create({
    screen: { flex: 1 },

    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },

    centerScroll: {
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 16,
    },

    /* Not found / could not open: a centred card with a big tinted circle. */
    emptyCard: {
        alignItems: "center",
        gap: 10,
        paddingVertical: 32,
        paddingHorizontal: 24,
    },

    emptyArt: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 6,
    },

    retryButton: {
        marginTop: 12,
        alignSelf: "stretch",
    },

    content: {
        paddingHorizontal: 16,
        paddingTop: 4,
        gap: 12,
    },

    /* A titled group: the title and its card, a little apart from the rest. */
    section: {
        marginTop: 8,
    },

    summaryTop: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },

    summaryName: {
        flex: 1,
        minWidth: 0,
    },

    divider: {
        height: StyleSheet.hairlineWidth,
        marginVertical: 16,
    },

    stats: {
        flexDirection: "row",
        gap: 10,
        marginTop: 16,
    },

    statTile: {
        flex: 1,
        borderRadius: Radius.sm,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 2,
    },

    statLabel: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },

    readyChip: {
        flexShrink: 0,
        borderRadius: Radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 3,
    },

    /* A status with a line or two of explanation beside its badge. */
    statusCard: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
    },

    statusText: {
        flex: 1,
        minWidth: 0,
        gap: 4,
    },

    /* A one-line status, or the head of a card: badge, label, extra. */
    statusRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },

    badge: {
        minWidth: 24,
        height: 24,
        borderRadius: Radius.pill,
        paddingHorizontal: 7,
        alignItems: "center",
        justifyContent: "center",
    },

    infoLine: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },

    infoText: {
        flex: 1,
        minWidth: 0,
        gap: 1,
    },

    /* Starts after the icon: the card's 16, the 32 badge and the 12 gap. */
    infoDivider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 16 + 32 + 12,
    },
});
