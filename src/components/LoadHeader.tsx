import { Fonts } from "@/constants/fonts";
import { FloatShadow, Palette } from "@/constants/theme";
import { useNotifications } from "@/context/NotificationsContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import AppText from "./AppText";

interface LoadHeaderProps {
    /** Shown in the middle. Leave it out for a bar with just the buttons. */
    title?: string;

    live?: boolean;

    liveLabel?: string;

    onMenuPress?: () => void;

    /** Defaults to opening the notification inbox. */
    onNotificationPress?: () => void;

    /** Defaults to the driver's unread count. */
    notificationCount?: number;

    right?: ReactNode;

    /**
     * Over the map: no bar behind it, just round white buttons and the
     * title in a white pill, each with a soft shadow.
     */
    floating?: boolean;

    /**
     * On the blue header band: see-through white buttons with white icons,
     * and the title in white. The band itself comes from HeroHeader.
     */
    onBlue?: boolean;
}

export default function LoadHeader({
    title,
    live = false,
    liveLabel = "Live",
    onMenuPress,
    onNotificationPress,
    notificationCount,
    right,
    floating = false,
    onBlue = false,
}: LoadHeaderProps) {
    const theme = useAppTheme();

    const buttonBg = onBlue ? theme.headerButton : floating ? theme.card : theme.cardSecondary;
    const iconColor = onBlue ? theme.onHeader : floating ? theme.accentText : theme.text;
    const lift = floating ? FloatShadow : null;
    const showCenter = !!title || live;

    return (
        <View
            pointerEvents="box-none"
            style={[
                styles.container,
                !floating && !onBlue && { backgroundColor: theme.background },
            ]}>
            <Pressable
                onPress={onMenuPress}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Menu"
                style={({ pressed }) => [
                    styles.iconBtn,
                    { backgroundColor: buttonBg, opacity: pressed ? 0.7 : 1 },
                    lift,
                ]}>
                <MaterialCommunityIcons name="menu" size={22} color={iconColor} />
            </Pressable>

            <View style={styles.center} pointerEvents="box-none">
                {showCenter ? (
                    <View
                        style={[
                            styles.titlePill,
                            floating && { backgroundColor: theme.card },
                            lift,
                        ]}>
                        {title ? (
                            <AppText
                                style={[styles.title, { color: onBlue ? theme.onHeader : theme.text }]}
                                numberOfLines={1}>
                                {title}
                            </AppText>
                        ) : null}

                        {live && (
                            <View
                                style={[
                                    styles.liveBadge,
                                    { backgroundColor: theme.successTint },
                                ]}>
                                <View
                                    style={[
                                        styles.liveDot,
                                        { backgroundColor: theme.success },
                                    ]}
                                />
                                <AppText
                                    style={[
                                        styles.liveLabel,
                                        { color: theme.successText },
                                    ]}>
                                    {liveLabel}
                                </AppText>
                            </View>
                        )}
                    </View>
                ) : null}
            </View>

            <View style={styles.rightSlot} pointerEvents="box-none">
                <NotificationBell
                    onPress={onNotificationPress}
                    count={notificationCount}
                    iconSize={22}
                    iconColor={iconColor}
                    backgroundColor={buttonBg}
                    badgeBorderColor={onBlue ? theme.headerBg : floating ? theme.card : theme.background}
                    style={lift ?? undefined}
                />
                {right}
            </View>
        </View>
    );
}

interface NotificationBellProps {
    onPress?: () => void;
    count?: number;
    iconSize: number;
    iconColor: string;
    backgroundColor: string;
    /** The ring around the count; defaults to the button's fill. */
    badgeBorderColor?: string;
    /** Extra look for the button, such as a shadow over the map. */
    style?: ViewStyle;
}

/* Not in the generated route types until the dev server regenerates them. */
const INBOX = "/notifications" as Href;

/**
 * The header bell: opens the inbox and shows how many notifications are
 * unread. Shared by LoadHeader and AppHeader so every screen's bell behaves
 * the same.
 */
export function NotificationBell({
    onPress,
    count,
    iconSize,
    iconColor,
    backgroundColor,
    badgeBorderColor,
    style,
}: NotificationBellProps) {
    const { unreadCount } = useNotifications();
    const shown = count ?? unreadCount;

    return (
        <Pressable
            onPress={onPress ?? (() => router.push(INBOX))}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={
                shown > 0 ? `Notifications, ${shown} unread` : "Notifications"
            }
            style={({ pressed }) => [
                styles.iconBtn,
                { backgroundColor, opacity: pressed ? 0.7 : 1 },
                style,
            ]}>
            <MaterialCommunityIcons
                name="bell-outline"
                size={iconSize}
                color={iconColor}
            />
            {shown > 0 && (
                <View style={[styles.badge, { borderColor: badgeBorderColor ?? backgroundColor }]}>
                    <AppText style={styles.badgeText}>
                        {shown > 99 ? "99+" : String(shown)}
                    </AppText>
                </View>
            )}
        </Pressable>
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
    iconBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        justifyContent: "center",
        alignItems: "center",
    },
    center: {
        flex: 1,
        alignItems: "center",
        paddingHorizontal: 10,
    },
    titlePill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        maxWidth: "100%",
        height: 40,
        paddingHorizontal: 14,
        borderRadius: 20,
    },
    title: {
        fontFamily: Fonts.bold,
        fontSize: 16,
        lineHeight: 21,
        flexShrink: 1,
    },
    liveBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },
    liveDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    liveLabel: {
        fontFamily: Fonts.bold,
        fontSize: 12,
        lineHeight: 16,
    },
    rightSlot: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    badge: {
        position: "absolute",
        top: 1,
        right: 1,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 4,
        borderRadius: 9,
        borderWidth: 2,
        backgroundColor: Palette.danger,
        justifyContent: "center",
        alignItems: "center",
    },
    badgeText: {
        color: "#FFFFFF",
        fontFamily: Fonts.bold,
        fontSize: 10,
        lineHeight: 13,
        includeFontPadding: false,
    },
});
