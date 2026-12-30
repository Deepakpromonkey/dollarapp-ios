import AppButton from "@/components/AppButton";
import AppText from "@/components/AppText";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { useAppTheme } from "@/hooks/useAppTheme";
import { ApiError } from "@/lib/api";
import { invalidate } from "@/lib/invalidate";
import { friendlyError, loadApi } from "@/lib/loadApi";
import type { Shipment } from "@/types/shipment";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

interface ActivateLoadCardProps {
  shipment: Shipment;
  /** The load in the way, if any. Passed in so My Trip can drop one it knows is finished. */
  blockedBy: Shipment["activation_blocked_by"];
}

/*
| My Trip on a load the driver has not started. Activating comes first: the
| server refuses equipment photos and every stop action until it is done, so
| this card stands where "Verify Equipment" used to be offered on a load
| nobody had activated.
*/
export default function ActivateLoadCard({ shipment, blockedBy }: ActivateLoadCardProps) {
  const theme = useAppTheme();
  const [activating, setActivating] = useState(false);

  const activate = async () => {
    if (activating) return;
    setActivating(true);
    try {
      await loadApi.activate(shipment.uuid);
      // The list and this trip both change: the LIVE pill, then equipment.
      invalidate("shipments", "trip");
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        invalidate("shipments");
        Alert.alert("Finish your active load first", err.message);
        return;
      }
      // Already started, from the load page or another phone: the refresh shows it.
      if (err instanceof ApiError && err.status === 400) {
        invalidate("shipments", "trip");
        return;
      }
      Alert.alert("Could not activate", friendlyError(err, "Please try again."));
    } finally {
      setActivating(false);
    }
  };

  if (blockedBy) {
    const blocker = blockedBy.shipment_no || null;
    return (
      <Card style={styles.card}>
        <View style={styles.header}>
          <IconBadge icon="truck-alert-outline" tone="amber" />
          <View style={styles.headerText}>
            <AppText variant="h3" style={{ color: theme.text }}>
              Finish your active load first
            </AppText>
            <AppText variant="caption" style={{ color: theme.secondaryText }}>
              {`You are on ${blocker ?? "another load"}. Complete it before starting this load.`}
            </AppText>
          </View>
        </View>
        <AppButton
          title={blocker ? `Open ${blocker}` : "Open active load"}
          icon="truck-outline"
          onPress={() =>
            router.push({ pathname: "/loads/[id]", params: { id: blockedBy.uuid } })
          }
          style={styles.button}
        />
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBadge icon="truck-fast-outline" tone="brand" />
        <View style={styles.headerText}>
          <AppText variant="h3" style={{ color: theme.text }}>
            Activate this load to start
          </AppText>
          <AppText variant="caption" style={{ color: theme.secondaryText }}>
            Activating unlocks equipment verification and the trip steps.
          </AppText>
        </View>
      </View>
      <AppButton
        title={activating ? "Activating..." : "Activate Load"}
        icon="play-circle-outline"
        onPress={activate}
        loading={activating}
        disabled={activating}
        style={styles.button}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  // Same white card as the stop cards: a tinted badge, a bold title, one big blue button.
  card: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  button: {
    marginTop: 16,
  },
});
