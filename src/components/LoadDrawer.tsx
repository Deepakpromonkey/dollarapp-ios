import AppText from "@/components/AppText";
import IconBadge, { type Tone } from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { LINKS } from "@/constants/links";
import { Radius } from "@/constants/theme";
import { useNotifications } from "@/context/NotificationsContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { driverApi } from "@/lib/api";
import { goToTab } from "@/utils/notificationRouting";
import { openExternalLink } from "@/utils/openExternalLink";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, usePathname, type Href } from "expo-router";
import { useEffect, useState } from "react";
import {
    Animated,
    Dimensions,
    Image,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";

const DRAWER_WIDTH = Dimensions.get("window").width * 0.78;

interface DrawerItem {
    id: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    label: string;
    route?: string;
    onPress: () => void;
    destructive?: boolean;
    /** A count shown at the end of the row, e.g. unread notifications. */
    count?: number;
    /** The icon square's colour; the main screens are blue. */
    tone?: Tone;
}

interface LoadDrawerProps {
    visible: boolean;
    onClose: () => void;
}

export default function LoadDrawer({ visible, onClose }: LoadDrawerProps) {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();
    const pathname = usePathname();
    // Created once, like refs, but readable while rendering.
    const [slideAnim] = useState(() => new Animated.Value(-DRAWER_WIDTH));
    const [backdropAnim] = useState(() => new Animated.Value(0));

    const { logout, user, updateDriver } = useAuth();
    const { unreadCount } = useNotifications();

    /*
    | The driver's photo in the circle: the copy saved at sign-in, brought up
    | to date each time the menu opens, so a photo changed on Profile shows
    | here too and the next launch starts with it. The first letter stands in
    | while there is none, or when it will not load.
    */
    const photo = user?.profilePic || null;
    const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);

    useEffect(() => {
        if (!visible) return;
        driverApi
            .getProfile()
            .then(({ data }) => {
                const fresh = data?.data;
                // An answer without the field: keep the photo shown rather than clear it.
                if (!fresh || !("profile_picture_url" in fresh)) return;
                const url = fresh.profile_picture_url || null;
                if (url !== photo) return updateDriver({ profile_pic: url });
            })
            .catch(() => {});
    }, [visible, photo, updateDriver]);

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 0,
                    useNativeDriver: true,
                    tension: 65,
                    friction: 11,
                }),
                Animated.timing(backdropAnim, {
                    toValue: 1,
                    duration: 250,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: -DRAWER_WIDTH,
                    duration: 220,
                    useNativeDriver: true,
                }),
                Animated.timing(backdropAnim, {
                    toValue: 0,
                    duration: 220,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible, slideAnim, backdropAnim]);

    /*
    | The tabs are switched with goToTab rather than pushed: this drawer also
    | opens from screens stacked above the tabs (My Equipment), where a push
    | mounted a second tab bar on top of the first.
    */
    const navItems: DrawerItem[] = [
        {
            id: "loads",
            icon: "layers-outline",
            label: "Loads",
            route: "/loads",
            onPress: () => {
                goToTab("loads");
                onClose();
            },
        },
        {
            id: "trip",
            icon: "map-outline",
            label: "My Trip",
            route: "/trip",
            onPress: () => {
                goToTab("trip");
                onClose();
            },
        },
        {
            id: "notifications",
            icon: "bell-outline",
            label: "Notifications",
            route: "/notifications",
            count: unreadCount,
            onPress: () => {
                router.navigate("/notifications" as Href);
                onClose();
            },
        },
        {
            id: "profile",
            icon: "account-outline",
            label: "Profile",
            route: "/profile",
            onPress: () => {
                goToTab("profile");
                onClose();
            },
        },
    ];

    /*
    | Shortcuts to pages that are otherwise a tap or two deep. They open over
    | whichever screen the menu came from, the same way Loads and Profile
    | open them.
    */
    const moreItems: DrawerItem[] = [
        {
            id: "upcoming",
            icon: "calendar-clock-outline",
            label: "Upcoming loads",
            tone: "grey",
            onPress: () => {
                router.push("/loads/upcoming");
                onClose();
            },
        },
        {
            id: "past",
            icon: "history",
            label: "Past loads",
            tone: "grey",
            onPress: () => {
                router.push("/loads/past");
                onClose();
            },
        },
        {
            id: "settings",
            icon: "cog-outline",
            label: "Settings",
            tone: "grey",
            onPress: () => {
                router.push("/profile/settings" as Href);
                onClose();
            },
        },
        {
            id: "help",
            icon: "help-circle-outline",
            label: "Help & Support",
            tone: "grey",
            onPress: () => {
                onClose();
                // The page waits for the menu to go: opened on top of it,
                // iOS would shut the page again as the menu closes.
                setTimeout(
                    () =>
                        openExternalLink(LINKS.support, {
                            toolbar: theme.card,
                            controls: theme.primaryButton,
                        }),
                    Platform.OS === "ios" ? 400 : 200,
                );
            },
        },
    ];

    const bottomItems: DrawerItem[] = [
        {
            id: "logout",
            icon: "logout",
            label: "Log Out",
            onPress: async () => {
                onClose();
                await logout();
            },
            destructive: true,
        },
    ];

    // Without a photo: the first letter of the driver's name, or a plain person icon.
    const initial = user?.name?.trim().charAt(0).toUpperCase() ?? "";

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent>
            {/* White status-bar icons over the menu's blue top. */}
            <StatusBar barStyle="light-content" />

            <TouchableWithoutFeedback onPress={onClose}>
                <Animated.View
                    style={[
                        StyleSheet.absoluteFill,
                        styles.backdrop,
                        { opacity: backdropAnim },
                    ]}
                />
            </TouchableWithoutFeedback>

            <Animated.View
                style={[
                    styles.drawer,
                    {
                        width: DRAWER_WIDTH,
                        backgroundColor: theme.card,
                        paddingBottom: insets.bottom + 16,
                        transform: [{ translateX: slideAnim }],
                    },
                ]}>
                {/* The blue top, like the band on the main screens: who is signed in. */}
                <View
                    style={[
                        styles.drawerHeader,
                        { backgroundColor: theme.headerBg, paddingTop: insets.top + 12 },
                    ]}>
                    <View style={styles.closeRow}>
                        <Pressable
                            onPress={onClose}
                            hitSlop={10}
                            style={({ pressed }) => [
                                styles.closeBtn,
                                { backgroundColor: theme.headerButton, opacity: pressed ? 0.7 : 1 },
                            ]}>
                            <MaterialCommunityIcons
                                name="close"
                                size={22}
                                color={theme.onHeader}
                            />
                        </Pressable>
                    </View>

                    <View
                        style={[
                            styles.avatar,
                            { backgroundColor: theme.accentTint, borderColor: theme.onHeader },
                        ]}>
                        {photo && photo !== brokenPhoto ? (
                            <Image
                                source={{ uri: photo }}
                                style={styles.avatarPhoto}
                                onError={() => setBrokenPhoto(photo)}
                                accessibilityIgnoresInvertColors
                            />
                        ) : initial ? (
                            <AppText style={{ ...styles.avatarInitial, color: theme.accentText }}>
                                {initial}
                            </AppText>
                        ) : (
                            <MaterialCommunityIcons
                                name="account"
                                size={30}
                                color={theme.accentText}
                            />
                        )}
                    </View>

                    <AppText
                        variant="h2"
                        numberOfLines={2}
                        style={{ color: theme.onHeader, marginTop: 14 }}>
                        {user?.name || "DollarTraq"}
                    </AppText>
                    <AppText
                        variant="caption"
                        numberOfLines={1}
                        style={{ color: theme.onHeaderMuted, marginTop: 2 }}>
                        {user?.carrierName || "Driver"}
                    </AppText>
                </View>

                {/*
                | Scrolls only on a phone too short for every row; Log Out
                | stays at the bottom either way.
                */}
                <ScrollView
                    style={styles.navScroll}
                    contentContainerStyle={styles.navTop}
                    showsVerticalScrollIndicator={false}
                    alwaysBounceVertical={false}>
                    <View style={styles.navSection}>
                        {navItems.map((item) => (
                            <DrawerNavItem
                                key={item.id}
                                item={item}
                                theme={theme}
                                pathname={pathname}
                            />
                        ))}
                    </View>

                    <View style={[styles.groupDivider, { backgroundColor: theme.border }]} />

                    <View style={styles.navSection}>
                        {moreItems.map((item) => (
                            <DrawerNavItem
                                key={item.id}
                                item={item}
                                theme={theme}
                                pathname={pathname}
                            />
                        ))}
                    </View>
                </ScrollView>

                <View
                    style={[
                        styles.divider,
                        { backgroundColor: theme.border },
                    ]}
                />

                <View style={styles.navSection}>
                    {bottomItems.map((item) => (
                        <DrawerNavItem
                            key={item.id}
                            item={item}
                            theme={theme}
                            pathname={pathname}
                        />
                    ))}
                </View>

                <View style={styles.brandLine}>
                    <AppText
                        variant="tiny"
                        style={{ color: theme.secondaryText, fontFamily: Fonts.semiBold }}>
                        DollarTraq
                    </AppText>
                    <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                        Driver App
                    </AppText>
                </View>
            </Animated.View>
        </Modal>
    );
}

