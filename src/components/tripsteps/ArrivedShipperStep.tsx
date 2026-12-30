import AppButton from '@/components/AppButton';
import AppText from '@/components/AppText';
import Card from '@/components/ui/Card';
import IconBadge from '@/components/ui/IconBadge';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { api } from '@/lib/api';
import { invalidate } from '@/lib/invalidate';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import {
  ensureForegroundLocation,
  getPositionWithin,
  NO_POSITION_MESSAGE,
  type LocationAccess,
} from '@/utils/currentPosition';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

/*
| Why arrival could not use the driver's location. A refused permission is
| final (App Review 5.1.1(iv)): static text and a Settings button the driver
| can use or ignore, never an alert or an automatic trip to Settings.
*/
const LOCATION_ISSUE_TEXT: Record<Exclude<LocationAccess, 'ok'>, string> = {
  denied: 'Location access is required to mark arrival. Enable it in Settings to continue.',
  services_off: 'Location Services are off. Turn them on in Settings to mark arrival.',
};

interface ArrivedShipperStepProps {
  onArrive: () => void;
  distanceToOrigin: number;
  canArrive: boolean;
  equipmentVerified: boolean;
  shipmentUuid?: string;
}

export default function ArrivedShipperStep({
  onArrive,
  distanceToOrigin,
  canArrive,
  equipmentVerified,
  shipmentUuid,
}: ArrivedShipperStepProps) {
  const theme = useAppTheme();
  const [submitting, setSubmitting] = useState(false);
  const [locationIssue, setLocationIssue] = useState<Exclude<LocationAccess, 'ok'> | null>(null);

  const handleArrive = async () => {
    if (!shipmentUuid) {
      Alert.alert('Error', 'Shipment ID missing.');
      return;
    }

    setSubmitting(true);
    setLocationIssue(null);
    try {
      // Asks only when needed, and never for "Always": one fix is all this takes.
      const access = await ensureForegroundLocation();
      if (access !== 'ok') {
        setLocationIssue(access);
        return;
      }

      const location = await getPositionWithin(Location.Accuracy.High);
      if (!location) {
        throw new Error(NO_POSITION_MESSAGE);
      }

      const payload = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      await api.post(`/shipments/${shipmentUuid}/journey/arrived-shipper`, payload);

      onArrive();
      invalidate('trip', 'shipments');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to mark arrival. Please try again.';
      Alert.alert('Arrival Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBadge
          icon={equipmentVerified ? 'map-marker-radius-outline' : 'truck-check-outline'}
          tone={equipmentVerified ? 'brand' : 'amber'}
        />
        <View style={styles.headerText}>
          <AppText variant="h3" style={{ color: theme.text }}>
            {equipmentVerified ? 'Check in at the shipper' : 'Before you check in'}
          </AppText>

          {/* Equipment can be photographed anywhere; only arriving needs the 500 m. */}
          {!equipmentVerified ? (
            <AppText variant="caption" color="secondaryText">
              Complete equipment verification first
            </AppText>
          ) : !canArrive ? (
            <AppText variant="caption" color="secondaryText">
              Get within 500m of origin to activate this step
            </AppText>
          ) : null}
        </View>
      </View>

      {!equipmentVerified && (
        <AppButton
          title="Verify equipment"
          icon="camera-outline"
          onPress={() =>
              router.push({
                  pathname: "/trip/equipment-verification",
                  // Shown only for a load My Trip already knows is activated.
                  params: shipmentUuid ? { uuid: shipmentUuid, activated: "1" } : {},
              })
          }
          style={styles.mainAction}
        />
      )}

      {equipmentVerified && (
        <AppButton
          title={submitting ? 'Marking arrival...' : 'Arrived at shipper'}
          icon="map-marker-check-outline"
          onPress={handleArrive}
          disabled={!canArrive || !equipmentVerified || submitting}
          style={styles.mainAction}
        />
      )}

      {locationIssue ? (
        <View style={[styles.notice, { backgroundColor: theme.dangerTint }]}>
          <View style={styles.noticeRow}>
            <MaterialCommunityIcons
              name="map-marker-off-outline"
              size={20}
              color={theme.dangerText}
              style={styles.noticeIcon}
            />
            <AppText variant="caption" style={{ color: theme.dangerText, flex: 1 }}>
              {LOCATION_ISSUE_TEXT[locationIssue]}
            </AppText>
          </View>
          <Pressable onPress={() => Linking.openSettings()} hitSlop={8} style={styles.settingsLink}>
            <AppText variant="label" style={{ color: theme.accentText }}>
              Open Settings
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  // Same white card as the stop cards under it.
  card: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  // The step's one big blue button.
  mainAction: {
    marginTop: 16,
  },
  // Why the location could not be used, with the way to fix it.
  notice: {
    borderRadius: Radius.sm,
    padding: 12,
    marginTop: 12,
    gap: 4,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  noticeIcon: {
    marginTop: 1,
  },
  settingsLink: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    marginLeft: 30,
  },
});
