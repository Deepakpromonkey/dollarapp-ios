import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import AppText from "@/components/AppText";
import NavHeader from "@/components/NavHeader";
import OtpInput from "@/components/signup/OtpInput";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import IconBadge from "@/components/ui/IconBadge";
import StickyFooter from "@/components/ui/StickyFooter";
import { useAppTheme } from "@/hooks/useAppTheme";
import { api } from "@/lib/api";
import { loadApi } from "@/lib/loadApi";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";

const OTP_LENGTH = 6;

interface PreFillData {
    appointment_number: string;
    phone: string;
    tractor: string;
    trailer: string;
    license_plate: string;
    seal: string;
}

interface PreFillResponse {
    status: boolean;
    message: string;
    data: PreFillData;
}

export default function LoadedShipperFormScreen() {
    const theme = useAppTheme();
    const { uuid } = useLocalSearchParams<{ uuid: string }>();


    const [prefill, setPrefill] = useState<PreFillData | null>(null);
    const [prefillLoading, setPrefillLoading] = useState(true);

    const [sealNumber, setSealNumber] = useState("");
    const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
    const [otpError, setOtpError] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Where the code went, masked by the API. Doubles as "a code has been sent".
    const [sentTo, setSentTo] = useState<string | null>(null);
    const [sendingOtp, setSendingOtp] = useState(false);

    /**
     * The code goes to the shipper, never to the driver — that is what makes it
     * evidence the driver is actually standing at the dock.
     */
    const sendOtp = async () => {
        if (!uuid) return;
        setSendingOtp(true);
        try {
            const res = await loadApi.sendStopOtp(uuid, "load");
            setSentTo(res.data?.data?.sent_to ?? "the shipper");
            Alert.alert(
                "Code sent",
                "The shipper contact has been texted a 6-digit code. Ask them to read it out.",
            );
        } catch (err: unknown) {
            Alert.alert(
                "Could not send code",
                err instanceof Error ? err.message : "Please try again.",
            );
        } finally {
            setSendingOtp(false);
        }
    };

    const otpFilled = otp.every((d) => d !== "");
    const canSubmit = otpFilled && sealNumber.trim().length > 0;


    useEffect(() => {
        if (!uuid) {
            setPrefillLoading(false);
            return;
        }
        (async () => {
            try {
                const res = await api.get<PreFillResponse>(
                    `/shipments/${uuid}/pre-fill`,
                );
                const data = res.data?.data;
                if (data) {
                    setPrefill(data);
                    setSealNumber(data.seal ?? "");
                }
            } catch {
            } finally {
                setPrefillLoading(false);
            }
        })();
    }, [uuid]);

    const handleSubmit = async () => {
        if (!otpFilled) {
            setOtpError(true);
            setTimeout(() => setOtpError(false), 700);
            return;
        }
        if (!sealNumber.trim()) {
            Alert.alert("Missing Info", "Please enter the seal number.");
            return;
        }
        if (!uuid) {
            Alert.alert("Error", "Shipment ID missing. Please go back and try again.");
            return;
        }

        setSubmitting(true);
        try {
            await api.post(`/shipments/${uuid}/journey/loaded-shipper`, {
                otp: otp.join(""),
                seal_number: sealNumber.trim(),
            });

            Alert.alert("Loading Confirmed", "You're confirmed loaded at the shipper.", [
                { text: "OK", onPress: () => router.back() },
            ]);
        } catch (err: unknown) {
            const msg =
                err instanceof Error
                    ? err.message
                    : "Failed to confirm loading. Please try again.";
            Alert.alert("Submission Failed", msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <SafeAreaView
            edges={["top"]}
            style={[styles.screen, { backgroundColor: theme.background }]}>
            <NavHeader title="Loaded at Shipper" />

            {prefillLoading ? (
                <View style={styles.loadingWrap}>
                    <ActivityIndicator color={theme.primaryButton} />
                </View>
            ) : (
                <>
                    <KeyboardAwareScrollView
                        enableOnAndroid
                        extraScrollHeight={24}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.content}>

                        {/* Title */}
                        <View style={styles.titleArea}>
                            <AppText variant="h2" style={{ color: theme.text, flex: 1 }}>
                                Confirm details
                            </AppText>
                            {prefill && (
                                <Chip label="Pre-filled" tone="brand" icon="lightning-bolt" />
                            )}
                        </View>

                        {prefill && (
                            <>
                                <Card>
                                    <InfoRow
                                        icon="calendar-clock"
                                        label="Appointment #"
                                        value={prefill.appointment_number}
                                        theme={theme}
                                    />
                                    <View style={[styles.divider, { backgroundColor: theme.border }]} />
                                    <InfoRow
                                        icon="phone-outline"
                                        label="Phone"
                                        value={prefill.phone}
                                        theme={theme}
                                    />
                                </Card>

                                <Card>
                                    <AppText
                                        variant="h3"
                                        style={{ ...styles.sectionLabel, color: theme.text }}>
                                        Vehicle details
                                    </AppText>
                                    <View style={styles.twoCol}>
                                        <InfoRow
                                            icon="truck-outline"
                                            label="Tractor"
                                            value={prefill.tractor}
                                            theme={theme}
                                            flex
                                        />
                                        <InfoRow
                                            icon="truck-trailer"
                                            label="Trailer"
                                            value={prefill.trailer}
                                            theme={theme}
                                            flex
                                        />
                                    </View>
                                </Card>

                                <Card>
                                    <AppText
                                        variant="h3"
                                        style={{ ...styles.sectionLabel, color: theme.text }}>
                                        Compliance
                                    </AppText>
                                    <InfoRow
                                        icon="card-text-outline"
                                        label="License plate"
                                        value={prefill.license_plate}
                                        theme={theme}
                                    />
                                </Card>
                            </>
                        )}

                        <Card>
                            <AppText
                                variant="h3"
                                style={{ ...styles.fieldLabel, color: theme.text }}>
                                Seal number
                            </AppText>
                            <AppInput
                                placeholder="Enter seal number"
                                value={sealNumber}
                                onChangeText={setSealNumber}
                                autoCapitalize="characters"
                            />
                        </Card>

                        {/* OTP */}
                        <Card>
                            <AppText
                                variant="h3"
                                style={{ color: theme.text }}>
                                Shipper OTP
                            </AppText>
                            <AppText
                                variant="caption"
                                style={{ color: theme.secondaryText, marginTop: 6 }}>
                                {sentTo
                                    ? `Code sent to the shipper contact (${sentTo}). Ask them to read it out.`
                                    : "Send a code to the shipper contact, then ask them to read it out to you."}
                            </AppText>

                            <AppButton
                                title={
                                    sendingOtp
                                        ? "Sending..."
                                        : sentTo
                                          ? "Resend code"
                                          : "Send code to shipper"
                                }
                                icon="message-processing-outline"
                                variant="secondary"
                                onPress={sendOtp}
                                loading={sendingOtp}
                                style={styles.sendOtpBtn}
                            />

                            <OtpInput
                                value={otp}
                                onChange={(v) => {
                                    setOtp(v);
                                    setOtpError(false);
                                }}
                                hasError={otpError}
                                autoFocus={false}
                            />
                        </Card>
                    </KeyboardAwareScrollView>

                    {/* The main action, kept at the bottom of the screen. */}
                    <StickyFooter>
                        <AppButton
                            title="Confirm loaded"
                            icon="truck-check-outline"
                            onPress={handleSubmit}
                            loading={submitting}
                            disabled={!canSubmit || submitting}
                        />
                    </StickyFooter>
                </>
            )}
        </SafeAreaView>
    );
}


interface InfoRowProps {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    label: string;
    value: string;
    theme: ReturnType<typeof import("@/hooks/useAppTheme").useAppTheme>;
    flex?: boolean;
}

/* An info line: a small tinted badge, then a grey label over the value. */
function InfoRow({ icon, label, value, theme, flex }: InfoRowProps) {
    return (
        <View style={[styles.infoRow, flex ? styles.infoCell : null]}>
            <IconBadge icon={icon} size="sm" />
            <View style={styles.infoText}>
                <AppText variant="tiny" style={{ color: theme.secondaryText }}>
                    {label}
                </AppText>
                <AppText variant="label" style={{ color: theme.text, marginTop: 1 }}>
                    {value || "—"}
                </AppText>
            </View>
        </View>
    );
}


const styles = StyleSheet.create({
    screen: { flex: 1 },
    loadingWrap: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    content: {
        paddingHorizontal: 16,
        paddingTop: 4,
        paddingBottom: 32,
        gap: 12,
    },
    titleArea: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 4,
        marginBottom: 2,
    },
    // Each group in its own white card.
    sectionLabel: {
        marginBottom: 12,
    },
    fieldLabel: {
        marginBottom: 12,
    },
    infoRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    infoCell: {
        flex: 1,
    },
    infoText: {
        flex: 1,
        minWidth: 0,
    },
    // A hairline between rows, starting after the badge.
    divider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 44,
        marginVertical: 12,
    },
    twoCol: {
        flexDirection: "row",
        gap: 12,
    },
    sendOtpBtn: {
        marginTop: 14,
        marginBottom: 16,
    },
});
