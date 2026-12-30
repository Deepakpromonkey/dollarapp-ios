import AppButton from '@/components/AppButton';
import AppText from '@/components/AppText';
import Card from '@/components/ui/Card';
import IconBadge from '@/components/ui/IconBadge';
import { Fonts } from '@/constants/fonts';
import { useAppTheme } from '@/hooks/useAppTheme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import * as ExpoLocation from 'expo-location';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

interface ArrivedReceiverStepProps {
  onArrive: () => void;
  distanceToDestination: number;
  canArrive: boolean;
  shipmentUuid?: string;
}

export default function ArrivedReceiverStep({
  onArrive,
  distanceToDestination,
  canArrive,
  shipmentUuid,
}: ArrivedReceiverStepProps) {
  const theme = useAppTheme();
  const [submitting, setSubmitting] = useState(false);

  const handleArrive = async () => {
    if (!shipmentUuid) {
      Alert.alert('Error', 'Shipment ID missing.');
      return;
    }

    setSubmitting(true);
    try {
      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      if (status !== ExpoLocation.PermissionStatus.GRANTED) {
        Alert.alert('Location Required', 'Allow location access to mark arrival.');
        setSubmitting(false);
        return;
      }

      const location = await ExpoLocation.getCurrentPositionAsync({
        accuracy: ExpoLocation.Accuracy.High,
      });

      await api.post(`/shipments/${shipmentUuid}/journey/arrived-receiver`, {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      onArrive();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to mark arrival. Please try again.';
      Alert.alert('Arrival Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBadge icon="map-marker-radius-outline" tone="brand" />
        <View style={styles.headerText}>
          <AppText variant="h3" style={{ color: theme.text }}>
            Arrived at receiver
          </AppText>
          {/* How far off the driver is: green once close enough. */}
          <View style={styles.infoLine}>
            <MaterialCommunityIcons
              name={canArrive ? 'check-circle' : 'map-marker-distance'}
              size={16}
              color={canArrive ? theme.successText : theme.secondaryText}
              style={styles.infoIcon}
            />
            <AppText
              variant="caption"
              style={{
                flex: 1,
                color: canArrive ? theme.successText : theme.secondaryText,
                fontFamily: canArrive ? Fonts.semiBold : Fonts.regular,
              }}>
              {canArrive
                ? 'You are within 500m radius'
                : `${Math.round(distanceToDestination)}m away — move closer to enable`}
            </AppText>
          </View>
        </View>
      </View>

      <AppButton
        title={submitting ? 'Marking arrival...' : 'Arrived at receiver'}
        icon="map-marker-check-outline"
        onPress={handleArrive}
        disabled={!canArrive || submitting}
        style={styles.mainAction}
      />

      {!canArrive && (
        <AppText variant="caption" color="secondaryText" style={styles.hint}>
          Get within 500m of destination to activate this step
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  // Same white card as the stop cards on My Trip.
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
    gap: 6,
  },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  infoIcon: {
    marginTop: 2,
  },
  // The step's one big blue button.
  mainAction: {
    marginTop: 16,
  },
  hint: {
    textAlign: 'center',
    marginTop: 12,
  },
});
