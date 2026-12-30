import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import type { Shipment, ShipmentStop } from "@/types/shipment";
import { callNumber, dialableNumber } from "@/utils/phone";
import { destinationStop, orderedStops, originStop, stopTitle } from "@/utils/stops";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

interface QuickAction {
  key: string;
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  /** A count on the icon, such as unread messages. */
  count?: number;
  onPress: () => void;
}

interface TripQuickActionsProps {
  shipment: Shipment;
}

/* Short place name for the chat header: the city when there is one. */
const placeName = (stop?: ShipmentStop): string =>
  stop ? stop.city?.trim() || stopTitle(stop) : "";

/*
| Shortcuts a driver on the road reaches for: the dispatch chat (with the
| messages not yet read), a call to the carrier, the full load page. The chat
| and the load page open exactly as they do from the Loads tab, so this only
| saves the trip there and back. Call carrier shows only when the load has a
| number that can be dialled.
*/
export default function TripQuickActions({ shipment }: TripQuickActionsProps) {
  const theme = useAppTheme();

  const unread = shipment.unread_messages > 0 ? shipment.unread_messages : 0;

  const openChat = () => {
    const stops = orderedStops(shipment.stops);
    const pickup = originStop(stops);
    const delivery = destinationStop(stops);
    // The same title the load page gives the chat.
    const title = [
      shipment.shipment_no || shipment.pro_number,
      pickup && delivery ? `${placeName(pickup)} → ${placeName(delivery)}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    router.push({ pathname: "/chat", params: { uuid: shipment.uuid, title } });
  };

  const actions: QuickAction[] = [
    {
      key: "chat",
      icon: "message-text-outline",
      label: "Dispatch chat",
      accessibilityLabel: unread > 0 ? `Message dispatch, ${unread} new` : "Message dispatch",
      count: unread,
      onPress: openChat,
    },
  ];

  if (dialableNumber(shipment.carrier_phone)) {
    actions.push({
      key: "carrier",
      icon: "phone-outline",
      label: "Call carrier",
      accessibilityLabel: `Call carrier ${shipment.carrier_name || ""}`.trim(),
      onPress: () => callNumber(shipment.carrier_phone),
    });
  }

  actions.push({
    key: "details",
    icon: "file-document-outline",
    label: "Load details",
    accessibilityLabel: "Open load details",
    onPress: () => router.push(`/loads/${shipment.id}`),
  });

  return (
    <Card style={styles.card} padding={12}>
      <View style={styles.row}>
        {actions.map((action) => (
          <Pressable
            key={action.key}
            onPress={action.onPress}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={action.accessibilityLabel}
            style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.7 : 1 }]}
          >
            <View>
              <IconBadge icon={action.icon} size="lg" />
              {action.count ? (
                <View style={[styles.count, { backgroundColor: theme.err, borderColor: theme.card }]}>
                  <AppText style={[styles.countText, { color: theme.textCommon }]}>
                    {action.count > 99 ? "99+" : action.count}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText style={[styles.label, { color: theme.text }]} numberOfLines={1}>
              {action.label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  tile: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  count: {
    position: "absolute",
    top: -6,
    right: -8,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    lineHeight: 14,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    lineHeight: 17,
    textAlign: "center",
  },
});
