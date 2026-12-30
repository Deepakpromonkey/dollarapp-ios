import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import LiveCamera, { CaptureResult } from "@/components/LiveCamera";
import IconBadge from "@/components/ui/IconBadge";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import MaterialCommunityIcons from "@expo/vector-icons/build/MaterialCommunityIcons";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface AvatarPickerSheetProps {
    visible: boolean;
    onClose: () => void;
    onPhotoSelected: (uri: string) => void;
}

export default function AvatarPickerSheet({
    visible,
    onClose,
    onPhotoSelected, 
}: AvatarPickerSheetProps) {
    const theme = useAppTheme();
    // Only to keep the Cancel button clear of the home indicator.
    const insets = useSafeAreaInsets();
    const [cameraOpen, setCameraOpen] = useState(false);

    const handleGalleryPress = useCallback(() => {
        onClose();

        setTimeout(
            async () => {
                try {
                    const result = await ImagePicker.launchImageLibraryAsync({
                        mediaTypes: "images",
                        allowsMultipleSelection: false,
                        quality: 0.4,
                    });

                    if (!result.canceled && result.assets.length > 0) {
                        onPhotoSelected(result.assets[0].uri);
                    }
                } catch (e) {
                    console.warn("[AvatarPickerSheet] gallery error:", e);
                }
            },
            Platform.OS === "ios" ? 400 : 200,
        );
    }, [onClose, onPhotoSelected]);

    const handleCameraPress = useCallback(() => {
        onClose();
        setTimeout(
            () => setCameraOpen(true),
            Platform.OS === "ios" ? 400 : 200,
        );
    }, [onClose]);

    const handleCameraCapture = useCallback(
        (result: CaptureResult) => {
            setCameraOpen(false);
            onPhotoSelected(result.uri);
        },
        [onPhotoSelected],
    );

    return (
        <>
            <Modal
                visible={visible}
                transparent
                animationType="slide"
                onRequestClose={onClose}>
                <Pressable style={styles.backdrop} onPress={onClose} />

                {/* The white sheet: a grab handle, the title, the two choices as rows. */}
                <View
                    style={[
                        styles.sheet,
                        {
                            backgroundColor: theme.card,
                            paddingBottom: Math.max(insets.bottom, 16) + 12,
                        },
                    ]}>
                    <View
                        style={[
                            styles.handle,
                            { backgroundColor: theme.border },
                        ]}
                    />

                    <AppText
                        variant="h2"
                        style={{ ...styles.heading, color: theme.text }}>
                        Update Profile Photo 
                    </AppText>

                    <Pressable
                        onPress={handleCameraPress}
                        style={({ pressed }) => [
                            styles.option,
                            pressed && { opacity: 0.6 },
                        ]}>
                        <IconBadge icon="camera-outline" tone="brand" size="md" />
                        <AppText
                            variant="label"
                            style={{
                                color: theme.text,
                                fontSize: 16,
                                flex: 1,
                            }}>
                            Take a Photo
                        </AppText>
                        <MaterialCommunityIcons
                            name="chevron-right"
                            size={22}
                            color={theme.secondaryText}
                        />
                    </Pressable>

                    <View style={[styles.divider, { backgroundColor: theme.border }]} />

                    <Pressable
                        onPress={handleGalleryPress}
                        style={({ pressed }) => [
                            styles.option,
                            pressed && { opacity: 0.6 },
                        ]}>
                        <IconBadge icon="image-outline" tone="brand" size="md" />
                        <AppText
                            variant="label"
                            style={{
                                color: theme.text,
                                fontSize: 16,
                                flex: 1,
                            }}>
                            Upload from Gallery
                        </AppText>
                        <MaterialCommunityIcons
                            name="chevron-right"
                            size={22}
                            color={theme.secondaryText}
                        />
                    </Pressable>

                    <AppButton
                        title="Cancel"
                        variant="secondary"
                        onPress={onClose}
                        style={styles.cancelBtn}
                    />
                </View>
            </Modal>

            <Modal
                visible={cameraOpen}
                animationType="slide"
                onRequestClose={() => setCameraOpen(false)}>
                <LiveCamera
                    accessLevel="limited"
                    showFlip
                    onCapture={handleCameraCapture}
                    onClose={() => setCameraOpen(false)}
                />
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    /* Dims the page behind the sheet. */
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(15,27,51,0.45)",
    },
    sheet: {
        borderTopLeftRadius: Radius.sheet,
        borderTopRightRadius: Radius.sheet,
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    handle: {
        alignSelf: "center",
        width: 40,
        height: 5,
        borderRadius: 3,
        marginBottom: 18,
    },
    heading: {
        marginBottom: 6,
    },
    option: {
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        gap: 12,
        minHeight: 64,
    },
    /* Icon square (40) + gap (12): the hairline starts under the label. */
    divider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 52,
    },
    cancelBtn: {
        marginTop: 18,
    },
});
