import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import OtpInput from "@/components/signup/OtpInput";
import StepProgressBar from "@/components/signup/StepProgressBar";
import Card from "@/components/ui/Card";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { authApi } from "@/lib/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const OTP_LENGTH = 6;
const RESEND_TIMEOUT = 30;

interface Step2PhoneOTPProps {
    phone: string;
    dialCode: string;
    onVerified: (registrationToken: string) => void;
    onResend: () => void;
}

export default function Step2PhoneOTP({
    phone,
    dialCode,
    onVerified,
    onResend,
}: Step2PhoneOTPProps) {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();

    const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
    const [loading, setLoading] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [resendTimer, setResendTimer] = useState(RESEND_TIMEOUT);
    const [resendSent, setResendSent] = useState(false);

    useEffect(() => {
        if (resendTimer <= 0) return;
        const id = setInterval(() => setResendTimer((t) => t - 1), 1000);
        return () => clearInterval(id);
    }, [resendTimer]);

    const handleVerify = async () => {
        const code = otp.join("");
        if (code.length < OTP_LENGTH) {
            setHasError(true);
            setTimeout(() => setHasError(false), 600);
            return;
        }
        setError(null);
        setLoading(true);
        try {
            const contact = `${dialCode}${phone}`;
            const { data } = await authApi.verifySignupPhoneOtp(contact, code);
            onVerified(data.registration_token);
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Invalid OTP. Please try again.";
            setError(message);
            setHasError(true);
            setTimeout(() => setHasError(false), 600);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (resendTimer > 0) return;
        setOtp(Array(OTP_LENGTH).fill(""));
        setError(null);
        try {
            const contact = `${dialCode}${phone}`;
            await authApi.sendSignupPhoneOtp(contact);
            setResendTimer(RESEND_TIMEOUT);
            setResendSent(true);
            onResend();
            setTimeout(() => setResendSent(false), 3000);
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to resend OTP. Please try again.";
            setError(message);
        }
    };

    const otpFilled = otp.every((d) => d !== "");

    const maskedPhone = `${dialCode} ${phone.slice(0, 3)}${"·".repeat(
        Math.max(0, phone.length - 6),
    )}${phone.slice(-3)}`;

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <StepProgressBar currentStep={2} totalSteps={6} />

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
                <AppText variant="h1" style={styles.title}>
                    Enter the code
                </AppText>
                <AppText
                    variant="body"
                    color="secondaryText"
                    style={styles.subtitle}>
                    Sent to{" "}
                    <AppText variant="body" style={styles.strong}>
                        {maskedPhone}
                    </AppText>
                </AppText>

                {/* The code boxes in a white card, with the resend pill under them. */}
                <Card padding={20}>
                    <OtpInput
                        value={otp}
                        onChange={(v) => {
                            setOtp(v);
                            setHasError(false);
                            setError(null);
                        }}
                        hasError={hasError}
                        autoFocus
                    />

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

                    {/* Resend: a small pill, blue once a new code can be sent. */}
                    <View style={styles.resendRow}>
                        {resendSent ? (
                            <View
                                style={[
                                    styles.pill,
                                    { backgroundColor: theme.successTint },
                                ]}>
                                <MaterialCommunityIcons
                                    name="check"
                                    size={16}
                                    color={theme.successText}
                                />
                                <AppText
                                    variant="caption"
                                    color="successText"
                                    style={styles.pillText}>
                                    New code sent!
                                </AppText>
                            </View>
                        ) : resendTimer > 0 ? (
                            <View
                                style={[
                                    styles.pill,
                                    { backgroundColor: theme.cardSecondary },
                                ]}>
                                <AppText
                                    variant="caption"
                                    color="secondaryText"
                                    style={styles.pillText}>
                                    Resend code in{" "}
                                    <AppText
                                        variant="caption"
                                        color="text"
                                        style={styles.pillText}>
                                        {resendTimer}s
                                    </AppText>
                                </AppText>
                            </View>
                        ) : (
                            <Pressable
                                onPress={handleResend}
                                hitSlop={10}
                                style={({ pressed }) => [
                                    styles.pill,
                                    {
                                        backgroundColor: theme.accentTint,
                                        opacity: pressed ? 0.7 : 1,
                                    },
                                ]}>
                                <MaterialCommunityIcons
                                    name="refresh"
                                    size={16}
                                    color={theme.accentText}
                                />
                                <AppText
                                    variant="caption"
                                    color="accentText"
                                    style={styles.pillText}>
                                    Resend code
                                </AppText>
                            </Pressable>
                        )}
                    </View>
                </Card>

                <AppButton
                    title="Verify"
                    onPress={handleVerify}
                    loading={loading}
                    disabled={!otpFilled}
                    style={styles.primaryButton}
                />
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
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    title: {
        marginBottom: 6,
    },
    subtitle: {
        marginBottom: 20,
    },
    strong: {
        fontFamily: Fonts.semiBold,
    },
    errorBox: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        borderRadius: Radius.sm,
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginTop: 16,
    },
    errorText: {
        flex: 1,
    },
    resendRow: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: 36,
        marginTop: 16,
    },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        height: 36,
        paddingHorizontal: 14,
        borderRadius: Radius.pill,
    },
    pillText: {
        fontFamily: Fonts.semiBold,
    },
    primaryButton: {
        marginTop: 20,
        marginBottom: 24,
    },
});
