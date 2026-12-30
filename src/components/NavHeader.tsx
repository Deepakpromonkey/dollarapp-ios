import { CardShadow } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { Fonts } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import AppText from "./AppText";

interface NavHeaderProps {
    title: string;
    hideBack?: boolean;
    onBack?: () => void;
    right?: ReactNode;
    /** A hairline under the bar. */
    border?: boolean;
}

/*
| The bar on inner screens: a round white back button and the screen's name
| beside it, sitting on the page itself so the white cards below lead.
*/
export default function NavHeader({
    title,
    hideBack = false,
    onBack,
    right,
    border = false,
}: NavHeaderProps) {
    const theme = useAppTheme();
    const { isDark } = useThemeContext();

    return (
        <View
            style={[
                styles.container,
                border && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.border,
                },
            ]}>
            {!hideBack && (
                <Pressable
                    onPress={onBack ?? (() => router.back())}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Back"
                    style={({ pressed }) => [
                        styles.backBtn,
                        !isDark && CardShadow,
                        {
                            backgroundColor: theme.card,
                            borderColor: theme.cardBorder,
                            opacity: pressed ? 0.7 : 1,
                        },
                    ]}>
                    <MaterialCommunityIcons name="arrow-left" color={theme.text} size={22} />
                </Pressable>
            )}

            <AppText
                variant="title"
                numberOfLines={1}
                style={[styles.title, { color: theme.text }]}>
                {title}
            </AppText>

            {right ? <View style={styles.rightSide}>{right}</View> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 6,
        paddingBottom: 12,
        minHeight: 58,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
        justifyContent: "center",
        alignItems: "center",
    },
    title: {
        flex: 1,
        fontFamily: Fonts.bold,
        fontSize: 19,
        lineHeight: 25,
    },
    rightSide: {
        alignItems: "flex-end",
    },
});
