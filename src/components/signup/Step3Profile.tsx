import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import StepProgressBar from "@/components/signup/StepProgressBar";
import Card from "@/components/ui/Card";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { authApi } from "@/lib/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
    StyleSheet,
    TextInput,
    View
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ProfileData {
    name: string;
    carrier: string;
    email: string;
    password: string;
}

interface Step3ProfileProps {
    registrationToken: string;
    onNext: (data: ProfileData) => void;
}

export default function Step3Profile({ registrationToken, onNext }: Step3ProfileProps) {
    const theme = useAppTheme();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [name, setName] = useState("");
    const [carrier, setCarrier] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);
    const [errors, setErrors] = useState<Partial<ProfileData>>({});

    const carrierRef = useRef<TextInput>(null);
    const emailRef = useRef<TextInput>(null);
    const passwordRef = useRef<TextInput>(null);

    const validate = (): boolean => {
        const errs: Partial<ProfileData> = {};
        if (!name.trim()) errs.name = "Name is required";
        if (!carrier.trim()) errs.carrier = "Carrier is required";
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email.trim()) {
            errs.email = "Email is required";
        } else if (!emailRe.test(email.trim())) {
            errs.email = "Enter a valid email address";
        }
        if (!password.trim()) {
            errs.password = "Password is required";
        } else if (password.length < 8) {
            errs.password = "Password must be at least 8 characters";
        }
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleContinue = async () => {
        if (!validate()) return;
        setApiError(null);
        setLoading(true);
        try {
            const { data: otpData } = await authApi.sendSignupEmailOtp(registrationToken, email.trim());
            // Development builds only: a release build must never write an OTP to the phone's log.
            if (__DEV__ && otpData.dev_note) {
                console.log("[DEV] Email OTP:", otpData.dev_note);
            }
            onNext({
                name: name.trim(),
                carrier: carrier.trim(),
                email: email.trim(),
                password: password.trim(),
            });
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to send email OTP. Please try again.";
            setApiError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <StepProgressBar currentStep={3} totalSteps={6} />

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
                    Create your profile
                </AppText>
                <AppText
                    variant="body"
                    color="secondaryText"
                    style={styles.subtitle}>
                    Welcome to DollarTraq. We will send you a six digit code
                    to verify it&apos;s you.
                </AppText>

                {/* The form in a white card on the pale page. */}
                <Card padding={20} style={styles.formCard}>
                    {apiError ? (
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
                                {apiError}
                            </AppText>
                        </View>
                    ) : null}

                    <AppInput
                        label="Name"
                        placeholder="Enter your name"
                        autoCapitalize="words"
                        autoComplete="name"
                        returnKeyType="next"
                        blurOnSubmit={false}
                        onSubmitEditing={() => carrierRef.current?.focus()}
                        value={name}
                        onChangeText={(t) => {
                            setName(t);
                            if (errors.name)
                                setErrors((e) => ({ ...e, name: undefined }));
                        }}
                        error={errors.name}
                    />

                    <AppInput
                        ref={carrierRef}
                        label="Carrier"
                        placeholder="Enter your carrier"
                        autoCapitalize="words"
                        returnKeyType="next"
                        blurOnSubmit={false}
                        onSubmitEditing={() => emailRef.current?.focus()}
                        value={carrier}
                        onChangeText={(t) => {
                            setCarrier(t);
                            if (errors.carrier)
                                setErrors((e) => ({
                                    ...e,
                                    carrier: undefined,
                                }));
                        }}
                        error={errors.carrier}
                    />

                    <AppInput
                        ref={emailRef}
                        label="Email"
                        placeholder="Please enter your email address"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoComplete="email"
                        returnKeyType="next"
                        blurOnSubmit={false}
                        onSubmitEditing={() => passwordRef.current?.focus()}
                        value={email}
                        onChangeText={(t) => {
                            setEmail(t);
                            if (errors.email)
                                setErrors((e) => ({ ...e, email: undefined }));
                        }}
                        error={errors.email}
                    />

                    <AppInput
                        ref={passwordRef}
                        label="Password"
                        placeholder="Enter your password"
                        secureTextEntry
                        autoCapitalize="none"
                        autoComplete="new-password"
                        returnKeyType="done"
                        onSubmitEditing={handleContinue}
                        value={password}
                        onChangeText={(t) => {
                            setPassword(t);
                            if (errors.password)
                                setErrors((e) => ({ ...e, password: undefined }));
                        }}
                        error={errors.password}
                    />
                </Card>

                <AppButton
                    title="Continue"
                    onPress={handleContinue}
                    loading={loading}
                    disabled={!name.trim() || !carrier.trim() || !email.trim() || !password.trim()}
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
    formCard: {
        gap: 16,
    },
    errorBox: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        borderRadius: Radius.sm,
        paddingVertical: 12,
        paddingHorizontal: 14,
    },
    errorText: {
        flex: 1,
    },
    primaryButton: {
        marginTop: 20,
        marginBottom: 24,
    },
});
