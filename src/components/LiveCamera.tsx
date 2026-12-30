import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import Chip from "@/components/ui/Chip";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Palette, Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getPositionWithin } from "@/utils/currentPosition";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
// import Constants from "expo-constants";
import * as Location from "expo-location";
import * as Network from "expo-network";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    AppState,
    Linking,
    Platform,
    Pressable,
    StyleSheet,
    View,
    ViewStyle,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export type CameraAccessLevel = "limited" | "full";

export interface CaptureResult {
    uri: string;
    ip: string;
    location: string;
    coordinates: string;
    timestamp: string;
}

export interface LiveCameraProps {
    accessLevel?: CameraAccessLevel;

    onCapture?: (data: CaptureResult) => void;

    onClose?: () => void;

    style?: ViewStyle;

    showFlip?: boolean;

    showCapture?: boolean;

    /** What is being photographed, shown in a pill under the close button, e.g. "Proof of delivery". */
    title?: string;
}

// function getDeviceIP(): string {
//     const hostUri =
//         (Constants.expoConfig as { hostUri?: string } | null)?.hostUri ??
//         (Constants as unknown as { debuggerHost?: string })?.debuggerHost ??
//         null;

//     if (hostUri) {
//         const ip = hostUri.split(":")[0];
//         if (ip && ip !== "localhost" && ip !== "127.0.0.1") return ip;
//     }
//     return "unavailable";
// }

export { LiveCamera };
export default LiveCamera;

