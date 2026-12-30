import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import Chip from "@/components/ui/Chip";
import IconBadge from "@/components/ui/IconBadge";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import * as ImagePicker from "expo-image-picker";
// import * as MediaLibrary from "expo-media-library";
import { useCallback, useState } from "react";
import {
    Linking,
    Modal,
    PermissionsAndroid,
    Platform,
    Pressable,
    StyleSheet,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type MediaType = "Images" | "Videos" | "All";

export interface MediaAsset {
    uri: string;
    type: "image" | "video" | undefined;
    fileName: string | null | undefined;
    fileSize: number | undefined;
    width: number;
    height: number;
    duration: number | null | undefined;
}

export interface MediaPermissionPickerProps {
    mediaType?: MediaType;
    allowMultiple?: boolean;
    selectionLimit?: number;
    quality?: number;
    onSelect: (assets: MediaAsset[]) => void;
    onCancel?: () => void;
    trigger: (props: { open: () => void }) => React.ReactNode;
}

type SheetState = "denied" | "denied_permanent" | "limited" | null;


type PendingAction = "launchPicker" | "limitedPick" | "openSettings" | "reOpen" | null;

async function requestMediaPermission(): Promise<
    "granted" | "limited" | "denied" | "denied_permanent"
> {
    if (Platform.OS === "android") {
     
        const androidVersion = parseInt(String(Platform.Version), 10);

        const permission =
            androidVersion >= 33
                ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
                : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

        const current = await PermissionsAndroid.check(permission);
        if (current) return "granted";

        const result = await PermissionsAndroid.request(permission);
        if (result === PermissionsAndroid.RESULTS.GRANTED) return "granted";
        if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN)
            return "denied_permanent";
        return "denied";
    }

  
    const { accessPrivileges } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (accessPrivileges === "all") return "granted";
    if (accessPrivileges === "limited") return "limited";
    return "denied_permanent";
}

