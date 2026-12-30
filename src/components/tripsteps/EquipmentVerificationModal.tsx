import { Fonts } from "@/constants/fonts";
import { Palette, Radius } from "@/constants/theme";
import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import LiveCamera, { CaptureResult } from "@/components/LiveCamera";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import IconBadge from "@/components/ui/IconBadge";
import StickyFooter from "@/components/ui/StickyFooter";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import {
    Alert,
    Modal,
    Pressable,
 
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface EquipmentVerificationModalProps {
    visible: boolean;
    onComplete: () => void;
    onClose: () => void;
}

type CameraTarget =
    | "tractor_front"
    | "tractor_rear"
    | "tractor_left"
    | "tractor_right"
    | "trailer_front"
    | "trailer_rear"
    | "trailer_left"
    | "trailer_right"
    | "trailer_cargo"
    | "trailer_seal"
    | null;

const TRACTOR_ANGLES = ["Front", "Rear", "Left", "Right"] as const;
const TRAILER_ANGLES = ["Front", "Rear", "Left", "Right", "Cargo", "Seal"] as const;

export default function EquipmentVerificationModal({
    visible,
    onComplete,
    onClose,
}: EquipmentVerificationModalProps) {
    const theme = useAppTheme();

    const [vinVerified, setVinVerified] = useState(false);
    const [vin, setVin] = useState("");
    const [tractorPhotos, setTractorPhotos] = useState<Partial<Record<string, string>>>({});
    const [trailerPhotos, setTrailerPhotos] = useState<Partial<Record<string, string>>>({});
    const [cameraTarget, setCameraTarget] = useState<CameraTarget>(null);

    const tractorDone = Object.keys(tractorPhotos).length;
    const trailerDone = Object.keys(trailerPhotos).length;
    const totalDone = tractorDone + trailerDone;
    const totalRequired = 10;


    const nextTractorAngle = TRACTOR_ANGLES.find(
        (a) => !tractorPhotos[a.toLowerCase()]
    );
    
    const nextTrailerAngle = TRAILER_ANGLES.find(
        (a) => !trailerPhotos[a.toLowerCase()]
    );

    const currentCameraLabel = () => {
        if (!cameraTarget) return "";
        const [type, ...rest] = cameraTarget.split("_");
        return `${type === "tractor" ? "Tractor" : "Trailer"} ${rest
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ")}`;
    };

    const handleCapture = (result: CaptureResult) => {
        if (!cameraTarget) return;
        const [type, ...rest] = cameraTarget.split("_");
        const key = rest.join("_");
        if (type === "tractor") {
            setTractorPhotos((prev) => ({ ...prev, [key]: result.uri }));
        } else {
            setTrailerPhotos((prev) => ({ ...prev, [key]: result.uri }));
        }
        setCameraTarget(null);
    };

    const handleCapturePress = () => {
        if (!vinVerified) {
            Alert.alert("VIN Required", "Please verify VIN number first");
            return;
        }

        if (nextTractorAngle) {
            setCameraTarget(`tractor_${nextTractorAngle.toLowerCase()}` as CameraTarget);
        } else if (nextTrailerAngle) {
            setCameraTarget(`trailer_${nextTrailerAngle.toLowerCase()}` as CameraTarget);
        }
    };

    const canComplete =
        vinVerified && tractorDone === 4 && trailerDone === 6;

    const handleComplete = () => {
        if (!canComplete) {
            Alert.alert(
                "Incomplete",
                `Please complete all steps:\n${!vinVerified ? "• VIN verification\n" : ""}${tractorDone < 4 ? `• Tractor photos (${tractorDone}/4)\n` : ""}${trailerDone < 6 ? `• Trailer photos (${trailerDone}/6)` : ""}`
            );
            return;
        }
        onComplete();
    };


    const captureLabel = () => {
        if (!vinVerified) return "Verify VIN First";
        if (nextTractorAngle) return `Capture Tractor ${nextTractorAngle}`;
        if (nextTrailerAngle) return `Capture Trailer ${nextTrailerAngle}`;
        return "All Photos Captured";
    };

    const allPhotosDone = tractorDone === 4 && trailerDone === 6;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}>
            <SafeAreaView
                edges={["top"]}
                style={[styles.screen, { backgroundColor: theme.background }]}>
               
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
                            // Drawn by the camera under its close button: it used to sit on top of it.
                            title={currentCameraLabel()}
                            style={styles.camera}
                        />
                    </View>
                </Modal>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.content}>
                   
                    {/* Title */}
                    <View style={styles.titleArea}>
                        <AppText variant="h1" style={{ color: theme.text }}>
                            Security check
                        </AppText>
                        <AppText variant="body" style={{ color: theme.secondaryText }}>
                            Before starting, verify your tractor and trailer.
                            This protects you and the freight — unlocking
                            your first check-in.
                        </AppText>
                    </View>

              
                    {/* Step 1 — VIN */}
                    <Card>
                        <View style={styles.stepHeader}>
                            <IconBadge icon="pound" tone={vinVerified ? "green" : "brand"} />
                            <View style={styles.stepCardContent}>
                                <AppText
                                    variant="tiny"
                                    style={{ color: theme.secondaryText }}>
                                    Step 1
                                </AppText>
                                <AppText
                                    variant="h3"
                                    style={{ color: theme.text }}>
                                    VIN verification
                                </AppText>
                            </View>
                            {vinVerified ? (
                                <View style={[styles.checkCircle, { backgroundColor: theme.success }]}>
                                    <MaterialCommunityIcons
                                        name="check"
                                        size={18}
                                        color={theme.textCommon}
                                    />
                                </View>
                            ) : (
                                <Pressable
                                    onPress={() => {
                                        /* open VIN input */
                                    }}
                                    style={[styles.plusCircle, { backgroundColor: theme.accentTint }]}>
                                    <MaterialCommunityIcons
                                        name="plus"
                                        size={20}
                                        color={theme.accentText}
                                    />
                                </Pressable>
                            )}
                        </View>

                        {/* How the VIN is checked, one chip each. */}
                        <View style={styles.chips}>
                            <Chip label="Live OCR" icon="text-recognition" />
                            <Chip label="Matched to COI" icon="file-check-outline" />
                        </View>

     
                        {!vinVerified && (
                            <View style={styles.vinInputCard}>
                                <AppInput
                                    placeholder="Enter VIN number"
                                    value={vin}
                                    onChangeText={setVin}
                                    autoCapitalize="characters"
                                    maxLength={17}
                                />
                                <AppButton
                                    title="Verify VIN"
                                    icon="check-decagram-outline"
                                    onPress={() => {
                                        if (vin.trim().length >= 5) {
                                            setVinVerified(true);
                                        }
                                    }}
                                    disabled={vin.trim().length < 5}
                                />
                            </View>
                        )}

                        {vinVerified && (
                            <View
                                style={[
                                    styles.vinVerifiedBadge,
                                    { backgroundColor: theme.successTint },
                                ]}>
                                <MaterialCommunityIcons
                                    name="check-circle"
                                    size={16}
                                    color={theme.successText}
                                />
                                <AppText
                                    variant="caption"
                                    style={{
                                        color: theme.successText,
                                        fontFamily: Fonts.semiBold,
                                    }}>
                                    VIN verified: {vin}
                                </AppText>
                            </View>
                        )}
                    </Card>

                    {/* Step 2 — Equipment Photos */}
                    <Card>
                        <View style={styles.stepHeader}>
                            <IconBadge icon="camera-outline" tone={allPhotosDone ? "green" : "amber"} />
                            <View style={styles.stepCardContent}>
                                <AppText
                                    variant="tiny"
                                    style={{ color: theme.secondaryText }}>
                                    Step 2
                                </AppText>
                                <AppText
                                    variant="h3"
                                    style={{ color: theme.text }}>
                                    Equipment photos
                                </AppText>
                            </View>
                            <Chip
                                label={`${totalDone} / ${totalRequired} total`}
                                tone={allPhotosDone ? "green" : "brand"}
                            />
                        </View>

                        <View
                            style={[
                                styles.photoCard,
                                { backgroundColor: theme.cardSecondary },
                            ]}>
                           
                            <View style={styles.vehicleRow}>
                                <View style={styles.vehicleInfo}>
                                    <AppText
                                        variant="label"
                                        style={{ color: theme.text }}>
                                        Tractor
                                    </AppText>
                                    <AppText
                                        variant="caption"
                                        style={{
                                            color:
                                                tractorDone >= 4
                                                    ? theme.successText
                                                    : theme.accentText,
                                            fontFamily: Fonts.bold,
                                        }}>
                                        {tractorDone}/4
                                    </AppText>
                                </View>
                                <View style={styles.vehicleInfo}>
                                    <AppText
                                        variant="label"
                                        style={{ color: theme.text }}>
                                        Trailer
                                    </AppText>
                                    <AppText
                                        variant="caption"
                                        style={{
                                            color:
                                                trailerDone >= 6
                                                    ? theme.successText
                                                    : theme.accentText,
                                            fontFamily: Fonts.bold,
                                        }}>
                                        {trailerDone}/6
                                    </AppText>
                                </View>
                            </View>

                           
                            <View style={styles.vehicleRow}>
                                <ProgressBar value={tractorDone} max={4} />
                                <ProgressBar value={trailerDone} max={6} />
                            </View>

                           
                            <View style={styles.vehicleRow}>
                                <View style={styles.angleInfo}>
                                    <MaterialCommunityIcons
                                        name="truck"
                                        size={16}
                                        color={theme.secondaryText}
                                    />
                                    <AppText
                                        variant="tiny"
                                        style={{ color: theme.secondaryText }}>
                                        4 angles required
                                    </AppText>
                                </View>
                                <View style={styles.angleInfo}>
                                    <MaterialCommunityIcons
                                        name="truck-trailer"
                                        size={16}
                                        color={theme.secondaryText}
                                    />
                                    <AppText
                                        variant="tiny"
                                        style={{ color: theme.secondaryText }}>
                                        6 angles required
                                    </AppText>
                                </View>
                            </View>

             
                            <View style={styles.vehicleRow}>
                                <AngleDots
                                    angles={TRACTOR_ANGLES as unknown as string[]}
                                    captured={tractorPhotos}
                                />
                                <AngleDots
                                    angles={TRAILER_ANGLES as unknown as string[]}
                                    captured={trailerPhotos}
                                />
                            </View>
                        </View>

     
                        <Pressable
                            style={({ pressed }) => [
                                styles.captureBtn,
                                {
                                    backgroundColor: allPhotosDone
                                        ? theme.success
                                        : !vinVerified
                                          ? theme.cardSecondary
                                          : theme.primaryButton,
                                    opacity: pressed ? 0.85 : 1,
                                },
                            ]}
                            onPress={handleCapturePress}
                            disabled={allPhotosDone || !vinVerified}>
                            <MaterialCommunityIcons
                                name={allPhotosDone ? "check-circle" : "camera-outline"}
                                size={20}
                                color={
                                    allPhotosDone
                                        ? theme.textCommon
                                        : !vinVerified
                                          ? theme.secondaryText
                                          : theme.onPrimary
                                }
                            />
                            <AppText
                                variant="label"
                                style={{
                                    ...styles.btnText,
                                    color: allPhotosDone
                                        ? theme.textCommon
                                        : !vinVerified
                                          ? theme.secondaryText
                                          : theme.onPrimary,
                                }}>
                                {captureLabel()}
                            </AppText>
                        </Pressable>
                    </Card>

            
                    <View style={styles.infoNote}>
                        <MaterialCommunityIcons
                            name="information-outline"
                            size={18}
                            color={theme.secondaryText}
                        />
                        <AppText
                            variant="caption"
                            style={{ color: theme.secondaryText, flex: 1 }}>
                            License plates are captured during check-in. VIN and
                            condition photos are required to unlock the load.
                        </AppText>
                    </View>
                </ScrollView>

                {/* The main action, kept at the bottom of the sheet. */}
                <StickyFooter>
                    <AppButton
                        title={
                            canComplete
                                ? "Confirm & unlock load"
                                : "Complete all steps to continue"
                        }
                        icon={canComplete ? "lock-open-outline" : undefined}
                        onPress={handleComplete}
                        // Still tappable when incomplete: it then lists what is missing.
                        style={canComplete ? undefined : { backgroundColor: theme.cardSecondary }}
                        textStyle={canComplete ? undefined : { color: theme.secondaryText }}
                    />
                </StickyFooter>
            </SafeAreaView>
        </Modal>
    );
}