/*
| A menu row: the icon in a tinted square, then the label. The screen you are
| on is tinted blue; the shortcuts are grey and Log Out is red.
*/
function DrawerNavItem({
    item,
    theme,
    pathname,
}: {
    item: DrawerItem;
    theme: any;
    pathname: string;
}) {
    const isActive = !!item.route && pathname === item.route;
    const color = item.destructive ? theme.dangerText : isActive ? theme.accentText : theme.text;
    const count = item.count ?? 0;

    return (
        <Pressable
            onPress={item.onPress}
            style={({ pressed }) => [
                styles.navItem,
                isActive && { backgroundColor: theme.accentTint },
                !isActive && pressed && { backgroundColor: theme.cardSecondary },
            ]}>
            <IconBadge
                icon={item.icon}
                tone={item.destructive ? "red" : item.tone ?? "brand"}
                size="md"
                // On the blue-tinted row the square goes white, so it still shows.
                style={isActive ? { backgroundColor: theme.card } : undefined}
            />
            <AppText
                variant="title"
                numberOfLines={1}
                style={{
                    color,
                    flex: 1,
                    fontSize: 16,
                    fontFamily: isActive ? Fonts.bold : Fonts.semiBold,
                }}>
                {item.label}
            </AppText>
            {count > 0 && (
                <View style={[styles.countBadge, { backgroundColor: theme.err }]}>
                    <AppText variant="tiny" style={{ ...styles.countText, color: theme.textCommon }}>
                        {count > 99 ? "99+" : String(count)}
                    </AppText>
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    /* Dims the screen behind the menu; it fades in with backdropAnim. */
    backdrop: {
        backgroundColor: "rgba(15,27,51,0.45)",
    },
    /* A white panel with a rounded outer edge. */
    drawer: {
        position: "absolute",
        left: 0,
        top: 0,
        bottom: 0,
        borderTopRightRadius: Radius.sheet,
        borderBottomRightRadius: Radius.sheet,
        overflow: "hidden",
    },
    drawerHeader: {
        paddingHorizontal: 20,
        paddingBottom: 22,
    },
    closeRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
    },
    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: Radius.pill,
        justifyContent: "center",
        alignItems: "center",
    },
    avatar: {
        width: 64,
        height: 64,
        borderRadius: Radius.pill,
        borderWidth: 3,
        justifyContent: "center",
        alignItems: "center",
    },
    /* The photo fills the circle inside its 3-point white ring: 64 less 3 a side. */
    avatarPhoto: {
        width: 58,
        height: 58,
        borderRadius: 29,
    },
    avatarInitial: {
        fontFamily: Fonts.bold,
        fontSize: 26,
        lineHeight: 32,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        marginHorizontal: 20,
        marginBottom: 8,
    },
    /* Between the main screens and the shortcuts. */
    groupDivider: {
        height: StyleSheet.hairlineWidth,
        marginHorizontal: 20,
        marginVertical: 8,
    },
    navScroll: {
        flex: 1,
    },
    navSection: {
        paddingHorizontal: 10,
        gap: 2,
    },
    navTop: {
        paddingTop: 12,
        paddingBottom: 8,
    },
    navItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingHorizontal: 10,
        height: 50,
        borderRadius: Radius.md,
    },
    countBadge: {
        minWidth: 24,
        height: 24,
        paddingHorizontal: 7,
        borderRadius: Radius.pill,
        justifyContent: "center",
        alignItems: "center",
    },
    countText: {
        fontFamily: Fonts.bold,
        fontSize: 12,
        lineHeight: 15,
        includeFontPadding: false,
    },
    brandLine: {
        flexDirection: "row",
        gap: 4,
        paddingHorizontal: 20,
        paddingTop: 12,
    },
});
