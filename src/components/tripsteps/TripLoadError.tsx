import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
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
    <View style={styles.wrap}>
      <View style={styles.row}>
        <MaterialCommunityIcons name="cloud-alert" size={20} color={theme.err} />
        <AppText variant="caption" style={{ color: theme.text, flex: 1 }}>
          {message}
        </AppText>
      </View>
      <AppButton title="Retry" onPress={onRetry} loading={retrying} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingVertical: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  button: { marginTop: 12 },
});