function LiveCamera({
    accessLevel = "full",
    onCapture,
    onClose,
    style,
    showFlip = true,
    showCapture = true,
    title,
}: LiveCameraProps) {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();

    const [cameraPermission, requestCameraPermission, getCameraPermission] =
        useCameraPermissions();

    /*
    | Go straight to the system prompt the first time, showing nothing of our
    | own beforehand.
    |
    | App Review rejected the previous flow under guideline 5.1.1(iv): a custom
    | screen stood in front of the OS dialog with a "Grant Camera Access"
    | button and a "Not now" that dismissed it, letting the driver defer the
    | request indefinitely. Apple requires that a user who sees an explanation
    | always goes on to the real prompt.
    |
    | Opening the camera is itself the driver asking to take a photo, so the
    | prompt needs no preamble. The explanatory screen below now renders only
    | after a denial, which is the case Apple's guidance explicitly allows.
    */
    const hasRequestedCamera = useRef(false);

    useEffect(() => {
        if (!cameraPermission || hasRequestedCamera.current) return;
        if (cameraPermission.status !== "undetermined") return;

        hasRequestedCamera.current = true;
        requestCameraPermission();
    }, [cameraPermission, requestCameraPermission]);

    const [facing, setFacing] = useState<CameraType>("back");
    const [capturing, setCapturing] = useState(false);
    /*
    | The shutter waits for the camera to report itself open. A tap while it is
    | still starting up goes to a camera that is not there and never answers.
    */
    const [cameraReady, setCameraReady] = useState(false);
    /*
    | A camera that never opens (no back camera, an unsupported device, a
    | driver tapping before it bound) used to leave a black preview and a
    | greyed shutter with no explanation. After a wait, or on a start error,
    | the screen says so and offers to start the camera again.
    */
    const [startFailed, setStartFailed] = useState(false);
    const [cameraAttempt, setCameraAttempt] = useState(0);
    const cameraRef = useRef<CameraView>(null);

    // A shot finishing after this camera closed must not land anywhere.
    const alive = useRef(true);
    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
        };
    }, []);

    // Only counts once the camera is allowed: before that the permission card is showing, not a camera.
    const cameraAllowed = !!cameraPermission?.granted;
    useEffect(() => {
        if (!cameraAllowed || cameraReady || startFailed) return;
        const timer = setTimeout(() => setStartFailed(true), 10_000);
        return () => clearTimeout(timer);
    }, [cameraAllowed, cameraReady, startFailed, cameraAttempt]);

    const retryCamera = () => {
        setStartFailed(false);
        setCameraReady(false);
        setCameraAttempt((n) => n + 1);
    };

    const [locationText, setLocationText] = useState<string>("—");
    const [coordsText, setCoordsText] = useState<string>("");

    // const [deviceIP] = useState<string>(getDeviceIP);
    const [deviceIP, setDeviceIP] = useState("Loading...");

    // Promise chains rather than await: state is only ever set once the lookups answer.
    const fetchDeviceIP = useCallback(
        () =>
            Network.getIpAddressAsync()
                .then((ip) => setDeviceIP(ip || "Unavailable"))
                .catch(() => setDeviceIP("Unavailable")),
        [],
    );

    /*
    | The location stamp only reads the permission, it never asks. The trip
    | screen is the one place that asks for location; a second prompt from
    | the camera used to queue up behind the trip screen's own.
    */
    const fetchLocation = useCallback(() => {
        if (accessLevel !== "full") return Promise.resolve();

        return Location.getForegroundPermissionsAsync()
            .catch(() => null)
            .then(async (permission) => {
                if (!permission?.granted) {
                    setLocationText("location off");
                    return;
                }

                const pos = await getPositionWithin(Location.Accuracy.Balanced);
                if (!pos) {
                    setLocationText("unavailable");
                    return;
                }
                const { latitude, longitude } = pos.coords;
                setCoordsText(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);

                const [place] = await Location.reverseGeocodeAsync({
                    latitude,
                    longitude,
                });
                if (place) {
                    const city = place.city ?? place.district ?? place.region ?? "";
                    const region = place.region ?? "";
                    setLocationText(
                        [city, region].filter(Boolean).join(", ") || "unknown",
                    );
                }
            })
            .catch(() => setLocationText("unavailable"));
    }, [accessLevel]);

    // useEffect(() => {
    //     fetchLocation();
    // }, [fetchLocation]);
    useEffect(() => {
        fetchLocation();
        fetchDeviceIP();
    }, [fetchLocation, fetchDeviceIP]);

    /*
    | expo's permission hook reads the status once. A driver who enables the
    | camera (or location) in Settings and comes back would otherwise still
    | see the "blocked" card until this screen was opened again.
    */
    const needsLocation = !coordsText;

    useEffect(() => {
        const subscription = AppState.addEventListener("change", (next) => {
            if (next !== "active") return;
            getCameraPermission().catch(() => {});
            if (needsLocation) fetchLocation();
        });
        return () => subscription.remove();
    }, [getCameraPermission, fetchLocation, needsLocation]);

    const handleCapture = async () => {
        if (!cameraRef.current || capturing || !cameraReady) return;
        try {
            setCapturing(true);
            /*
            | A capture the camera never answers (it can happen while it is
            | still binding) would otherwise leave the shutter greyed out until
            | the camera was closed and reopened.
            */
            const photo = await Promise.race([
                cameraRef.current.takePictureAsync({
                    quality: 0.4,
                    skipProcessing: Platform.OS === "android",
                }),
                new Promise<never>((_, reject) =>
                    setTimeout(() => reject(new Error("The camera did not respond")), 15_000),
                ),
            ]);
            if (photo?.uri) {
                if (!alive.current) return;
                onCapture?.({
                    uri: photo.uri,
                    ip: deviceIP,
                    location: locationText,
                    coordinates: coordsText,
                    timestamp: new Date().toISOString(),
                });
            }
        } catch (err) {
            console.warn("[LiveCamera] capture error:", err);
        } finally {
            setCapturing(false);
        }
    };

    if (!cameraPermission || cameraPermission.status === "undetermined") {
        return (
            <View style={[styles.centered, style]}>
                <ActivityIndicator color={OVERLAY_TEXT} />
            </View>
        );
    }

    if (!cameraPermission.granted) {
     
        const hardDenied = !cameraPermission.canAskAgain;

        return (
            <View style={[styles.permissionOverlay, style]}>
                
                <View style={styles.permissionBg} />


                <View style={styles.permissionIconWrap}>
                    <MaterialCommunityIcons
                        name="camera-outline"
                        size={72}
                        color="rgba(255,255,255,0.18)"
                    />
                </View>

                {/* A bottom sheet over the black camera area. */}
                <View
                    style={[
                        styles.permissionCard,
                        {
                            backgroundColor: theme.card,
                            paddingBottom: Math.max(insets.bottom, 16) + 16,
                        },
                    ]}>
     
                    <View
                        style={[
                            styles.permissionHandle,
                            { backgroundColor: theme.border },
                        ]}
                    />

                    <IconBadge
                        icon={hardDenied ? "camera-off-outline" : "camera-outline"}
                        tone={hardDenied ? "red" : "brand"}
                        size="lg"
                    />

                    <Chip
                        label={hardDenied ? "Access blocked" : "Permission needed"}
                        tone={hardDenied ? "red" : "brand"}
                        icon={hardDenied ? "cancel" : "lock-outline"}
                        style={styles.permissionChip}
                    />

                    <AppText
                        variant="h2"
                        style={[
                            styles.permissionTitle,
                            { color: theme.text },
                        ]}>
                        {hardDenied
                            ? "Camera access blocked"
                            : "Camera access needed"}
                    </AppText>

                    <AppText
                        variant="body"
                        style={[
                            styles.permissionDesc,
                            { color: theme.secondaryText },
                        ]}>
                        {hardDenied
                            ? "Camera access was permanently denied. Enable it from your device Settings to continue."
                            : "Verification photos cannot be captured without camera access. Tap Continue to allow it."}
                    </AppText>

                    <AppButton
                        title={hardDenied ? "Open Settings" : "Continue"}
                        icon={hardDenied ? "cog-outline" : "camera-outline"}
                        onPress={
                            hardDenied
                                ? () => Linking.openSettings()
                                : requestCameraPermission
                        }
                        style={styles.permissionBtn}
                    />

                    {onClose && (
                        <AppButton
                            title="Go back"
                            variant="secondary"
                            onPress={onClose}
                            style={styles.permissionDismiss}
                        />
                    )}
                </View>
            </View>
        );
    }

    return (
        <SafeAreaView style={[styles.container, style]}>
            <CameraView
                key={cameraAttempt}
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                facing={facing}
                onCameraReady={() => {
                    setCameraReady(true);
                    setStartFailed(false);
                }}
                onMountError={(event) => {
                    console.warn("[LiveCamera] camera could not start:", event?.message);
                    setStartFailed(true);
                }}
            />

            {/*
            | The top of the viewfinder: the photo's stamp (IP, position) on the
            | left and the round close button on the right, then the title on
            | its own line below them, so the title can never sit on the close
            | button. Only the close button takes touches.
            */}
            <View
                style={[styles.topOverlay, { top: insets.top + 16 }]}
                pointerEvents="box-none">
                <View style={styles.topRow} pointerEvents="box-none">
                    <View style={styles.infoBar} pointerEvents="none">
                        <View style={styles.infoRow}>
                            <MaterialCommunityIcons
                                name="ip-network-outline"
                                size={14}
                                color={OVERLAY_MUTED}
                                style={styles.infoIcon}
                            />
                            <AppText variant="tiny" style={styles.infoValue}>
                                {deviceIP}
                            </AppText>
                        </View>

                        {accessLevel === "full" && (
                            <View style={styles.infoRow}>
                                <MaterialCommunityIcons
                                    name="crosshairs-gps"
                                    size={14}
                                    color={OVERLAY_MUTED}
                                    style={styles.infoIcon}
                                />
                                <View style={styles.locationTexts}>
                                    {/* <AppText variant="tiny" style={styles.infoValue}>
                                        {locationText}
                                    </AppText> */}
                                    {coordsText ? (
                                        <AppText
                                            variant="tiny"
                                            style={styles.coordsText}>
                                            {coordsText}
                                        </AppText>
                                    ) : null}
                                </View>
                            </View>
                        )}
                    </View>

                    {onClose && (
                        <Pressable
                            onPress={onClose}
                            hitSlop={12}
                            style={({ pressed }) => [styles.closeBtn, pressed && styles.controlPressed]}
                            accessibilityLabel="Close camera">
                            <MaterialCommunityIcons name="close" size={24} color={CONTROL_ICON} />
                        </Pressable>
                    )}
                </View>

                {title ? (
                    <View style={styles.titlePill} pointerEvents="none">
                        <AppText variant="label" numberOfLines={1} style={styles.titleText}>
                            {title}
                        </AppText>
                    </View>
                ) : null}
            </View>

            {startFailed && !cameraReady && (
                <View style={styles.startFailed}>
                    <MaterialCommunityIcons
                        name="camera-off-outline"
                        size={32}
                        color={OVERLAY_TEXT}
                    />
                    <AppText variant="label1" style={styles.startFailedTitle}>
                        Camera couldn&apos;t start
                    </AppText>
                    <AppText variant="caption" style={styles.startFailedBody}>
                        Try again{showFlip ? ", or flip to the other camera" : ""}.
                    </AppText>
                    <Pressable
                        onPress={retryCamera}
                        hitSlop={8}
                        style={({ pressed }) => [styles.startFailedButton, pressed && styles.controlPressed]}>
                        <MaterialCommunityIcons name="refresh" size={18} color={CONTROL_ICON} />
                        <AppText variant="label1" style={styles.startFailedButtonText}>
                            Try again
                        </AppText>
                    </Pressable>
                </View>
            )}

            <View style={[styles.controls, { bottom: Math.max(insets.bottom, 16) + 20 }]}>
                {showFlip && (
                    <Pressable
                        onPress={() =>
                            setFacing((f) => (f === "back" ? "front" : "back"))
                        }
                        hitSlop={10}
                        style={({ pressed }) => [styles.iconBtn, pressed && styles.controlPressed]}
                        accessibilityLabel="Flip camera">
                        <MaterialCommunityIcons
                            name="camera-flip-outline"
                            size={26}
                            color={CONTROL_ICON}
                        />
                    </Pressable>
                )}

                {showCapture && (
                    <Pressable
                        onPress={handleCapture}
                        disabled={capturing || !cameraReady}
                        style={[
                            styles.shutterOuter,
                            (capturing || !cameraReady) && styles.shutterDisabled,
                        ]}
                        accessibilityLabel="Take photo">
                        <View style={styles.shutterInner} />
                    </Pressable>
                )}

                {/* An empty space the flip button's size, so the shutter stays centred. */}
                {showFlip && <View style={styles.iconSpacer} />}
            </View>
        </SafeAreaView>
    );
}

