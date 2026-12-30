import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import LiveCamera, { CaptureResult } from "@/components/LiveCamera";
import StepProgressBar from "@/components/signup/StepProgressBar";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import IconBadge from "@/components/ui/IconBadge";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Image,
    Modal,
    Pressable,
    StyleSheet,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface CDLImages {
    front?: CaptureResult;
    back?: CaptureResult;
}

interface Step5CDLProps {
    onNext: (images: CDLImages) => void;
}

type CameraTarget = "front" | "back" | null;

export default function Step5CDL({ onNext }: Step5CDLProps) {
    const theme = useAppTheme();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [images, setImages] = useState<CDLImages>({});
    const [cameraTarget, setCameraTarget] = useState<CameraTarget>(null);

    const handleCapture = (result: CaptureResult) => {
        if (!cameraTarget) return;
        setImages((prev) => ({ ...prev, [cameraTarget]: result }));
        setCameraTarget(null);
    };

    const handleDelete = (target: "front" | "back") => {
        setImages((prev) => {
            const updated = { ...prev };
            delete updated[target];
            return updated;
        });
    };

    const bothCaptured = !!images.front && !!images.back;

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <StepProgressBar currentStep={5} totalSteps={6} />

            <KeyboardAwareScrollView
                enableOnAndroid
                extraScrollHeight={20}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentContainerStyle={[
                    styles.scroll,
                    {
                        backgroundColor: theme.background,
                        paddingBottom: Math.max(insets.bottom + 24, 40),
                    },
                ]}>
                <AppText variant="h1" style={styles.title}>
                    Upload your CDL
                </AppText>
                <AppText
                    variant="body"
                    color="secondaryText"
                    style={styles.subtitle}>
                    Live-capture the front and back of your commercial
                    driver&apos;s license.
                </AppText>

                <CDLCaptureRow
                    label="Upload your CDL front"
                    placeholder="Capture the front of CDL"
                    captured={images.front}
                    onPress={() => setCameraTarget("front")}
                    onDelete={() => handleDelete("front")}
                />

                <CDLCaptureRow
                    label="Upload your CDL back"
                    placeholder="Capture the back of CDL"
                    captured={images.back}
                    onPress={() => setCameraTarget("back")}
                    onDelete={() => handleDelete("back")}
                />

                <AppButton
                    title="Continue"
                    onPress={() => onNext(images)}
                    disabled={!bothCaptured}
                    style={styles.primaryButton}
                />
            </KeyboardAwareScrollView>

            <Modal
                visible={cameraTarget !== null}
                animationType="slide"
                onRequestClose={() => setCameraTarget(null)}>
                <LiveCamera
                    accessLevel="limited"
                    showFlip={false}
                    onCapture={handleCapture}
                    onClose={() => setCameraTarget(null)}
                />
            </Modal>
        </View>
    );
}

interface CDLCaptureRowProps {
    label: string;
    placeholder: string;
    captured?: CaptureResult;
    onPress: () => void;
    onDelete: () => void;
}

function CDLCaptureRow({
    label,
    placeholder,
    captured,
    onPress,
    onDelete,
}: CDLCaptureRowProps) {
    const theme = useAppTheme();

    /*
    | A white card with a dashed edge and a camera badge while the side is
    | still to capture; once captured, a solid card with a small preview of
    | the photo, a green "Captured" chip and an x to remove it.
    */
    return (
        <Card
            padding={16}
            style={[
                styles.captureCard,
                !captured && styles.captureCardEmpty,
                !captured && { borderColor: theme.routeLine },
            ]}>
            <Pressable
                onPress={onPress}
                style={({ pressed }) => [
                    styles.capturePressable,
                    { opacity: pressed ? 0.7 : 1 },
                ]}
                hitSlop={8}>
                <View style={styles.leading}>
                    {captured ? (
                        <Image
                            source={{ uri: captured.uri }}
                            resizeMode="cover"
                            style={[
                                styles.thumb,
                                { backgroundColor: theme.cardSecondary },
                            ]}
                        />
                    ) : (
                        <IconBadge icon="camera-outline" tone="brand" size="lg" />
                    )}
                </View>

                <View style={styles.captureText}>
                    <AppText variant="label">{label}</AppText>
                    {captured ? (
                        <View style={styles.capturedRow}>
                            <Chip
                                label="Captured"
                                tone="green"
                                icon="check"
                                style={styles.capturedChip}
                            />
                            <AppText variant="caption" color="secondaryText">
                                Tap to retake
                            </AppText>
                        </View>
                    ) : (
                        <AppText variant="caption" color="secondaryText">
                            {placeholder}
                        </AppText>
                    )}
                </View>
            </Pressable>

            {captured ? (
                <Pressable
                    onPress={onDelete}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Remove photo"
                    style={({ pressed }) => [
                        styles.removeButton,
                        {
                            backgroundColor: theme.cardSecondary,
                            opacity: pressed ? 0.7 : 1,
                        },
                    ]}>
                    <MaterialCommunityIcons
                        name="close"
                        size={18}
                        color={theme.text}
                    />
                </Pressable>
            ) : (
                <View style={styles.chevron} pointerEvents="none">
                    <MaterialCommunityIcons
                        name="chevron-right"
                        size={22}
                        color={theme.secondaryText}
                    />
                </View>
            )}
        </Card>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scroll: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    title: {
        marginBottom: 6,
    },
    subtitle: {
        marginBottom: 20,
    },
    captureCard: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: 88,
        marginBottom: 12,
    },
    /** A 1.5px dashed edge on every side: the empty slot still to capture. */
    captureCardEmpty: {
        borderWidth: 1.5,
        borderStyle: "dashed",
    },
    capturePressable: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
    },
    leading: {
        width: 56,
        height: 56,
        justifyContent: "center",
        alignItems: "center",
    },
    thumb: {
        width: 56,
        height: 56,
        borderRadius: Radius.sm,
    },
    captureText: {
        flex: 1,
        gap: 4,
    },
    capturedRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
    },
    capturedChip: {
        alignSelf: "center",
    },
    removeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
        marginLeft: 12,
    },
    chevron: {
        justifyContent: "center",
        alignItems: "center",
        marginLeft: 12,
    },
    primaryButton: {
        marginTop: 20,
        marginBottom: 24,
    },
});
