import LoadDrawer from "@/components/LoadDrawer";
import { NotificationBell } from "@/components/LoadHeader";
import { Fonts } from "@/constants/fonts";
import { CardShadow } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ReactNode, useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import AppText from "./AppText";

interface AppHeaderProps {
    appName?: string;
    /** Defaults to opening the notification inbox. */
    onNotificationPress?: () => void;
    /** Defaults to the driver's unread count. */
    notificationCount?: number;
    right?: ReactNode;
    /**
     * On the blue header band (HeroHeader's bar): see-through white buttons
     * and white icons, no bar of its own behind them.
     */
    onBlue?: boolean;
    /**
     * Just the bell and the menu button, with no bar around them, for the
     * right end of a NavHeader on screens stacked above the tabs. White round
     * buttons, like NavHeader's back button.
     */
    compact?: boolean;
}

/*
| The menu and bell buttons, with the side menu they open. On the page by
| default, on the blue band with onBlue, or beside a NavHeader's title with
| compact.
*/
export default function AppHeader({
    appName = "Dollar Traq",
    onNotificationPress,
    notificationCount,
    right,
    onBlue = false,
    compact = false,
}: AppHeaderProps) {
    const theme = useAppTheme();
    const { isDark } = useThemeContext();
    const [drawerOpen, setDrawerOpen] = useState(false);

    const iconBg = onBlue ? theme.headerButton : compact ? theme.card : theme.cardSecondary;
    const iconColor = onBlue ? theme.onHeader : theme.text;
    // The ring around the unread count: whatever is behind the button.
    const badgeRing = onBlue ? theme.headerBg : compact ? theme.background : undefined;
    // Beside a NavHeader: the same soft lift and faint edge as its back button.
    const lift: ViewStyle | null = compact
        ? {
              ...(isDark ? null : CardShadow),
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: theme.cardBorder,
          }
        : null;

    const menuButton = (
        <Pressable
            onPress={() => setDrawerOpen(true)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Menu"
            style={({ pressed }) => [
                styles.iconBtn,
                compact && styles.compactBtn,
                { backgroundColor: iconBg, opacity: pressed ? 0.7 : 1 },
                lift,
            ]}>
            <MaterialCommunityIcons name="menu" size={22} color={iconColor} />
        </Pressable>
    );

    const bell = (
        <NotificationBell
            onPress={onNotificationPress}
            count={notificationCount}
            iconSize={22}
            iconColor={iconColor}
            backgroundColor={iconBg}
            badgeBorderColor={badgeRing}
            style={compact ? { ...styles.compactBtn, ...lift } : undefined}
        />
    );

    const drawer = (
        <LoadDrawer
            visible={drawerOpen}
            onClose={() => setDrawerOpen(false)}
        />
    );

    if (compact) {
        return (
            <>
                <View style={styles.compactRow}>
                    {right}
                    {bell}
                    {menuButton}
                </View>
                {drawer}
            </>
        );
    }

    return (
        <>
            <View
                style={[
                    styles.container,
                    !onBlue && { backgroundColor: theme.background },
                ]}>
                {menuButton}

                <View style={styles.brand}>
                    {appName ? (
                        <AppText
                            variant="title"
                            numberOfLines={1}
                            style={{
                                color: onBlue ? theme.onHeader : theme.text,
                                fontFamily: Fonts.bold,
                                fontSize: 16,
                            }}>
                            {appName}
                        </AppText>
                    ) : null}
                </View>

                <View style={styles.rightSlot}>
                    {right}
                    {bell}
                </View>
            </View>

            {drawer}
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    brand: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 10,
    },
    rightSlot: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    /* The same size as the bell, and as LoadHeader's buttons. */
    iconBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        justifyContent: "center",
        alignItems: "center",
    },
    compactRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    /* NavHeader's back button size. */
    compactBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
});