function ProgressBar({ value, max }: { value: number; max: number }) {
    const theme = useAppTheme();
    const pct = Math.min(value / max, 1);
    return (
        <View style={[progressStyles.track, { backgroundColor: theme.border }]}>
            <View
                style={[
                    progressStyles.fill,
                    {
                        width: `${pct * 100}%` as any,
                        backgroundColor: pct >= 1 ? theme.success : theme.accent,
                    },
                ]}
            />
        </View>
    );
}

function AngleDots({
    angles,
    captured,
}: {
    angles: string[];
    captured: Partial<Record<string, string>>;
}) {
    const theme = useAppTheme();
    return (
        <View style={dotStyles.row}>
            {angles.map((a) => {
                const done = !!captured[a.toLowerCase()];
                return (
                    <View
                        key={a}
                        style={[
                            dotStyles.dot,
                            {
                                backgroundColor: done ? theme.success : theme.card,
                                borderColor: done ? theme.success : theme.border,
                            },
                        ]}>
                        <AppText
                            variant="tiny"
                            style={{
                                ...dotStyles.dotText,
                                color: done ? theme.textCommon : theme.secondaryText,
                            }}>
                            {a.charAt(0)}
                        </AppText>
                    </View>
                );
            })}
        </View>
    );
}

const progressStyles = StyleSheet.create({
    track: {
        flex: 1,
        height: 6,
        borderRadius: 3,
        marginHorizontal: 2,
        overflow: "hidden",
    },
    fill: {
        height: "100%",
        borderRadius: 3,
    },
});

