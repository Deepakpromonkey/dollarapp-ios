import { CardShadow } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
    onPress: () => void;
}

/*
| One step back in a screen made of steps (sign-up, password reset).
|
| iPhones have no back button, and these screens had no back arrow, so the
| edge swipe was the only way back: it left the whole screen and threw away
| everything typed so far. This steps back the way the Android app's back
| button does. A round white button with a soft shadow and a navy arrow at
| the top left, below the status bar, like the back button on the other
| inner screens; the screens keep that corner free for it (StepProgressBar
| leaves an empty slot there).
*/
export default function StepBackButton({ onPress }: Props) {
    const theme = useAppTheme();
    const { isDark } = useThemeContext();
    const insets = useSafeAreaInsets();

    return (
        <Pressable
            onPress={onPress}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={({ pressed }) => [
                styles.button,
                !isDark && CardShadow,
                {
                    top: insets.top + 8,
                    backgroundColor: theme.card,
                    borderColor: theme.cardBorder,
                    opacity: pressed ? 0.7 : 1,
                },
            ]}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={theme.text} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        position: "absolute",
        left: 20,
        zIndex: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
        alignItems: "center",
        justifyContent: "center",
    },
});
