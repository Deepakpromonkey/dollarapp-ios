import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { formatDayClock } from "@/utils/tripEta";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

interface TripCompletedCardProps {
  /** shipment_no, or the PRO number when the load has none. */
  loadName: string | null;
  /** When the last stop was completed, if known. */
  deliveredAt: Date | null;
  onDone: () => void;
}

const DONE_ITEMS: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string }[] = [
  { icon: "shield-check", label: "Verified" },
  { icon: "file-document-check", label: "POD Saved" },
  { icon: "truck-check", label: "Delivered" },
];

/*
| Shown on My Trip once every stop is done, and kept there until the driver
| taps Done: the server moves a delivered load to Past straight away, so
| without this the screen went to "No active load" a moment after the last
| stop and the driver never saw that the trip had finished.
*/
export default function TripCompletedCard({ loadName, deliveredAt, onDone }: TripCompletedCardProps) {
  const theme = useAppTheme();
  const what = loadName ? `Load ${loadName}` : "This load";
  // With the day in front when it was not today: the card can be reopened the next morning.
  const when = deliveredAt ? ` at ${formatDayClock(deliveredAt)}` : "";

  return (
    <Card style={styles.card} padding={20}>
      {/* A big green tick in a soft green circle. */}
      <View style={[styles.badge, { backgroundColor: theme.successTint }]}>
        <MaterialCommunityIcons name="check-bold" size={36} color={theme.success} />
      </View>

      <AppText variant="h2" style={{ ...styles.title, color: theme.text }}>
        Delivered
      </AppText>
      <AppText variant="caption" style={{ ...styles.body, color: theme.secondaryText }}>
        {`${what} was delivered${when}. Every step is done.`}
      </AppText>

      <View style={[styles.items, { backgroundColor: theme.cardSecondary }]}>
        {DONE_ITEMS.map((item) => (
          <View key={item.label} style={styles.item}>
            <IconBadge icon={item.icon} tone="green" size="sm" />
            <AppText variant="tiny" style={{ ...styles.itemLabel, color: theme.text }}>
              {item.label}
            </AppText>
          </View>
        ))}
      </View>

      <AppButton title="Done" icon="check" onPress={onDone} style={styles.done} />
    </Card>
  );
}

const styles = StyleSheet.create({
  // A white card on the page, centred around the green tick.
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    alignItems: "center",
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 14,
  },
  title: {
    textAlign: "center",
  },
  body: {
    textAlign: "center",
    marginTop: 6,
  },
  // What was done, side by side in a soft panel.
  items: {
    flexDirection: "row",
    alignSelf: "stretch",
    justifyContent: "space-around",
    gap: 8,
    marginTop: 18,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: Radius.md,
  },
  item: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  itemLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    textAlign: "center",
  },
  done: {
    alignSelf: "stretch",
    marginTop: 18,
  },
});
