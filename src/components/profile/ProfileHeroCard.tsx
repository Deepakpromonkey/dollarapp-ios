import AppText from "@/components/AppText";
import { Fonts } from "@/constants/fonts";
import { Radius, type AppTheme } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { livenessBadge, type LivenessState } from "@/utils/liveness";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image, Pressable, StyleSheet, View, ActivityIndicator } from "react-native";

interface ProfileHeroCardProps {
    name: string;
    role: string;
    company: string;
    email?: string;
    phone?: string;
    designation?: string | null;
    avatarUri?: string;
    /** The identity check, from utils/liveness resolveLiveness. Null shows no badge. */
    liveness?: LivenessState | null;
    /** Start or re-check the identity check. The verified badge ignores taps. */
    onLivenessPress?: () => void;
    /** An identity check is starting or being re-checked. */
    livenessBusy?: boolean;
    isUploading?: boolean;
    onEditAvatar?: () => void;
    onAvatarPress?: () => void;
}

const AVATAR = 76;
/* The white ring around the photo. */
const RING = 3;

/**
 * The colors of the identity-check chip, from the theme so they read in dark
 * mode too. The label, icon and whether a tap does anything still come from
 * utils/liveness.
 */
export function livenessChipColors(
    state: LivenessState,
    theme: AppTheme,
): { color: string; bg: string } {
    switch (state) {
        case "approved":
            return { color: theme.successText, bg: theme.successTint };
        // Not finished yet, so amber like a warning: only a passed check is green.
        case "in_review":
        case "unverified":
            return { color: theme.warningText, bg: theme.warningTint };
        case "declined":
            return { color: theme.dangerText, bg: theme.dangerTint };
    }
}

/*
| Who is signed in, on the Profile tab's blue band: the photo in a white ring
| (tap to view, the small camera button to change it), the name in white,
| the role and carrier, the contact lines, and the ID-check chip.
*/
export default function ProfileHeroCard({
    name,
    role,
    company,
    email,
    phone,
    designation,
    avatarUri,
    liveness = null,
    onLivenessPress,
    livenessBusy = false,
    isUploading = false,
    onEditAvatar,
    onAvatarPress,
}: ProfileHeroCardProps) {
    const theme = useAppTheme();
    // The label, icon and tap rule from utils/liveness; the colors from the theme.
    const badge = liveness
        ? { ...livenessBadge(liveness, theme.primaryButton), ...livenessChipColors(liveness, theme) }
        : null;
    const badgeTappable = !!badge?.actionable && !!onLivenessPress && !livenessBusy;
    // What follows the role: the designation when there is one, else the carrier.
    const affiliation = designation || company;

    return (
        <View style={styles.hero}>
            <View style={styles.avatarWrapper}>
                <Pressable onPress={onAvatarPress} disabled={isUploading}>
                    <View style={[styles.ring, { borderColor: theme.onHeader }]}>
                        {avatarUri ? (
                            <Image
                                source={{ uri: avatarUri }}
                                style={[styles.avatar, { backgroundColor: theme.accentTint }]}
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
                                        fontSize: 30,
                                        fontFamily: Fonts.bold,
                                        color: theme.accentText,
                                    }}>
                                    {name.charAt(0).toUpperCase()}
                                </AppText>
                            </View>
                        )}
                    </View>
                </Pressable>

                {isUploading && (
                    <View style={styles.loadingOverlay}>
                        {/* White over the photo, in both themes. */}
                        <ActivityIndicator color="#FFFFFF" size="small" />
                    </View>
                )}

                <Pressable
                    onPress={onEditAvatar}
                    disabled={isUploading}
                    style={({ pressed }) => [
                        styles.cameraBtn,
                        {
                            backgroundColor: theme.primaryButton,
                            borderColor: theme.onHeader,
                            opacity: pressed || isUploading ? 0.7 : 1,
                        },
                    ]}>
                    <MaterialCommunityIcons
                        name="camera"
                        size={14}
                        color={theme.onPrimary}
                    />
                </Pressable>
            </View>

            <View style={styles.info}>
                <AppText variant="h2" style={{ color: theme.onHeader }} numberOfLines={2}>
                    {name}
                </AppText>

                {/* The role in a small see-through pill, the carrier beside it. */}
                <View style={styles.roleRow}>
                    <View style={[styles.rolePill, { backgroundColor: theme.headerButton }]}>
                        <AppText style={{ ...styles.roleText, color: theme.onHeader }}>
                            {role}
                        </AppText>
                    </View>
                    {affiliation ? (
                        <AppText
                            variant="caption"
                            numberOfLines={1}
                            style={{ color: theme.onHeaderMuted, flexShrink: 1 }}>
                            {affiliation}
                        </AppText>
                    ) : null}
                </View>

                {email || phone ? (
                    <View style={styles.contactInfo}>
                        {email ? (
                            <View style={styles.contactRow}>
                                <MaterialCommunityIcons
                                    name="email-outline"
                                    size={14}
                                    color={theme.onHeaderMuted}
                                />
                                <AppText
                                    variant="caption"
                                    numberOfLines={1}
                                    style={{ color: theme.onHeaderMuted, flexShrink: 1 }}>
                                    {email}
                                </AppText>
                            </View>
                        ) : null}
                        {phone ? (
                            <View style={styles.contactRow}>
                                <MaterialCommunityIcons
                                    name="phone-outline"
                                    size={14}
                                    color={theme.onHeaderMuted}
                                />
                                <AppText
                                    variant="caption"
                                    numberOfLines={1}
                                    style={{ color: theme.onHeaderMuted, flexShrink: 1 }}>
                                    {phone}
                                </AppText>
                            </View>
                        ) : null}
                    </View>
                ) : null}

                {badge && (
                    <Pressable
                        onPress={onLivenessPress}
                        disabled={!badgeTappable}
                        accessibilityRole={badge.actionable ? "button" : "text"}
                        accessibilityState={{ busy: livenessBusy }}
                        hitSlop={6}
                        style={({ pressed }) => [
                            styles.livenessBadge,
                            {
                                backgroundColor: badge.bg,
                                opacity: pressed && badgeTappable ? 0.7 : 1,
                            },
                        ]}>
                        {livenessBusy ? (
                            <ActivityIndicator size={14} color={badge.color} />
                        ) : (
                            <MaterialCommunityIcons
                                name={badge.icon}
                                size={15}
                                color={badge.color}
                            />
                        )}
                        <AppText style={{ ...styles.badgeText, color: badge.color }}>
                            {badge.label}
                        </AppText>
                        {badge.actionable && !livenessBusy && (
                            <MaterialCommunityIcons
                                name="chevron-right"
                                size={15}
                                color={badge.color}
                            />
                        )}
                    </Pressable>
                )}
            </View>
        </View>
    );
}

