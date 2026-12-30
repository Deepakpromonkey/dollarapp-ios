import { OneSignal } from 'react-native-onesignal';
import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import CountryPicker, { Country, DEFAULT_COUNTRY } from "@/components/CountryPicker";
import OtpInput from "@/components/signup/OtpInput";
import Card from "@/components/ui/Card";
import HeroHeader from "@/components/ui/HeroHeader";
import { Fonts } from "@/constants/fonts";
import { Palette, Radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { authApi } from "@/lib/api";
import MaterialCommunityIcons from "@expo/vector-icons/build/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const OTP_LENGTH = 6;
const RESEND_TIMEOUT = 30;

function stripDigits(val: string): string {
    return val.replace(/\D/g, "");
}

/** A red-tinted note under the heading, for a failed send or a wrong code. */
function ErrorBanner({ message }: { message: string }) {
    const theme = useAppTheme();
    return (
        <View style={[styles.errorBox, { backgroundColor: theme.dangerTint }]}>
            <MaterialCommunityIcons
                name="alert-circle"
                size={18}
                color={theme.dangerText}
            />
            <AppText variant="caption" color="dangerText" style={styles.errorText}>
                {message}
            </AppText>
        </View>
    );
}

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

export default function LoginOTPScreen() {
    const theme = useAppTheme();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { loginOtp, isSubmitting } = useAuth();

    const [step, setStep] = useState<1 | 2>(1);
    const [selectedCountry, setSelectedCountry] = useState<Country>(
        DEFAULT_COUNTRY,
    );
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
    const [loading, setLoading] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [resendTimer, setResendTimer] = useState(0);
    const [pickerVisible, setPickerVisible] = useState(false);

    useEffect(() => {
        if (resendTimer <= 0) return;
        const id = setInterval(() => setResendTimer((t) => t - 1), 1000);
        return () => clearInterval(id);
    }, [resendTimer]);

    const digits = stripDigits(phone);
    const maxLen = Math.max(...selectedCountry.digitLengths);
    const minLen = Math.min(...selectedCountry.digitLengths);
    const isPhoneValid = digits.length >= minLen && digits.length <= maxLen;

    const contact = `${selectedCountry.dialCode}${digits}`;

    const handleSendOTP = async () => {
        if (!isPhoneValid) return;
        setLoading(true);
        setErrorMsg(null);
        try {
            await authApi.sendLoginOtp(contact);
            setStep(2);
            setResendTimer(RESEND_TIMEOUT);
        } catch (err: any) {
            setErrorMsg(err?.message ?? "Failed to send OTP. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (resendTimer > 0) return;
        setOtp(Array(OTP_LENGTH).fill(""));
        setErrorMsg(null);
        setLoading(true);
        try {
            await authApi.sendLoginOtp(contact);
            setResendTimer(RESEND_TIMEOUT);
        } catch (err: any) {
            setErrorMsg(err?.message ?? "Failed to resend OTP.");
        } finally {
            setLoading(false);
        }
    };

   const handleVerify = async () => {
        const code = otp.join("");
        if (code.length < OTP_LENGTH) {
            setHasError(true);
            setTimeout(() => setHasError(false), 600);
            return;
        }
        setErrorMsg(null);
        try {
            // 👇 Grab the OneSignal Token safely
            let pushSubscriptionId = null;
            try {
                pushSubscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
            } catch (oneSignalErr) {
                console.warn("Could not get OneSignal Token:", oneSignalErr);
            }

            // 👇 Pass the token into your login function!
            await loginOtp(contact, code, pushSubscriptionId); 
            
        } catch (err: any) {
            setHasError(true);
            setErrorMsg(err?.message ?? "Invalid OTP. Please try again.");
            setTimeout(() => setHasError(false), 600);
        }
    };

    const otpFilled = otp.every((d) => d !== "");
    const isBusy = loading || isSubmitting;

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
                {/* The blue band: the round app icon, then this step's heading in white. */}
                <HeroHeader overlap={BAND_OVERLAP}>
                    <View style={styles.brand}>
                        <AppIconBadge />
                        {step === 1 ? (
                            <>
                                <AppText
                                    variant="display"
                                    style={[styles.heading, { color: theme.onHeader }]}>
                                    Login with OTP
                                </AppText>
                                <AppText
                                    variant="body"
                                    style={[
                                        styles.subheading,
                                        { color: theme.onHeaderMuted },
                                    ]}>
                                    We&apos;ll send a one-time password to your mobile
                                    number.
                                </AppText>
                            </>
                        ) : (
                            <>
                                <AppText
                                    variant="display"
                                    style={[styles.heading, { color: theme.onHeader }]}>
                                    Enter OTP
                                </AppText>
                                <AppText
                                    variant="body"
                                    style={[
                                        styles.subheading,
                                        { color: theme.onHeaderMuted },
                                    ]}>
                                    A {OTP_LENGTH}-digit code was sent to{"\n"}
                                    <AppText
                                        variant="body"
                                        style={[styles.strong, { color: theme.onHeader }]}>
                                        {contact}
                                    </AppText>
                                </AppText>
                            </>
                        )}
                    </View>
                </HeroHeader>

                {/* The white card sitting half on the band, holding this step's form. */}
                <Card style={styles.card} padding={20}>
                    {step === 1 ? (
                        <>
                            {errorMsg ? <ErrorBanner message={errorMsg} /> : null}

                            <AppInput
                                label="Phone number"
                                placeholder="Enter phone number"
                                keyboardType="phone-pad"
                                autoComplete="tel"
                                returnKeyType="done"
                                maxLength={maxLen}
                                onSubmitEditing={handleSendOTP}
                                value={phone}
                                onChangeText={(t) => {
                                    const raw = stripDigits(t);
                                    if (raw.length <= maxLen) setPhone(raw);
                                    setErrorMsg(null);
                                }}
                                containerStyle={styles.field}
                                leftIcon={
                                    <View style={styles.countryRow}>
                                        <Pressable
                                            style={styles.countryPickerTrigger}
                                            onPress={() =>
                                                setPickerVisible(true)
                                            }
                                            hitSlop={8}>
                                            <AppText style={styles.flag}>
                                                {selectedCountry.flag}
                                            </AppText>
                                            <AppText
                                                variant="label"
                                                style={styles.dialCode}>
                                                {selectedCountry.dialCode}
                                            </AppText>
                                            <MaterialCommunityIcons
                                                name="chevron-down"
                                                size={18}
                                                color={theme.secondaryText}
                                            />
                                        </Pressable>
                                        <View
                                            style={[
                                                styles.divider,
                                                { backgroundColor: theme.border },
                                            ]}
                                        />
                                    </View>
                                }
                            />

                            <AppButton
                                title="Send OTP"
                                onPress={handleSendOTP}
                                loading={isBusy}
                                disabled={!isPhoneValid || isBusy}
                            />
                        </>
                    ) : (
                        <>
                            {errorMsg ? <ErrorBanner message={errorMsg} /> : null}

                            <View style={styles.otpWrapper}>
                                <OtpInput
                                    value={otp}
                                    onChange={(v) => {
                                        setOtp(v);
                                        setHasError(false);
                                        setErrorMsg(null);
                                    }}
                                    hasError={hasError}
                                    autoFocus
                                />
                            </View>

                            <View style={styles.resendRow}>
                                <AppText variant="label1" color="secondaryText">
                                    Didn&apos;t receive the code?{" "}
                                </AppText>
                                {/* A small pill: blue once a new code can be sent. */}
                                <Pressable
                                    onPress={handleResend}
                                    disabled={resendTimer > 0 || isBusy}
                                    hitSlop={8}
                                    style={({ pressed }) => [
                                        styles.resendPill,
                                        {
                                            backgroundColor:
                                                resendTimer > 0
                                                    ? theme.cardSecondary
                                                    : theme.accentTint,
                                            opacity: pressed ? 0.7 : 1,
                                        },
                                    ]}>
                                    <AppText
                                        variant="caption"
                                        color={
                                            resendTimer > 0
                                                ? "secondaryText"
                                                : "accentText"
                                        }
                                        style={styles.resendText}>
                                        {resendTimer > 0
                                            ? `Resend in ${resendTimer}s`
                                            : "Resend"}
                                    </AppText>
                                </Pressable>
                            </View>

                            <AppButton
                                title="Verify & login"
                                onPress={handleVerify}
                                loading={isBusy}
                                disabled={!otpFilled || isBusy}
                            />
                        </>
                    )}
                </Card>

                {step === 1 ? (
                    <View style={styles.switchRow}>
                        <AppText variant="label1" color="secondaryText">
                            Login with password instead?{" "}
                        </AppText>
                        <Pressable
                            onPress={() =>
                                router.push("/(auth)/login" as any)
                            }
                            hitSlop={8}>
                            <AppText variant="label" color="accentText">
                                Sign in
                            </AppText>
                        </Pressable>
                    </View>
                ) : null}
            </KeyboardAwareScrollView>

            <CountryPicker
                visible={pickerVisible}
                onClose={() => setPickerVisible(false)}
                onSelect={setSelectedCountry}
                selectedCountryCode={selectedCountry.code}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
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
    strong: {
        fontFamily: Fonts.semiBold,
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
    field: { marginBottom: 20 },
    countryRow: {
        flexDirection: "row",
        alignItems: "center",
    },
    countryPickerTrigger: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    flag: {
        fontSize: 20,
    },
    dialCode: {
        fontFamily: Fonts.semiBold,
        fontSize: 17,
    },
    divider: {
        width: 1,
        height: 24,
        marginLeft: 12,
        marginRight: 2,
    },
    otpWrapper: { marginBottom: 16 },
    resendRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 4,
        marginBottom: 20,
    },
    resendPill: {
        height: 36,
        paddingHorizontal: 14,
        borderRadius: Radius.pill,
        justifyContent: "center",
        alignItems: "center",
    },
    resendText: {
        fontFamily: Fonts.semiBold,
    },
    switchRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 20,
        paddingHorizontal: 20,
    },
});
