import AppText from "@/components/AppText";
import NavHeader from "@/components/NavHeader";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useDriverProfile } from "@/hooks/useDriverProfile";
import { useRefreshOnFocusAndForeground } from "@/hooks/useRefreshOnFocusAndForeground";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface InfoRowProps {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    label: string;
    value: string | null | undefined;
    /** The hairline under the row, starting after the icon. Off on the list's last row. */
    divider?: boolean;
}

/* One detail in the card: the icon in a small tinted square, a grey label over the value. */
function InfoRow({ icon, label, value, divider = true }: InfoRowProps) {
    const theme = useAppTheme();
    return (
        <>
            <View style={styles.row}>
                <IconBadge icon={icon} tone="brand" size="sm" />
                <View style={styles.rowContent}>
                    <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                        {label}
                    </AppText>
                    <AppText
                        variant="label"
                        style={{ fontSize: 16, color: value ? theme.text : theme.secondaryText }}>
                        {value ?? "—"}
                    </AppText>
                </View>
            </View>
            {divider ? (
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
            ) : null}
        </>
    );
}

export default function PersonalInfoScreen() {
    const theme = useAppTheme();
    const { profile, isLoading, refetch } = useDriverProfile();
    useRefreshOnFocusAndForeground(refetch);

    const fullName = profile
        ? `${profile.first_name} ${profile.last_name}`.trim()
        : null;

    // app_drivers has no role system — everyone signing in here is a driver.
    const role = profile ? "Driver" : null;

    return (
        <SafeAreaView
            edges={["top"]}
            style={[styles.screen, { backgroundColor: theme.background }]}>
            <View style={[styles.inner, { backgroundColor: theme.background }]}>
                <NavHeader title="Personal Info" />

                {isLoading ? (
                    <View style={styles.loader}>
                        <ActivityIndicator
                            size="large"
                            color={theme.primaryButton}
                        />
                    </View>
                ) : (
                    <ScrollView
                        contentContainerStyle={styles.content}
                        showsVerticalScrollIndicator={false}>
                        {/* Who this is: the photo, the name and the role, in one card. */}
                        <Card style={styles.summary}>
                            <View style={[styles.avatarRing, { borderColor: theme.accentTint }]}>
                                {profile?.profile_picture_url ? (
                                    <Image
                                        source={{ uri: profile.profile_picture_url }}
                                        style={[styles.avatar, { backgroundColor: theme.cardSecondary }]}
                                    />
                                ) : (
                                    <View
                                        style={[
                                            styles.avatar,
                                            styles.avatarPlaceholder,
                                            { backgroundColor: theme.accentTint },
                                        ]}>
                                        <AppText
                                            style={{
                                                fontSize: 34,
                                                fontFamily: Fonts.bold,
                                                color: theme.accentText,
                                            }}>
                                            {profile?.first_name
                                                ?.charAt(0)
                                                .toUpperCase() ?? "?"}
                                        </AppText>
                                    </View>
                                )}
                            </View>
                            <AppText
                                variant="h2"
                                style={{ color: theme.text, marginTop: 14, textAlign: "center" }}>
                                {fullName ?? "—"}
                            </AppText>
                            {role ? (
                                <Chip label={role} tone="brand" icon="steering" style={styles.roleChip} />
                            ) : null}
                        </Card>

                        {/* The details, one card of info lines. */}
                        <AppText
                            variant="h3"
                            style={{ ...styles.sectionTitle, color: theme.text }}>
                            Basic details
                        </AppText>

                        <Card padding={0}>
                            <InfoRow
                                icon="account-outline"
                                label="Name"
                                value={`${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim()}
                            />

                            <InfoRow
                                icon="email-outline"
                                label="Email"
                                value={profile?.email}
                            />
                            <InfoRow
                                icon="phone-outline"
                                label="Phone"
                                value={profile?.phone}
                                divider={false}
                            />
                        </Card>
                    </ScrollView>
                )}
            </View>
        </SafeAreaView>
    );
}

const AVATAR = 92;
const RING = 4;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    inner: { flex: 1 },
    loader: { flex: 1, justifyContent: "center", alignItems: "center" },
    content: {
        paddingHorizontal: 16,
        paddingTop: 4,
        paddingBottom: 32,
    },
    summary: {
        alignItems: "center",
        paddingVertical: 24,
    },
    avatarRing: {
        width: AVATAR + RING * 2,
        height: AVATAR + RING * 2,
        borderRadius: Radius.pill,
        borderWidth: RING,
        justifyContent: "center",
        alignItems: "center",
    },
    avatar: {
        width: AVATAR,
        height: AVATAR,
        borderRadius: Radius.pill,
    },
    avatarPlaceholder: {
        justifyContent: "center",
        alignItems: "center",
    },
    roleChip: {
        alignSelf: "center",
        marginTop: 8,
    },
    sectionTitle: {
        marginTop: 20,
        marginBottom: 10,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 64,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    rowContent: {
        flex: 1,
        gap: 2,
    },
    /* Card edge (16) + icon square (32) + gap (12): the hairline starts under the text. */
    divider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 60,
    },
});
