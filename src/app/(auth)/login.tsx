import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import HeroHeader from "@/components/ui/HeroHeader";
import { Palette, Radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
    Image,
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// 🚨 NEW: Import OneSignal
import { OneSignal } from 'react-native-onesignal';

/** How far the white card reaches up onto the blue band. */
const BAND_OVERLAP = 40;

/*
| The app icon in a white circle on the blue band, in a faint see-through
| ring. The icon has a white margin around its blue disc; the image is drawn
| larger than the circle so the circle trims most of that margin.
*/
function AppIconBadge() {
    const theme = useAppTheme();
    return (
        <View style={[styles.iconHalo, { backgroundColor: theme.headerButton }]}>
            <View style={[styles.iconCircle, { backgroundColor: Palette.white }]}>
                <Image
                    source={require("@/assets/images/icon.png")}
                    resizeMode="cover"
                    accessibilityLabel="DollarTraq"
                    style={styles.iconImage}
                />
            </View>
        </View>
    );
}

export default function LoginScreen() {
    const theme = useAppTheme();
    const { login, isSubmitting, error, clearError } = useAuth();
    const insets = useSafeAreaInsets();
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const passwordRef = useRef<TextInput>(null);

    const handleLogin = async () => {
        if (!email.trim() || !password.trim()) return;
        clearError();
        try {
            // 🚨 SAFETY NET: Wrap OneSignal in a try/catch so it never breaks login
            let pushSubscriptionId = null;
            try {
                pushSubscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
            } catch (oneSignalErr) {
                console.warn("Could not get OneSignal Token:", oneSignalErr);
            }

            await login({
                email: email.trim().toLowerCase(),
                password,
                device_token: pushSubscriptionId
            });

        } catch (err) {
            console.error("Login error:", err);
        }
    };

    const handleOTPLogin = () => {
        router.push("/(auth)/login-otp" as any);
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <KeyboardAwareScrollView
                enableOnAndroid
                extraScrollHeight={20}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentContainerStyle={[
                    styles.scroll,
                    {
                        backgroundColor: theme.background,
                        paddingBottom: Math.max(insets.bottom + 24, 40),
                    },
                ]}>
                {/*
                  The blue band: the round app icon, then the welcome in white.
                  It stands in for the blue wordmark, which would vanish on blue.
                */}
                <HeroHeader overlap={BAND_OVERLAP}>
                    <View style={styles.brand}>
                        <AppIconBadge />
                        <AppText
                            variant="display"
                            style={[styles.heading, { color: theme.onHeader }]}>
                            Welcome to DollarTraq
                        </AppText>
                        <AppText
                            variant="body"
                            style={[styles.subheading, { color: theme.onHeaderMuted }]}>
                            Log in to see your loads and trips.
                        </AppText>
                    </View>
                </HeroHeader>

                {/* The white card sitting half on the band, holding the form. */}
                <Card style={styles.card} padding={20}>
                    {error ? (
                        <View
                            style={[
                                styles.errorBox,
                                { backgroundColor: theme.dangerTint },
                            ]}>
                            <MaterialCommunityIcons
                                name="alert-circle"
                                size={18}
                                color={theme.dangerText}
                            />
                            <AppText
                                variant="caption"
                                color="dangerText"
                                style={styles.errorText}>
                                {error}
                            </AppText>
                        </View>
                    ) : null}

                    <AppInput
                        label="Email address"
                        placeholder="Enter your email"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoComplete="email"
                        returnKeyType="next"
                        blurOnSubmit={false}
                        onSubmitEditing={() => passwordRef.current?.focus()}
                        value={email}
                        onChangeText={(v) => {
                            setEmail(v);
                            clearError();
                        }}
                        containerStyle={styles.field}
                    />

                    <AppInput
                        ref={passwordRef}
                        label="Security password"
                        placeholder="Enter your password"
                        secureTextEntry={!showPassword}
                        autoComplete="password"
                        returnKeyType="done"
                        onSubmitEditing={handleLogin}
                        value={password}
                        onChangeText={(v) => {
                            setPassword(v);
                            clearError();
                        }}
                        containerStyle={styles.field}
                        rightIcon={
                            <Pressable
                                onPress={() => setShowPassword((v) => !v)}
                                hitSlop={10}>
                                <AppText variant="label" color="accentText">
                                    {showPassword ? "Hide" : "Show"}
                                </AppText>
                            </Pressable>
                        }
                    />

                    <View style={styles.optionsRow}>
                        <Pressable
                            style={styles.checkboxContainer}
                            onPress={() => setRememberMe(!rememberMe)}
                            hitSlop={8}>
                            <View
                                style={[
                                    styles.checkbox,
                                    rememberMe
                                        ? {
                                              backgroundColor: theme.primaryButton,
                                              borderColor: theme.primaryButton,
                                          }
                                        : {
                                              backgroundColor: theme.card,
                                              borderColor: theme.secondaryText,
                                          },
                                ]}>
                                {rememberMe ? (
                                    <MaterialCommunityIcons
                                        name="check"
                                        size={15}
                                        color={theme.onPrimary}
                                    />
                                ) : null}
                            </View>
                            <AppText variant="label1" color="text">
                                Remember me
                            </AppText>
                        </Pressable>

                        <Pressable
                            hitSlop={8}
                            onPress={() =>
                                router.push(
                                    "/(auth)/forgot-password" as any,
                                )
                            }>
                            <AppText variant="label" color="accentText">
                                Forgot password?
                            </AppText>
                        </Pressable>
                    </View>

                    <AppButton
                        title="Login to account"
                        onPress={handleLogin}
                        loading={isSubmitting}
                    />

                    <View style={styles.orRow}>
                        <View
                            style={[styles.orLine, { backgroundColor: theme.border }]}
                        />
                        <AppText variant="caption" color="secondaryText">
                            or
                        </AppText>
                        <View
                            style={[styles.orLine, { backgroundColor: theme.border }]}
                        />
                    </View>

                    {/* The second way in: the light blue secondary button. */}
                    <AppButton
                        title="Login with OTP"
                        variant="secondary"
                        icon="cellphone-message"
                        onPress={handleOTPLogin}
                        disabled={isSubmitting}
                    />
                </Card>

                <View style={styles.spacer} />

                <View style={styles.signupRow}>
                    <AppText variant="label1" color="secondaryText">
                        Don&apos;t have an account?{" "}
                    </AppText>
                    <Link href={"/(auth)/signup" as any} asChild>
                        <Pressable hitSlop={8}>
                            <AppText variant="label" color="accentText">
                                Sign up
                            </AppText>
                        </Pressable>
                    </Link>
                </View>
            </KeyboardAwareScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scroll: {
        flexGrow: 1,
    },
    brand: {
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    iconHalo: {
        width: 86,
        height: 86,
        borderRadius: 43,
        alignItems: "center",
        justifyContent: "center",
    },
    iconCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        overflow: "hidden",
    },
    iconImage: {
        position: "absolute",
        top: -14,
        left: -14,
        width: 100,
        height: 100,
    },
    heading: {
        marginTop: 18,
    },
    subheading: {
        marginTop: 4,
    },
    card: {
        marginHorizontal: 16,
        marginTop: -BAND_OVERLAP,
    },
    errorBox: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        borderRadius: Radius.sm,
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 16,
    },
    errorText: {
        flex: 1,
    },
    field: {
        marginBottom: 16,
    },
    optionsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 20,
    },
    checkboxContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 1.5,
        justifyContent: "center",
        alignItems: "center",
    },
    orRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginVertical: 16,
    },
    orLine: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
    },
    spacer: {
        flex: 1,
        minHeight: 28,
    },
    signupRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 20,
    },
});
