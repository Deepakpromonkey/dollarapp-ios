import { StyleSheet, View } from "react-native";

import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { FloatShadow, Radius } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";

interface LocationAlertBannerProps {
  visible: boolean;
  /** True when no fix is possible at all, rather than only background fixes. */
  blocking: boolean;
  title: string;
  body: string;
  actionLabel: string;
  onPressAction: () => void;
}

/**
 * In-app warning that this load has stopped reporting its position.
 *
 * Deliberately a banner rather than an Alert. The previous implementation threw
 * up a modal with a single "Open Settings" button and no way to dismiss it,
 * every single time the app was foregrounded — a driver who cannot grant the
 * permission right now (in a yard with no signal, mid-delivery) had no way past
 * it. A banner says the same thing, stays visible for as long as the problem
 * lasts, and leaves the rest of the screen usable.
 */
export default function LocationAlertBanner({
  visible,
  blocking,
  title,
  body,
  actionLabel,
  onPressAction,
}: LocationAlertBannerProps) {
  const theme = useAppTheme();
  const { isDark } = useThemeContext();

  if (!visible) return null;

  // Red reads as "nothing is being reported"; amber as "reduced but running".
  const tone = blocking ? "red" : "amber";

  return (
    <Card style={[styles.wrap, !isDark && FloatShadow]}>
      <View style={styles.row}>
        <IconBadge icon={blocking ? "map-marker-off" : "map-marker-alert"} tone={tone} />

        <View style={styles.content}>
          <AppText variant="label" style={{ color: theme.text, fontFamily: Fonts.bold }}>
            {title}
          </AppText>
          <AppText variant="caption" style={{ color: theme.secondaryText, marginTop: 2 }}>
            {body}
          </AppText>

          <AppButton
            title={actionLabel}
            onPress={onPressAction}
            style={styles.action}
            textStyle={styles.actionText}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  // A white card floating over the map, a little higher than the cards on the page.
  wrap: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  content: { flex: 1, minWidth: 0 },
  // A compact blue button, sized to its label.
  action: {
    alignSelf: "flex-start",
    marginTop: 12,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: Radius.xs + 2,
  },
  actionText: {
    fontSize: 14,
  },
});
