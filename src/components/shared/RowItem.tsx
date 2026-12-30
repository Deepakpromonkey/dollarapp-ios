import AppText from "@/components/AppText";
import Chip from "@/components/ui/Chip";
import IconBadge, { type Tone } from "@/components/ui/IconBadge";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

export type RowItemStatus = "verified" | "pending" | "required";

/* The chip at the end of a row: its words and its tone. */
const STATUS: Record<RowItemStatus, { label: string; tone: Tone }> = {
    verified: { label: "Verified", tone: "green" },
    pending: { label: "Verify", tone: "brand" },
    required: { label: "Required", tone: "grey" },
};

interface RowItemProps {
    /** The icon in the tinted square at the start of the row. */
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    /** The square's tint. Destructive rows are always red. */
    tone?: Tone;
    title: string;
    subtitle?: string;

    status?: RowItemStatus;

    matchScore?: string;

    variant?: "normal" | "destructive";

    showChevron?: boolean;

    /** Opens a web page: shows an "open outside" icon instead of the chevron. */
    external?: boolean;

    statusIcon?: boolean;

    /** A hairline under the row, starting after the icon. Leave it off on a list's last row. */
    divider?: boolean;

    onPress?: () => void;
}

/*
| One row of a menu card: the icon in a tinted square, the title and an
| optional line under it, then a chevron (or a status chip). Rows sit in a
| white card with no padding of its own; the hairline between two rows starts
| after the icon.
*/
export default function RowItem({
    icon,
    tone = "brand",
    title,
    subtitle,
    status,
    matchScore,
    variant = "normal",
    showChevron = true,
    external = false,
    statusIcon = false,
    divider = false,
    onPress,
}: RowItemProps) {
    const theme = useAppTheme();
    const cfg = status ? STATUS[status] : null;
    const destructive = variant === "destructive";

    const badgeTone: Tone = destructive
        ? "red"
        : statusIcon && status === "verified"
          ? "green"
          : tone;

    return (
        <>
            <Pressable
                onPress={onPress}
                disabled={!onPress}
                accessibilityRole={external ? "link" : "button"}
                style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
                <IconBadge icon={icon} tone={badgeTone} size="md" />

                <View style={styles.info}>
                    <AppText
                        variant="label"
                        style={{
                            fontSize: 16,
                            color: destructive ? theme.dangerText : theme.text,
                        }}>
                        {title}
                    </AppText>
                    {subtitle ? (
                        <AppText variant="caption" style={{ color: theme.secondaryText }}>
                            {subtitle}
                        </AppText>
                    ) : null}
                </View>

                {cfg ? (
                    <View style={styles.badgeCol}>
                        {matchScore ? (
                            <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                                {matchScore}
                            </AppText>
                        ) : null}
                        <Chip label={cfg.label} tone={cfg.tone} style={styles.chip} />
                    </View>
                ) : showChevron ? (
                    <MaterialCommunityIcons
                        name={external ? "arrow-top-right" : "chevron-right"}
                        size={external ? 20 : 22}
                        color={theme.secondaryText}
                    />
                ) : null}
            </Pressable>

            {divider ? (
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
            ) : null}
        </>
    );
}

/* Card edge (16) + icon square (40) + gap (12): the hairline starts under the title. */
const DIVIDER_INSET = 68;

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 60,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    info: {
        flex: 1,
        gap: 2,
    },
    badgeCol: {
        alignItems: "flex-end",
        gap: 4,
    },
    chip: {
        alignSelf: "flex-end",
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: DIVIDER_INSET,
    },
});
