import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { useAppTheme } from "@/hooks/useAppTheme";
import { StyleSheet, View } from "react-native";

interface Props {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}

/*
| Shown where the trip's next step belongs when it could not be loaded. That
| space used to stay empty (no button, no word why), or show "Verify
| equipment" to a driver who had done it long ago. The request's own error
| ("Network Error", a timeout in milliseconds) is left out: it means nothing
| to a driver.
*/
export default function TripLoadError({ message, onRetry, retrying = false }: Props) {
  const theme = useAppTheme();

  return (
    <Card
      style={[
        styles.wrap,
        { backgroundColor: theme.dangerTint, borderColor: theme.dangerTint },
      ]}>
      <View style={styles.row}>
        {/* A white square on the red tint, so the badge still stands out. */}
        <IconBadge icon="cloud-alert" tone="red" style={{ backgroundColor: theme.card }} />
        <AppText variant="label1" style={{ color: theme.text, flex: 1 }}>
          {message}
        </AppText>
      </View>
      <AppButton
        title="Retry"
        icon="refresh"
        variant="secondary"
        onPress={onRetry}
        loading={retrying}
        style={{ ...styles.button, backgroundColor: theme.card }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  // A red-tinted card where the next step belongs, so that space is never empty.
  wrap: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  button: { marginTop: 14 },
});
