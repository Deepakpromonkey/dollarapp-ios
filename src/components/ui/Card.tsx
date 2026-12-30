import { CardShadow, Radius } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { ReactNode } from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

interface CardProps {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    /** Inner padding; 16 by default, 0 for edge-to-edge content. */
    padding?: number;
    /** Makes the whole card tappable. */
    onPress?: () => void;
    disabled?: boolean;
    accessibilityLabel?: string;
}

/*
| The white card that floats on the pale page: rounded, a soft navy shadow
| and a faint edge. In dark mode shadows don't show, so the edge carries it.
*/
export default function Card({
    children,
    style,
    padding = 16,
    onPress,
    disabled,
    accessibilityLabel,
}: CardProps) {
    const theme = useAppTheme();
    const { isDark } = useThemeContext();
    const look: ViewStyle = {
        backgroundColor: theme.card,
        borderColor: theme.cardBorder,
        padding,
    };

    if (onPress) {
        return (
            <Pressable
                onPress={onPress}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                style={({ pressed }) => [
                    styles.card,
                    !isDark && CardShadow,
                    look,
                    pressed && styles.pressed,
                    style,
                ]}>
                {children}
            </Pressable>
        );
    }

    return <View style={[styles.card, !isDark && CardShadow, look, style]}>{children}</View>;
}

const styles = StyleSheet.create({
    card: {
        borderRadius: Radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
    },
    pressed: {
        opacity: 0.9,
        transform: [{ scale: 0.99 }],
    },
});
