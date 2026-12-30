import { FooterShadow } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface StickyFooterProps {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    /** Skip the bottom safe-area padding (e.g. above a tab bar). */
    noInset?: boolean;
}

/*
| A white bar stuck to the bottom of a screen, holding its main button, with
| a soft shadow above it so the content scrolls underneath.
*/
export default function StickyFooter({ children, style, noInset = false }: StickyFooterProps) {
    const theme = useAppTheme();
    const { isDark } = useThemeContext();
    const insets = useSafeAreaInsets();

    return (
        <View
            style={[
                styles.bar,
                isDark
                    ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }
                    : FooterShadow,
                {
                    backgroundColor: theme.card,
                    paddingBottom: (noInset ? 0 : insets.bottom) + 12,
                },
                style,
            ]}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        paddingHorizontal: 16,
        paddingTop: 12,
        gap: 10,
    },
});