export default function MediaPermissionPicker({
    mediaType = "Images",
    allowMultiple = false,
    selectionLimit = 10,
    quality = 0.85,
    onSelect,
    onCancel,
    trigger,
}: MediaPermissionPickerProps) {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();
    const [sheetState, setSheetState] = useState<SheetState>(null);
 
    const [pendingAction, setPendingAction] = useState<PendingAction>(null);

    const launchPicker = useCallback(
        async () => {
            const mediaTypeMap: Record<MediaType, ImagePicker.MediaType> = {
                Images: "images",
                Videos: "videos",
                All: "livePhotos",
            };

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: mediaTypeMap[mediaType],
                allowsMultipleSelection: allowMultiple,
                selectionLimit: allowMultiple ? selectionLimit : 1,
                quality,
            });

            if (result.canceled) {
                onCancel?.();
                return;
            }

            const assets: MediaAsset[] = result.assets.map((a) => ({
                uri: a.uri,
                type:
                    a.type === "livePhoto"
                        ? "image"
                        : a.type === "pairedVideo"
                          ? "video"
                          : (a.type ?? undefined),
                fileName: a.fileName,
                fileSize: a.fileSize,
                width: a.width,
                height: a.height,
                duration: a.duration,
            }));

            onSelect(assets);
        },
        [mediaType, allowMultiple, selectionLimit, quality, onSelect, onCancel],
    );

    const open = useCallback(async () => {
        const permStatus = await requestMediaPermission();
        if (permStatus === "granted") {
            await launchPicker();
            return;
        }
        setSheetState(permStatus); 
    }, [launchPicker]);

    const launchLimitedPicker = useCallback(async () => {
        if (Platform.OS === "ios") {
            try {
                // await MediaLibrary.presentPermissionsPicker();
            } catch {
               
            }
        }
        await launchPicker();
    }, [launchPicker]);

    const dismiss = () => {
        setSheetState(null);
        onCancel?.();
    };

  
    const handleModalDismissed = useCallback(() => {
        if (!pendingAction) return;
        const action = pendingAction;
        setPendingAction(null);

        if (action === "launchPicker") {
            launchPicker();
        } else if (action === "limitedPick") {
            launchLimitedPicker();
        } else if (action === "openSettings") {
            Linking.openSettings();
        } else if (action === "reOpen") {
            open();
        }
    }, [pendingAction, launchPicker, launchLimitedPicker, open]);


    const closeAndThen = useCallback(
        (action: PendingAction) => {
            setPendingAction(action);
            setSheetState(null);
         
            if (Platform.OS === "android") {
                setTimeout(() => {
                    setPendingAction((current) => {
                        if (current === action) {
                            if (action === "launchPicker") launchPicker();
                            else if (action === "limitedPick") launchLimitedPicker();
                            else if (action === "openSettings") Linking.openSettings();
                            else if (action === "reOpen") open();
                            return null;
                        }
                        return current;
                    });
                }, 50);
            }
        },
        [launchPicker, launchLimitedPicker, open],
    );

    const blocked = sheetState === "denied_permanent";

    return (
        <>
            {trigger({ open })}

            <Modal
                visible={sheetState !== null}
                transparent
                animationType="slide"
                onDismiss={handleModalDismissed}
                onRequestClose={() => {
                    setSheetState(null);
                    onCancel?.();
                }}>
   
                <Pressable style={styles.backdrop} onPress={dismiss} />

                {/* A bottom sheet: a tinted badge, the title, one blue button. */}
                <View
                    style={[
                        styles.sheet,
                        {
                            backgroundColor: theme.card,
                            paddingBottom: Math.max(insets.bottom, 16) + 16,
                        },
                    ]}>
      
                    <View
                        style={[
                            styles.handle,
                            { backgroundColor: theme.border },
                        ]}
                    />

                    {sheetState === "limited" ? (
                
                        <>
                            <IconBadge icon="image-lock-outline" tone="amber" size="lg" />

                            <Chip
                                label="Limited access"
                                tone="amber"
                                icon="lock-open-outline"
                                style={styles.chip}
                            />

                            <AppText
                                variant="h2"
                                style={[
                                    styles.title,
                                    { color: theme.text },
                                ]}>
                                Limited photo access
                            </AppText>

                            <AppText
                                variant="body"
                                style={[
                                    styles.desc,
                                    { color: theme.secondaryText },
                                ]}>
                                You've allowed access to only selected photos.
                                Pick from those or grant full access in Settings.
                            </AppText>

                            <AppButton
                                title="Pick from selected photos"
                                icon="image-multiple-outline"
                                onPress={() => {
                                    closeAndThen("limitedPick");
                                }}
                                style={styles.btnPrimary}
                            />

                            <AppButton
                                title="Manage in Settings"
                                variant="secondary"
                                onPress={() => {
                                    closeAndThen("openSettings");
                                }}
                                style={styles.btnSecondary}
                            />

                            <Pressable
                                onPress={() => {
                                    setSheetState(null);
                                    onCancel?.();
                                }}
                                hitSlop={8}
                                style={styles.btnDismiss}>
                                <AppText
                                    variant="label"
                                    style={{ color: theme.accentText }}>
                                    Not now
                                </AppText>
                            </Pressable>
                        </>
                    ) : (
                
                        <>
                            <IconBadge
                                icon={blocked ? "image-off-outline" : "image-lock-outline"}
                                tone="red"
                                size="lg"
                            />

                            <Chip
                                label={blocked ? "Access blocked" : "Permission needed"}
                                tone="red"
                                icon={blocked ? "cancel" : "lock-outline"}
                                style={styles.chip}
                            />

                            <AppText
                                variant="h2"
                                style={[styles.title, { color: theme.text }]}>
                                {sheetState === "denied_permanent"
                                    ? "Photos access blocked"
                                    : "Photos access required"}
                            </AppText>

                            <AppText
                                variant="body"
                                style={[
                                    styles.desc,
                                    { color: theme.secondaryText },
                                ]}>
                                {sheetState === "denied_permanent"
                                    ? Platform.OS === "ios"
                                        ? "Go to Settings → Privacy & Security → Photos → DollarTraq and choose \"All Photos\" or \"Selected Photos\"."
                                        : "Go to Settings → Apps → DollarTraq → Permissions → Photos and allow access."
                                    : "DollarTraq needs access to your photos and videos to attach them to the verification form."}
                            </AppText>

                            <AppButton
                                title={
                                    sheetState === "denied_permanent"
                                        ? "Open Settings"
                                        : "Grant access"
                                }
                                icon={blocked ? "cog-outline" : "image-multiple-outline"}
                                onPress={() => {
                                    if (sheetState === "denied_permanent") {
                                        closeAndThen("openSettings");
                                    } else {
                                        closeAndThen("reOpen");
                                    }
                                }}
                                style={styles.btnPrimary}
                            />

                            <Pressable
                                onPress={() => {
                                    setSheetState(null);
                                    onCancel?.();
                                }}
                                hitSlop={8}
                                style={styles.btnDismiss}>
                                <AppText
                                    variant="label"
                                    style={{ color: theme.accentText }}>
                                    Cancel
                                </AppText>
                            </Pressable>
                        </>
                    )}
                </View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    // Dims the screen behind the sheet with the brand navy, not pure black.
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(15,27,51,0.45)",
    },
    sheet: {
        borderTopLeftRadius: Radius.sheet,
        borderTopRightRadius: Radius.sheet,
        paddingHorizontal: 20,
        paddingTop: 10,
        alignItems: "center",
    },
    handle: {
        width: 40,
        height: 5,
        borderRadius: 3,
        marginBottom: 18,
    },
    chip: {
        alignSelf: "center",
        marginTop: 14,
    },
    title: {
        textAlign: "center",
        marginTop: 10,
    },
    desc: {
        textAlign: "center",
        paddingHorizontal: 8,
        marginTop: 6,
    },
    btnPrimary: {
        alignSelf: "stretch",
        marginTop: 22,
    },
    btnSecondary: {
        alignSelf: "stretch",
        marginTop: 10,
    },
    btnDismiss: {
        marginTop: 8,
        paddingVertical: 12,
        paddingHorizontal: 24,
    },
});
