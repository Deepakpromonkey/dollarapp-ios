import { Radius, type AppTheme } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

export type Tone = "brand" | "green" | "red" | "amber" | "grey";

/** Foreground and tint for a tone, shared by badges and chips. */
export function toneColors(tone: Tone, theme: AppTheme): { fg: string; bg: string } {
    switch (tone) {
        case "green":
            return { fg: theme.successText, bg: theme.successTint };
        case "red":
            return { fg: theme.dangerText, bg: theme.dangerTint };
        case "amber":
            return { fg: theme.warningText, bg: theme.warningTint };
        case "grey":
            return { fg: theme.secondaryText, bg: theme.cardSecondary };
        default:
            return { fg: theme.accentText, bg: theme.accentTint };
    }
}

const SIZES = { sm: 32, md: 40, lg: 48 } as const;

interface IconBadgeProps {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    tone?: Tone;
    size?: keyof typeof SIZES;
    style?: StyleProp<ViewStyle>;
}

/*
| An icon in a tinted rounded square, at the start of list rows and info
| lines, so a column of rows reads at a glance.
*/
export default function IconBadge({ icon, tone = "brand", size = "md", style }: IconBadgeProps) {
    const theme = useAppTheme();
    const { fg, bg } = toneColors(tone, theme);
    const box = SIZES[size];

    return (
        <View
            style={[
                styles.box,
                {
                    width: box,
                    height: box,
                    borderRadius: size === "sm" ? Radius.xs + 2 : Radius.sm,
                    backgroundColor: bg,
                },
                style,
            ]}>
            <MaterialCommunityIcons name={icon} size={Math.round(box * 0.5)} color={fg} />
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        alignItems: "center",
        justifyContent: "center",
    },
});
