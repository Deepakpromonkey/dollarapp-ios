import AppText from "@/components/AppText";
import NavHeader from "@/components/NavHeader";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SettingsScreen() {
    const theme = useAppTheme();
    const { colorMode, setColorMode, isDark } = useThemeContext();

    return (
        <SafeAreaView
            edges={["top"]}
            style={[styles.screen, { backgroundColor: theme.background }]}>
            <View style={[styles.inner, { backgroundColor: theme.background }]}>
                <NavHeader title="Settings" />

                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}>

                    {/* Appearance */}
                    <AppText
                        variant="h3"
                        style={{ ...styles.sectionTitle, color: theme.text }}>
                        Appearance
                    </AppText>

                    <Card>
                        <View style={styles.cardHeader}>
                            <IconBadge
                                icon={
                                    colorMode === "system"
                                        ? "theme-light-dark"
                                        : isDark
                                        ? "weather-night"
                                        : "white-balance-sunny"
                                }
                                tone="brand"
                                size="md"
                            />
                            <View style={{ flex: 1 }}>
                                <AppText
                                    variant="label"
                                    style={{
                                        color: theme.text,
                                        fontSize: 16,
                                    }}>
                                    Theme
                                </AppText>
                                <AppText
                                    variant="caption"
                                    style={{
                                        color: theme.secondaryText,
                                        marginTop: 2,
                                    }}>
                                    {colorMode === "system"
                                        ? "Following system"
                                        : colorMode === "dark"
                                        ? "Dark theme"
                                        : "Light theme"}
                                </AppText>
                            </View>
                        </View>

                        {/* 3-way segment: a grey track, the picked option filled brand blue. */}
                        <View
                            style={[
                                styles.segmentContainer,
                                { backgroundColor: theme.cardSecondary },
                            ]}>
                            {(
                                [
                                    {
                                        key: "light",
                                        icon: "white-balance-sunny",
                                        label: "Light",
                                    },
                                    {
                                        key: "system",
                                        icon: "theme-light-dark",
                                        label: "System",
                                    },
                                    {
                                        key: "dark",
                                        icon: "weather-night",
                                        label: "Dark",
                                    },
                                ] as const
                            ).map((option) => {
                                const isActive = colorMode === option.key;
                                return (
                                    <Pressable
                                        key={option.key}
                                        onPress={() =>
                                            setColorMode(option.key)
                                        }
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: isActive }}
                                        style={({ pressed }) => [
                                            styles.segmentOption,
                                            isActive && {
                                                backgroundColor: theme.primaryButton,
                                            },
                                            !isActive && pressed && { opacity: 0.7 },
                                        ]}>
                                        <MaterialCommunityIcons
                                            name={option.icon}
                                            size={18}
                                            color={
                                                isActive
                                                    ? theme.onPrimary
                                                    : theme.secondaryText
                                            }
                                        />
                                        <AppText
                                            variant="label"
                                            style={{
                                                color: isActive
                                                    ? theme.onPrimary
                                                    : theme.secondaryText,
                                                fontFamily: isActive
                                                    ? Fonts.bold
                                                    : Fonts.medium,
                                                fontSize: 14,
                                            }}>
                                            {option.label}
                                        </AppText>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </Card>

                </ScrollView>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    inner: { flex: 1 },
    content: {
        paddingHorizontal: 16,
        paddingTop: 4,
        paddingBottom: 32,
    },
    sectionTitle: {
        marginTop: 8,
        marginBottom: 10,
    },
    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 48,
    },
    /* A grey track; the picked option is filled in. */
    segmentContainer: {
        flexDirection: "row",
        borderRadius: Radius.sm,
        padding: 4,
        gap: 4,
        marginTop: 16,
    },
    segmentOption: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        height: 46,
        borderRadius: Radius.xs,
        gap: 6,
    },
});
