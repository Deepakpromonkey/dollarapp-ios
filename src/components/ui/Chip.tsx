import AppText from "@/components/AppText";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { toneColors, type Tone } from "./IconBadge";

interface ChipProps {
    label: string;
    tone?: Tone;
    icon?: keyof typeof MaterialCommunityIcons.glyphMap;
    /** A small solid dot before the label, for "live" states. */
    dot?: boolean;
    style?: StyleProp<ViewStyle>;
}

/** A small tinted pill: a status, a count, a time. */
export default function Chip({ label, tone = "grey", icon, dot = false, style }: ChipProps) {
    const theme = useAppTheme();
    const { fg, bg } = toneColors(tone, theme);
    const dotColor =
        tone === "green" ? theme.success : tone === "red" ? theme.err : tone === "amber" ? theme.warning : fg;

    return (
        <View style={[styles.chip, { backgroundColor: bg }, style]}>
            {dot ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
            {icon ? <MaterialCommunityIcons name={icon} size={14} color={fg} /> : null}
            <AppText numberOfLines={1} style={[styles.text, { color: fg }]}>
                {label}
            </AppText>
        </View>
    );
}

const styles = StyleSheet.create({
    chip: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: Radius.pill,
        maxWidth: "100%",
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    text: {
        fontFamily: Fonts.semiBold,
        fontSize: 12.5,
        lineHeight: 17,
        flexShrink: 1,
    },
});