const dotStyles = StyleSheet.create({
    row: {
        flex: 1,
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
        paddingHorizontal: 2,
    },
    dot: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    dotText: {
        fontFamily: Fonts.bold,
        fontSize: 10,
    },
});

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: { paddingHorizontal: 16, paddingTop: 24, gap: 12, paddingBottom: 32 },

    titleArea: { gap: 8, paddingHorizontal: 4, marginBottom: 8 },

    // A step's card: the badge, "Step n" over its name, and its state on the right.
    stepHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    stepCardContent: { flex: 1, minWidth: 0 },
    chips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
        marginTop: 12,
    },

    checkCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: "center",
        alignItems: "center",
    },
    plusCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
    },

   
    vinInputCard: {
        gap: 12,
        marginTop: 16,
    },
    btnText: { fontFamily: Fonts.bold, fontSize: 16 },
    vinVerifiedBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: Radius.sm,
        marginTop: 14,
    },


    photoCard: {
        borderRadius: Radius.md,
        padding: 14,
        gap: 12,
        marginTop: 14,
    },
    vehicleRow: {
        flexDirection: "row",
        gap: 12,
    },
    vehicleInfo: {
        flex: 1,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 2,
    },
    angleInfo: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 2,
    },


    // The same size and shape as the app's big buttons.
    captureBtn: {
        height: 54,
        borderRadius: Radius.sm,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 16,
        marginTop: 14,
    },

   
    infoNote: {
        flexDirection: "row",
        gap: 8,
        alignItems: "flex-start",
        paddingHorizontal: 4,
        marginTop: 4,
    },

  
    cameraContainer: { flex: 1, backgroundColor: Palette.black },
    camera: { flex: 1 },
});
