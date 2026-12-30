import AppText from "@/components/AppText";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useIsFocused } from "expo-router";
import { ReactNode } from "react";
import { StatusBar, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface HeroHeaderProps {
    /** The bar of round buttons at the very top (menu, bell...). */
    bar?: ReactNode;
    title?: string;
    subtitle?: string;
    /** Anything else on the band, under the title (an avatar, chips). */
    children?: ReactNode;
    /**
     * Extra blue under the content, so the first card can overlap the band.
     * Give that card a negative top margin of the same size.
     */
    overlap?: number;
    style?: StyleProp<ViewStyle>;
}

/*
| The blue band at the top of the main screens. It runs under the status
| bar (white icons), carries the screen's title in white, and leaves some
| blue below so the first white card can sit half on it.
*/
export default function HeroHeader({
    bar,
    title,
    subtitle,
    children,
    overlap = 28,
    style,
}: HeroHeaderProps) {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();
    /*
    | Tabs stay mounted, and the last mounted StatusBar wins. Only the screen
    | in front asks for white icons, so the map's dark icons come back when
    | the driver returns to the Trip tab.
    */
    const isFocused = useIsFocused();

    return (
        <View
            style={[
                styles.band,
                { backgroundColor: theme.headerBg, paddingTop: insets.top, paddingBottom: 16 + overlap },
                style,
            ]}>
            {isFocused ? <StatusBar barStyle="light-content" backgroundColor={theme.headerBg} /> : null}

            {/* One faint circle, echoing the round logo: depth without clutter. */}
            <View pointerEvents="none" style={styles.orb} />

            {bar ?? null}

            {title || subtitle ? (
                <View style={styles.titleBlock}>
                    {title ? (
                        <AppText variant="display" style={{ color: theme.onHeader }} numberOfLines={1}>
                            {title}
                        </AppText>
                    ) : null}
                    {subtitle ? (
                        <AppText variant="body" style={{ color: theme.onHeaderMuted, marginTop: 2 }}>
                            {subtitle}
                        </AppText>
                    ) : null}
                </View>
            ) : null}

            {children ?? null}
        </View>
    );
}

const styles = StyleSheet.create({
    band: {
        overflow: "hidden",
    },
    orb: {
        position: "absolute",
        width: 260,
        height: 260,
        borderRadius: 130,
        right: -90,
        top: -70,
        backgroundColor: "rgba(255,255,255,0.07)",
    },
    titleBlock: {
        paddingHorizontal: 20,
        paddingTop: 6,
    },
});