/*
| Drawn over the live camera, so the same in light and dark mode: white
| round controls with dark icons, white text on dark see-through pills.
*/
const OVERLAY_BG = "rgba(0,0,0,0.55)";
const OVERLAY_TEXT = Palette.white;
const OVERLAY_MUTED = "rgba(255,255,255,0.7)";
const CONTROL_BG = Palette.white;
const CONTROL_ICON = Palette.navy;

const styles = StyleSheet.create({
    startFailed: {
        position: "absolute",
        left: 24,
        right: 24,
        top: "35%",
        alignItems: "center",
        gap: 8,
        padding: 20,
        borderRadius: Radius.xl,
        backgroundColor: "rgba(0,0,0,0.75)",
    },
    startFailedTitle: { color: OVERLAY_TEXT, fontFamily: Fonts.bold, fontSize: 17 },
    startFailedBody: { color: "rgba(255,255,255,0.75)", textAlign: "center" },
    startFailedButton: {
        marginTop: 8,
        height: 44,
        paddingHorizontal: 20,
        borderRadius: Radius.pill,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: CONTROL_BG,
    },
    startFailedButtonText: { color: CONTROL_ICON, fontFamily: Fonts.bold },
    container: {
        flex: 1,
        overflow: "hidden",
        backgroundColor: Palette.black,
    },
    // Before the camera has been allowed or refused: black, like the camera itself.
    centered: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 16,
        padding: 24,
        backgroundColor: Palette.black,
    },

    permissionOverlay: {
        flex: 1,
        backgroundColor: Palette.black,
        justifyContent: "flex-end",
    },
    permissionBg: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "#0a0a0a",
    },
    permissionIconWrap: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 220,
        justifyContent: "center",
        alignItems: "center",
    },
    permissionCard: {
        borderTopLeftRadius: Radius.sheet,
        borderTopRightRadius: Radius.sheet,
        paddingHorizontal: 20,
        paddingTop: 10,
        alignItems: "center",
    },
    permissionHandle: {
        width: 40,
        height: 5,
        borderRadius: 3,
        marginBottom: 18,
    },
    permissionChip: {
        alignSelf: "center",
        marginTop: 14,
    },
    permissionTitle: {
        textAlign: "center",
        marginTop: 10,
    },
    permissionDesc: {
        textAlign: "center",
        paddingHorizontal: 8,
        marginTop: 6,
    },
    permissionBtn: {
        alignSelf: "stretch",
        marginTop: 22,
    },
    permissionDismiss: {
        alignSelf: "stretch",
        marginTop: 10,
    },

    // The stamp and close button, then the title under them.
    topOverlay: {
        position: "absolute",
        left: 16,
        right: 16,
        gap: 12,
        zIndex: 10,
        elevation: 10,
    },
    topRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
    },
    // ── Close: a white round button ──
    closeBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: CONTROL_BG,
        justifyContent: "center",
        alignItems: "center",
    },
    controlPressed: {
        opacity: 0.8,
        transform: [{ scale: 0.96 }],
    },

    infoBar: {
        flexShrink: 1,
        backgroundColor: OVERLAY_BG,
        borderRadius: Radius.sm,
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 4,
        maxWidth: "75%",
    },
    infoRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 6,
    },
    infoIcon: {
        marginTop: 1,
    },
    infoValue: {
        color: OVERLAY_TEXT,
        fontFamily: Fonts.semiBold,
        flexShrink: 1,
    },
    locationTexts: {
        flex: 1,
        gap: 1,
    },
    coordsText: {
        color: "rgba(255,255,255,0.75)",
    },

    // What is being photographed, white on a dark see-through pill.
    titlePill: {
        alignSelf: "center",
        maxWidth: "100%",
        backgroundColor: OVERLAY_BG,
        borderRadius: Radius.pill,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    titleText: {
        color: OVERLAY_TEXT,
        fontFamily: Fonts.semiBold,
        textAlign: "center",
    },

    controls: {
        position: "absolute",
        left: 0,
        right: 0,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 32,
    },
    iconBtn: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: CONTROL_BG,
        justifyContent: "center",
        alignItems: "center",
    },
    iconSpacer: {
        width: 52,
        height: 52,
    },
    shutterOuter: {
        width: 78,
        height: 78,
        borderRadius: 39,
        borderWidth: 4,
        borderColor: OVERLAY_TEXT,
        justifyContent: "center",
        alignItems: "center",
    },
    shutterInner: {
        width: 62,
        height: 62,
        borderRadius: 31,
        backgroundColor: OVERLAY_TEXT,
    },
    shutterDisabled: {
        opacity: 0.4,
    },
});
