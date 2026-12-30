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
| button does. Placed over the top-left of the step's header picture, below
| the status bar.
*/
export default function StepBackButton({ onPress }: Props) {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();

    return (
        <Pressable
            onPress={onPress}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={({ pressed }) => [
                styles.button,
                { top: insets.top + 8, backgroundColor: theme.card, opacity: pressed ? 0.6 : 1 },
            ]}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={theme.text} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        position: "absolute",
        left: 16,
        zIndex: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
    },
});
