import AppText from "@/components/AppText";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

/* A grey panel with a tip: a blue icon in a white circle, then the text. */
export default function VerificationHelpCard() {
    const theme = useAppTheme();

    return (
        <View style={[styles.card, { backgroundColor: theme.cardSecondary }]}>
            <View style={[styles.iconBox, { backgroundColor: theme.card }]}>
               <MaterialCommunityIcons name="help-circle-outline" size={22} color={theme.accentText} />
            </View>
            <View style={styles.text}>
                <AppText
                    variant="label"
                    style={{ color: theme.text, fontSize: 16 }}>
                    Need help?
                </AppText>
                <AppText variant="caption" style={{ color: theme.secondaryText }}>
                    Having trouble with OCR capture? Ensure you are in a
                    well-lit area with high visibility.
                </AppText>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: Radius.lg,
        padding: 16,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 16,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: Radius.pill,
        justifyContent: "center",
        alignItems: "center",
    },
    text: {
        flex: 1,
        gap: 4,
    },
});