const RING_SIZE = AVATAR + RING * 2;

const styles = StyleSheet.create({
    hero: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        paddingHorizontal: 20,
        paddingTop: 6,
        paddingBottom: 6,
    },
    info: {
        flex: 1,
        minWidth: 0,
    },
    avatarWrapper: {
        position: "relative",
    },
    ring: {
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: RING_SIZE / 2,
        borderWidth: RING,
        justifyContent: "center",
        alignItems: "center",
    },
    avatar: {
        width: AVATAR,
        height: AVATAR,
        borderRadius: AVATAR / 2,
    },
    avatarPlaceholder: {
        justifyContent: "center",
        alignItems: "center",
    },
    /* Over the photo inside the ring. */
    loadingOverlay: {
        position: "absolute",
        top: RING,
        left: RING,
        width: AVATAR,
        height: AVATAR,
        backgroundColor: "rgba(0,0,0,0.4)",
        borderRadius: AVATAR / 2,
        justifyContent: "center",
        alignItems: "center",
        zIndex: 10,
    },
    cameraBtn: {
        position: "absolute",
        bottom: -2,
        right: -2,
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: 2,
        justifyContent: "center",
        alignItems: "center",
        zIndex: 11,
    },
    roleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 6,
    },
    rolePill: {
        paddingHorizontal: 9,
        paddingVertical: 2,
        borderRadius: Radius.pill,
    },
    roleText: {
        fontFamily: Fonts.semiBold,
        fontSize: 12,
        lineHeight: 17,
    },
    contactInfo: {
        marginTop: 6,
        gap: 2,
    },
    contactRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    livenessBadge: {
        marginTop: 10,
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: Radius.pill,
    },
    badgeText: {
        fontFamily: Fonts.semiBold,
        fontSize: 13,
        lineHeight: 17,
    },
});
