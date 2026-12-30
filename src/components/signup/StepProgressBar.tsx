import Chip from "@/components/ui/Chip";
import { CardShadow } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface StepProgressBarProps {
    currentStep: number;
    totalSteps: number;
    onBack?: () => void;
}

/*
| The fixed top of a sign-up step: a row with the back button on the left and
| the step count in a blue chip on the right, and under it a thin bar of
| segments, one per step, blue up to this one. Without onBack the left slot
| stays empty for the screen's own StepBackButton, which sits in exactly
| that place.
*/
export default function StepProgressBar({
    currentStep,
    totalSteps,
    onBack,
}: StepProgressBarProps) {
    const theme = useAppTheme();
    const { isDark } = useThemeContext();
    const insets = useSafeAreaInsets();

    return (
        <View
            style={[
                styles.container,
                { paddingTop: insets.top + 8, backgroundColor: theme.background },
            ]}>
            <View style={styles.headerRow}>
                {onBack ? (
                    <Pressable
                        onPress={onBack}
                        hitSlop={12}
                        style={({ pressed }) => [
                            styles.backBtn,
                            styles.backBtnLook,
                            !isDark && CardShadow,
                            {
                                backgroundColor: theme.card,
                                borderColor: theme.cardBorder,
                            },
                            pressed && { opacity: 0.7 },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Go back">
                        <MaterialCommunityIcons
                            name="arrow-left"
                            size={22}
                            color={theme.text}
                        />
                    </Pressable>
                ) : (
                    <View style={styles.backBtn} />
                )}

                <Chip
                    label={`Step ${currentStep} of ${totalSteps}`}
                    tone="brand"
                    style={styles.count}
                />
            </View>

            <View style={styles.barsRow}>
                {Array.from({ length: totalSteps }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.bar,
                            {
                                backgroundColor:
                                    i < currentStep
                                        ? theme.primaryButton
                                        : theme.border,
                            },
                        ]}
                    />
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        paddingBottom: 12,
    },
    headerRow: {
        height: 40,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
    },
    backBtnLook: {
        borderWidth: StyleSheet.hairlineWidth,
    },
    count: {
        alignSelf: "center",
    },
    barsRow: {
        flexDirection: "row",
        gap: 6,
        marginTop: 16,
    },
    bar: {
        flex: 1,
        height: 4,
        borderRadius: 2,
    },
});
