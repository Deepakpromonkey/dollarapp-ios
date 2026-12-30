import { Fonts } from "@/constants/fonts";
import { Palette, Radius } from "@/constants/theme";
import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import LiveCamera, { CaptureResult } from "@/components/LiveCamera";
import NavHeader from "@/components/NavHeader";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import IconBadge from "@/components/ui/IconBadge";
import RouteStops from "@/components/ui/RouteStops";
import StickyFooter from "@/components/ui/StickyFooter";
import { useAppTheme } from "@/hooks/useAppTheme";
import { api } from "@/lib/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
    Alert,
    Image,
    Modal,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";

type DeliveryCondition = "Clean" | "Claused";

export default function CompleteDeliveryFormScreen() {
    const theme = useAppTheme();
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    // Nothing is chosen until the driver chooses: a preset "Clean" recorded damaged freight as clean.
    const [condition, setCondition] = useState<DeliveryCondition | null>(null);
    const [cameraVisible, setCameraVisible] = useState(false);
    const [podPhoto, setPodPhoto] = useState<CaptureResult | null>(null);
    const [receiverName, setReceiverName] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const podCaptured = podPhoto !== null;
    const canSubmit = podCaptured && receiverName.trim().length > 0 && condition !== null;

    const handleCapture = async (result: CaptureResult) => {
        setCameraVisible(false);

        // Compress to max 1280px wide, 70% quality before storing
        let finalUri = result.uri;
        try {
            const compressed = await manipulateAsync(
                result.uri,
                [{ resize: { width: 1280 } }],
                { compress: 0.7, format: SaveFormat.JPEG },
            );
            finalUri = compressed.uri;
        } catch (e) {
            console.warn("[compress] failed, using original:", e);
        }

        setPodPhoto({ ...result, uri: finalUri });
    };

    const handleSubmit = async () => {
        if (!canSubmit) return;
        if (!uuid) {
            Alert.alert("Error", "Shipment ID missing. Please go back and try again.");
            return;
        }

        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append("delivery_condition", condition!);
            formData.append("receiver_printed_name", receiverName.trim());

            const podFilename = podPhoto!.uri.split("/").pop() ?? "pod.jpg";
            formData.append("pod_image", {
                uri: podPhoto!.uri,
                name: podFilename,
                type: "image/jpeg",
            } as any);

            await api.upload(`/shipments/${uuid}/journey/complete-destination`, formData);

            Alert.alert(
                "Delivery Complete",
                "Load has been delivered successfully.",
                [{ text: "OK", onPress: () => router.back() }],
            );
        } catch (err: unknown) {
            const msg =
                err instanceof Error
                    ? err.message
                    : "Failed to complete delivery. Please try again.";
            Alert.alert("Submission Failed", msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <SafeAreaView
            edges={["top"]}
            style={[styles.screen, { backgroundColor: theme.background }]}>
            <NavHeader title="Complete Delivery" />

            <KeyboardAwareScrollView
                enableOnAndroid
                extraScrollHeight={24}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}>

                {/* Bill of Lading summary: the number, the route, then the load's details */}
                <Card>
                    <View style={styles.bolHeaderRow}>
                        <IconBadge icon="file-document-outline" tone="brand" />
                        <View style={styles.bolTitle}>
                            <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                                Bill of lading
                            </AppText>
                            <AppText variant="h2" style={{ color: theme.text }}>
                                BOLDT-48213
                            </AppText>
                        </View>
                        <Chip label="Verified" tone="green" icon="check-circle" />
                    </View>

                    <View style={[styles.divider, { backgroundColor: theme.border }]} />

                    {/* Shipper to receiver, drawn as a route: green dot, dotted line, red pin. */}
                    <RouteStops
                        dense
                        titleLines={2}
                        points={[
                            { kind: "pickup", label: "Shipper", title: "Lone Star Distribution" },
                            { kind: "drop", label: "Receiver", title: "Midwest Cold Storage" },
                        ]}
                    />

                    {/* The load's details, two by two in a soft panel. */}
                    <View style={[styles.statPanel, { backgroundColor: theme.cardSecondary }]}>
                        <View style={styles.statRow}>
                            <View style={styles.stat}>
                                <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                                    Commodity
                                </AppText>
                                <AppText variant="label" style={{ ...styles.statValue, color: theme.text }}>
                                    Palletized dry goods
                                </AppText>
                            </View>
                            <View style={styles.stat}>
                                <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                                    Seal number
                                </AppText>
                                <AppText variant="label" style={{ ...styles.statValue, color: theme.text }}>
                                    DT-SEAL-009132
                                </AppText>
                            </View>
                        </View>

                        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />

                        <View style={styles.statRow}>
                            <View style={styles.stat}>
                                <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                                    Pieces
                                </AppText>
                                <AppText variant="label" style={{ ...styles.statValue, color: theme.text }}>
                                    24
                                </AppText>
                            </View>
                            <View style={styles.stat}>
                                <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                                    Weight
                                </AppText>
                                <AppText variant="label" style={{ ...styles.statValue, color: theme.text }}>
                                    18,400 lbs
                                </AppText>
                            </View>
                        </View>
                    </View>
                </Card>

                {/* Delivery Condition */}
                <Card>
                    <View style={styles.sectionHeaderRow}>
                        <AppText variant="h3" style={{ color: theme.text }}>
                            Delivery condition
                        </AppText>
                        <Pressable hitSlop={8}>
                            <MaterialCommunityIcons name="help-circle-outline" size={22} color={theme.secondaryText} />
                        </Pressable>
                    </View>

                    {/* Two choices, neither picked to start with; the chosen one turns blue. */}
                    <View style={styles.conditionRow}>
                        <Pressable
                            onPress={() => setCondition("Clean")}
                            style={({ pressed }) => [
                                styles.conditionBtn,
                                {
                                    backgroundColor:
                                        condition === "Clean" ? theme.primaryButton : theme.card,
                                    borderColor:
                                        condition === "Clean" ? theme.primaryButton : theme.border,
                                    opacity: pressed ? 0.85 : 1,
                                },
                            ]}>
                            <MaterialCommunityIcons
                                name="check-circle-outline"
                                size={20}
                                color={condition === "Clean" ? theme.onPrimary : theme.secondaryText}
                            />
                            <AppText
                                variant="label"
                                style={{ ...styles.conditionBtnText, color: condition === "Clean" ? theme.onPrimary : theme.text }}>
                                Clean
                            </AppText>
                        </Pressable>

                        <Pressable
                            onPress={() => setCondition("Claused")}
                            style={({ pressed }) => [
                                styles.conditionBtn,
                                {
                                    backgroundColor:
                                        condition === "Claused" ? theme.primaryButton : theme.card,
                                    borderColor:
                                        condition === "Claused" ? theme.primaryButton : theme.border,
                                    opacity: pressed ? 0.85 : 1,
                                },
                            ]}>
                            <MaterialCommunityIcons
                                name="alert-circle-outline"
                                size={20}
                                color={condition === "Claused" ? theme.onPrimary : theme.secondaryText}
                            />
                            <AppText
                                variant="label"
                                style={{ ...styles.conditionBtnText, color: condition === "Claused" ? theme.onPrimary : theme.text }}>
                                Claused
                            </AppText>
                        </Pressable>
                    </View>
                </Card>

                {/* Proof of Delivery */}
                <Card>
                    <View style={styles.sectionHeaderRow}>
                        <AppText variant="h3" style={{ color: theme.text }}>
                            Proof of delivery
                        </AppText>
                        <Chip label="Required" tone="brand" />
                    </View>

                    {/* A dashed tile until the photo is taken, then the photo itself. */}
                    <TouchableOpacity
                        onPress={() => setCameraVisible(true)}
                        activeOpacity={0.8}
                        style={
                            podCaptured
                                ? styles.podTaken
                                : [
                                      styles.podTile,
                                      {
                                          borderColor: theme.border,
                                          backgroundColor: theme.cardSecondary,
                                      },
                                  ]
                        }>
                        {podCaptured && podPhoto ? (
                            <>
                                <Image
                                    source={{ uri: podPhoto.uri }}
                                    style={[styles.podThumbnail, { backgroundColor: theme.cardSecondary }]}
                                    resizeMode="cover"
                                />
                                <View style={styles.podMetaRow}>
                                    <View style={styles.podMeta}>
                                        <View style={styles.podCapturedRow}>
                                            <MaterialCommunityIcons name="check-circle" size={18} color={theme.successText} />
                                            <AppText variant="label" style={{ color: theme.successText }}>
                                                POD captured
                                            </AppText>
                                        </View>
                                        {podPhoto.coordinates ? (
                                            <View style={styles.coordsRow}>
                                                <MaterialCommunityIcons name="map-marker-outline" size={14} color={theme.secondaryText} />
                                                <AppText variant="caption" style={{ color: theme.secondaryText }}>
                                                    {podPhoto.coordinates}
                                                </AppText>
                                            </View>
                                        ) : null}
                                    </View>
                                    <AppText variant="label" style={{ color: theme.accentText }}>
                                        Tap to retake
                                    </AppText>
                                </View>
                            </>
                        ) : (
                            <>
                                <IconBadge icon="camera-outline" tone="brand" size="lg" />
                                <AppText variant="title" style={{ ...styles.podTitle, color: theme.accentText }}>
                                    Tap to capture POD
                                </AppText>
                                <AppText variant="caption" style={{ color: theme.secondaryText }}>
                                    Auto GPS + timestamp
                                </AppText>
                            </>
                        )}
                    </TouchableOpacity>
                </Card>

                {/* Receiver Details */}
                <Card>
                    <AppText variant="h3" style={{ color: theme.text, marginBottom: 12 }}>
                        Receiver details
                    </AppText>
                    <AppInput
                        label="Receiver's printed name"
                        value={receiverName}
                        onChangeText={setReceiverName}
                        placeholder="Legal full name"
                        autoCapitalize="words"
                    />
                </Card>
            </KeyboardAwareScrollView>

            {/* The main action, kept at the bottom of the screen. */}
            <StickyFooter>
                <AppButton
                    title="Complete delivery"
                    icon="check-circle-outline"
                    onPress={handleSubmit}
                    loading={submitting}
                    disabled={!canSubmit || submitting}
                />
            </StickyFooter>

            {/* Live Camera Modal for POD */}
            <Modal
                visible={cameraVisible}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setCameraVisible(false)}>
                <View style={styles.cameraModal}>
                    <LiveCamera
                        accessLevel="full"
                        onCapture={handleCapture}
                        onClose={() => setCameraVisible(false)}
                        showFlip
                        showCapture
                        // Drawn by the camera under its close button: it used to sit on top of it.
                        title="Proof of delivery"
                        style={styles.camera}
                    />
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32, gap: 12 },
    bolHeaderRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    bolTitle: { flex: 1, minWidth: 0 },
    divider: {
        height: StyleSheet.hairlineWidth,
        marginVertical: 14,
    },
    // Commodity, seal, pieces, weight: a soft panel inside the card.
    statPanel: {
        marginTop: 16,
        borderRadius: Radius.md,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    statRow: { flexDirection: "row", gap: 12 },
    stat: { flex: 1, minWidth: 0 },
    statValue: { marginTop: 2 },
    statDivider: {
        height: StyleSheet.hairlineWidth,
        marginVertical: 10,
    },
    sectionHeaderRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
    },
    conditionRow: { flexDirection: "row", gap: 12 },
    // White tiles with an edge, the chosen one blue.
    conditionBtn: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        height: 52,
        borderRadius: Radius.sm,
        borderWidth: 1.5,
    },
    conditionBtnText: { fontFamily: Fonts.bold },
    // The photo slot before the photo: a dashed tile.
    podTile: {
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderStyle: "dashed",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 28,
        paddingHorizontal: 16,
    },
    podTitle: { fontFamily: Fonts.bold, marginTop: 6 },
    // After: the photo, then what was stamped on it.
    podTaken: { gap: 10 },
    podThumbnail: { width: "100%", height: 180, borderRadius: Radius.md },
    podMetaRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    podMeta: { flex: 1, minWidth: 0, gap: 2 },
    podCapturedRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    coordsRow: { flexDirection: "row", alignItems: "center", gap: 4 },
    cameraModal: { flex: 1, backgroundColor: Palette.black },
    camera: { flex: 1 },
});
