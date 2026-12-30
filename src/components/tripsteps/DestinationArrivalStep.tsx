import AppButton from '@/components/AppButton';
import AppText from '@/components/AppText';
import Card from '@/components/ui/Card';
import IconBadge from '@/components/ui/IconBadge';
import { useAppTheme } from '@/hooks/useAppTheme';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

interface DestinationArrivalStepProps {
  shipmentUuid?: string;
}

export default function DestinationArrivalStep({ shipmentUuid }: DestinationArrivalStepProps) {
  const theme = useAppTheme();

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBadge icon="file-document-check-outline" tone="amber" />
        <View style={styles.headerText}>
          <AppText variant="h3" style={{ color: theme.text }}>Complete delivery</AppText>
          <AppText variant="caption" color="secondaryText">
            Capture POD and get receiver signature
          </AppText>
        </View>
      </View>

      <AppButton
        title="Complete delivery"
        icon="camera-outline"
        onPress={() =>
          router.push({
            pathname: '/trip/complete-delivery-form',
            params: shipmentUuid ? { uuid: shipmentUuid } : {},
          })
        }
        style={styles.button}
      />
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
    gap: 4,
  },
  button: {
    marginTop: 16,
  },
});
