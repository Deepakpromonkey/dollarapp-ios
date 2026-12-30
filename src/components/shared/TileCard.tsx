import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge, { type Tone } from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

export interface TileCardBadge {
    label: string;
    color: string;
    bg: string;
}

interface TileCardProps {
    /** The icon in the tinted square at the top of the tile. */
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    tone?: Tone;
    title: string;
    badge?: TileCardBadge;

    showChevron?: boolean;
    onPress?: () => void;
}

/** "ON FILE" -> "On file", for display only. */
const sentenceCase = (text: string) =>
    text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : text;

/*
| A white quick tile, two to a row: the icon in a tinted square at the top
| (with a small chevron when it opens something), then the name and a small
| status chip at the bottom.
*/
export default function TileCard({
    icon,
    tone = "brand",
    title,
    badge,
    showChevron = true,
    onPress,
}: TileCardProps) {
    const theme = useAppTheme();

    return (
        <Card onPress={onPress} padding={14} style={styles.tile}>
            <View style={styles.top}>
                <IconBadge icon={icon} tone={tone} size="md" />
                {showChevron && onPress ? (
                    <MaterialCommunityIcons
                        name="chevron-right"
                        size={20}
                        color={theme.secondaryText}
                    />
                ) : null}
            </View>

            <View style={styles.bottom}>
                <AppText
                    variant="label"
                    style={{ color: theme.text }}
                    numberOfLines={2}>
                    {title}
                </AppText>

                {badge ? (
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                        <AppText
                            numberOfLines={1}
                            style={{ ...styles.badgeText, color: badge.color }}>
                            {sentenceCase(badge.label)}
                        </AppText>
                    </View>
                ) : null}
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    tile: {
        flex: 1,
        minHeight: 128,
        justifyContent: "space-between",
    },
    top: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
    },
    bottom: {
        marginTop: 14,
        alignItems: "flex-start",
        gap: 6,
    },
    /* Drawn like the shared Chip, in the colors the screen picked. */
    badge: {
        maxWidth: "100%",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: Radius.pill,
    },
    badgeText: {
        fontFamily: Fonts.semiBold,
        fontSize: 12.5,
        lineHeight: 17,
    },
});
