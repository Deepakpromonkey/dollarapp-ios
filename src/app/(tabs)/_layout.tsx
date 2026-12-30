import { Fonts } from "@/constants/fonts";
import { FooterShadow, Radius } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Pressable, StyleSheet, View, type ColorValue } from "react-native";

type IconName = keyof typeof Ionicons.glyphMap;

/** The tab's icon; when selected it sits in a light blue pill. */
function TabIcon({
    on,
    off,
    size = 23,
    color,
    focused,
}: {
    on: IconName;
    off: IconName;
    size?: number;
    color: ColorValue;
    focused: boolean;
}) {
    const theme = useAppTheme();

    return (
        <View style={[styles.iconPill, focused && { backgroundColor: theme.accentTint }]}>
            <Ionicons name={focused ? on : off} size={size} color={color} />
        </View>
    );
}

/*
| A white bottom bar with a soft shadow above it. The selected tab is brand
| blue, its icon sitting in a light blue pill; the others are grey.
*/
export default function TabLayout() {
    const theme = useAppTheme();
    const { isDark } = useThemeContext();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: true,
                tabBarActiveTintColor: theme.primaryButton,
                tabBarInactiveTintColor: theme.tabInactive,
                tabBarLabelStyle: styles.label,
                tabBarStyle: {
                    backgroundColor: theme.card,
                    borderTopColor: isDark ? theme.border : "transparent",
                    borderTopWidth: isDark ? StyleSheet.hairlineWidth : 0,
                    ...(isDark ? { elevation: 0, shadowOpacity: 0 } : FooterShadow),
                },
                tabBarItemStyle: styles.item,

                tabBarButton: ({
                    children,
                    onPress,
                    onLongPress,
                    style,
                    accessibilityState,
                }) => (
                    <Pressable
                        onPress={onPress}
                        onLongPress={onLongPress}
                        accessibilityState={accessibilityState}
                        android_ripple={null}
                        style={style as any}>
                        {children}
                    </Pressable>
                ),
            }}>
            <Tabs.Screen
                name="trip"
                options={{
                    title: "My Trip",
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon on="navigate" off="navigate-outline" color={color} focused={focused} />
                    ),
                }}
            />

            <Tabs.Screen
                name="loads"
                options={{
                    title: "Loads",
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon on="cube" off="cube-outline" color={color} focused={focused} />
                    ),
                }}
            />

            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon on="person" off="person-outline" size={22} color={color} focused={focused} />
                    ),
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    label: {
        fontFamily: Fonts.semiBold,
        fontSize: 11.5,
        marginTop: 3,
    },
    item: {
        paddingTop: 6,
    },
    iconPill: {
        width: 56,
        height: 30,
        borderRadius: Radius.pill,
        alignItems: "center",
        justifyContent: "center",
    },
});
