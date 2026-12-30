import AppText from "@/components/AppText";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface CdlViewerModalProps {
    visible: boolean;
    onClose: () => void;
    frontUri: string | null;
    backUri: string | null;
}

/*
| The CDL photos in a white bottom sheet: a Front / Back switch with the close
| button beside it, then the photo on a grey panel.
*/
export default function CdlViewerModal({ visible, onClose, frontUri, backUri }: CdlViewerModalProps) {
    const theme = useAppTheme();
    // Only to keep the photo clear of the home indicator.
    const insets = useSafeAreaInsets();
    const [cdlSide, setCdlSide] = useState<"front" | "back">("front");
    const scaleAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 150,
                friction: 12,
                useNativeDriver: true,
            }).start();
        } else {
            scaleAnim.setValue(0);
            setCdlSide("front");
        }
    }, [visible, scaleAnim]);

    // The picked side: brand blue with white text; the other one plain on the grey track.
    const tabLook = (active: boolean) => ({
        tab: [styles.cdlTab, active ? { backgroundColor: theme.primaryButton } : {}],
        text: {
            ...styles.cdlTabText,
            color: active ? theme.onPrimary : theme.secondaryText,
            fontFamily: active ? Fonts.bold : Fonts.semiBold,
        },
    });
    const front = tabLook(cdlSide === "front");
    const back = tabLook(cdlSide === "back");

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                <View
                    style={[
                        styles.sheet,
                        {
                            backgroundColor: theme.card,
                            paddingBottom: Math.max(insets.bottom, 16) + 12,
                        },
                    ]}
                >
                    <View style={[styles.handle, { backgroundColor: theme.border }]} />

                    <View style={styles.cdlHeader}>
                        <View style={[styles.cdlTabs, { backgroundColor: theme.cardSecondary }]}>
                            <Pressable
                                onPress={() => setCdlSide("front")}
                                style={front.tab}
                            >
                                <AppText style={front.text}>
                                    Front
                                </AppText>
                            </Pressable>
                            <Pressable
                                onPress={() => setCdlSide("back")}
                                style={back.tab}
                            >
                                <AppText style={back.text}>
                                    Back
                                </AppText>
                            </Pressable>
                        </View>

                        <Pressable
                            style={({ pressed }) => [
                                styles.cdlCloseBtn,
                                { backgroundColor: theme.cardSecondary, opacity: pressed ? 0.7 : 1 },
                            ]}
                            onPress={onClose}
                        >
                            <MaterialCommunityIcons name="close" size={22} color={theme.text} />
                        </Pressable>
                    </View>

                    <Animated.View
                        style={[
                            styles.cdlImageContainer,
                            { backgroundColor: theme.cardSecondary, transform: [{ scale: scaleAnim }] },
                        ]}
                    >
                        {cdlSide === "front" && frontUri ? (
                            <Image source={{ uri: frontUri }} style={styles.cdlImage} resizeMode="contain" />
                        ) : cdlSide === "back" && backUri ? (
                            <Image source={{ uri: backUri }} style={styles.cdlImage} resizeMode="contain" />
                        ) : (
                            <View style={styles.cdlEmpty}>
                                <IconBadge
                                    icon="card-account-details-outline"
                                    tone="grey"
                                    size="lg"
                                    // White on the grey panel, so the square shows.
                                    style={{ backgroundColor: theme.card }}
                                />
                                <AppText variant="label1" style={{ color: theme.secondaryText }}>
                                    Document not available
                                </AppText>
                            </View>
                        )}
                    </Animated.View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    /* Dims the page behind the sheet. */
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(15,27,51,0.45)",
        justifyContent: "flex-end",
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
    },
    cdlHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginTop: 18,
        marginBottom: 16,
    },
    /* A grey track; the picked side is filled in. */
    cdlTabs: {
        flex: 1,
        flexDirection: "row",
        borderRadius: Radius.sm,
        padding: 4,
        gap: 4,
    },
    cdlTab: {
        flex: 1,
        height: 40,
        justifyContent: "center",
        alignItems: "center",
        borderRadius: Radius.xs,
    },
    cdlTabText: {
        fontSize: 15,
        lineHeight: 20,
    },
    cdlCloseBtn: {
        width: 44,
        height: 44,
        justifyContent: "center",
        alignItems: "center",
        borderRadius: Radius.pill,
    },
    /* The photo on a grey panel, about the shape of a license card. */
    cdlImageContainer: {
        width: "100%",
        aspectRatio: 1.3,
        borderRadius: Radius.lg,
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
    },
    cdlImage: {
        width: "100%",
        height: "100%",
    },
    cdlEmpty: {
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
    },
});
