import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import CountryPicker, { Country, DEFAULT_COUNTRY } from "@/components/CountryPicker";
import StepProgressBar from "@/components/signup/StepProgressBar";
import Card from "@/components/ui/Card";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { authApi } from "@/lib/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function stripDigits(val: string): string {
    return val.replace(/\D/g, "");
}

interface Step1PhoneProps {
    onNext: (phone: string, dialCode: string) => void;
}

export default function Step1Phone({ onNext }: Step1PhoneProps) {
    const theme = useAppTheme();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [selectedCountry, setSelectedCountry] = useState<Country>(
        DEFAULT_COUNTRY,
    );
    const [phone, setPhone] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pickerVisible, setPickerVisible] = useState(false);

    const phoneRef = useRef<TextInput>(null);

    useEffect(() => {
        setPhone("");
        setTimeout(() => phoneRef.current?.focus(), 100);
    }, [selectedCountry]);

    const digits = stripDigits(phone);
    const maxLen = Math.max(...selectedCountry.digitLengths);
    const minLen = Math.min(...selectedCountry.digitLengths);

    const isPhoneValid = digits.length >= minLen && digits.length <= maxLen;
    const isValid = isPhoneValid;

    const handleSend = async () => {
        if (!isValid) return;
        setError(null);
        setLoading(true);
        try {
            const contact = `${selectedCountry.dialCode}${digits}`;
            await authApi.sendSignupPhoneOtp(contact);
            onNext(digits, selectedCountry.dialCode);
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to send OTP. Please try again.";
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <StepProgressBar currentStep={1} totalSteps={6} />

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
                    Enter your details
                </AppText>
                <AppText
                    variant="body"
                    color="secondaryText"
                    style={styles.subtitle}>
                    Welcome to DollarTraq. We will send you a six digit code
                    to verify it&apos;s you.
                </AppText>

                {/* The form in a white card on the pale page. */}
                <Card padding={20}>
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
                        ref={phoneRef}
                        label="Phone number"
                        placeholder="Enter phone number"
                        keyboardType="phone-pad"
                        autoComplete="tel"
                        returnKeyType="done"
                        maxLength={maxLen}
                        onSubmitEditing={handleSend}
                        value={phone}
                        onChangeText={(t) => {
                            const raw = stripDigits(t);
                            if (raw.length <= maxLen) setPhone(raw);
                        }}
                        leftIcon={
                            <View style={styles.countryRow}>
                                <Pressable
                                    onPress={() => setPickerVisible(true)}
                                    style={styles.countryPickerTrigger}
                                    hitSlop={8}>
                                    <AppText style={styles.flag}>
                                        {selectedCountry.flag}
                                    </AppText>
                                    <AppText variant="label" style={styles.dialCode}>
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
                </Card>

                <AppButton
                    title="Continue"
                    onPress={handleSend}
                    loading={loading}
                    disabled={!isValid}
                    style={styles.primaryButton}
                />

                <View style={styles.switchRow}>
                    <AppText variant="label1" color="secondaryText">
                        Already have an account?{" "}
                    </AppText>
                    <Pressable
                        onPress={() => router.push("/(auth)/login" as any)}
                        hitSlop={8}>
                        <AppText variant="label" color="accentText">
                            Log in
                        </AppText>
                    </Pressable>
                </View>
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
    countryRow: {
        flexDirection: "row",
        alignItems: "center",
    },
    countryPickerTrigger: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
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
    primaryButton: {
        marginTop: 20,
        marginBottom: 24,
    },
    switchRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
    },
});
