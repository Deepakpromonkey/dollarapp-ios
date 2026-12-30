import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    View,
    ViewStyle,
} from "react-native";

interface Props {
    /** Short headline, e.g. "Couldn't update your loads". */
    title: string;
    /** The reason, as plain as the API or friendlyError gave it. */
    message?: string | null;
    onRetry: () => void;
    /** A retry is in flight: shows a spinner in place of the button. */
    busy?: boolean;
    style?: ViewStyle;
}

/**
 * A failed fetch, said inline with a way to try again.
 *
 * Shown in place of (or above) the content rather than instead of the whole
 * screen, so pull to refresh and anything already loaded stay usable.
 *
 * A soft red card: the warning sign in a white square, the reason, and a
 * small blue "Try again" pill at the end.
 */
export default function RetryNotice({ title, message, onRetry, busy = false, style }: Props) {
    const theme = useAppTheme();

    return (
        <Card
            padding={14}
            style={[
                styles.card,
                { backgroundColor: theme.dangerTint, borderColor: theme.dangerTint },
                style,
            ]}>
            <IconBadge
                icon="alert-circle-outline"
                tone="red"
                style={{ backgroundColor: theme.card }}
            />
            <View style={styles.text}>
                <AppText variant="label" style={{ color: theme.text }}>
                    {title}
                </AppText>
                {message ? (
                    <AppText
                        variant="caption"
                        style={{ color: theme.secondaryText, marginTop: 2 }}>
                        {message}
                    </AppText>
                ) : null}
            </View>
            {busy ? (
                <ActivityIndicator color={theme.primaryButton} style={styles.action} />
            ) : (
                <Pressable
                    onPress={onRetry}
                    hitSlop={10}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                        styles.action,
                        styles.retry,
                        { backgroundColor: theme.primaryButton, opacity: pressed ? 0.8 : 1 },
                    ]}>
                    <AppText
                        variant="caption"
                        style={{ color: theme.onPrimary, fontFamily: Fonts.bold }}>
                        Try again
                    </AppText>
                </Pressable>
            )}
        </Card>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    text: {
        flex: 1,
        minWidth: 0,
    },
    action: {
        flexShrink: 0,
    },
    retry: {
        height: 36,
        borderRadius: Radius.pill,
        paddingHorizontal: 16,
        justifyContent: "center",
        alignItems: "center",
    },
});
