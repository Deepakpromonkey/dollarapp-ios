import AppButton from '@/components/AppButton';
import AppText from '@/components/AppText';
import Card from '@/components/ui/Card';
import Chip from '@/components/ui/Chip';
import IconBadge from '@/components/ui/IconBadge';
import { useAppTheme } from '@/hooks/useAppTheme';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

interface VerificationStepProps {
  onComplete: () => void;
}

export default function VerificationStep({ onComplete }: VerificationStepProps) {
  const theme = useAppTheme();

  const handleOpenForm = () => {
    // There is no /trip/verification-form screen — equipment verification is
    // the one that collects the VIN and the photos described below.
    router.push('/trip/equipment-verification');
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBadge icon="shield-check-outline" tone="amber" />
        <View style={styles.headerText}>
          <AppText variant="h3" style={{ color: theme.text }}>Verification required</AppText>
          {/* What it asks for, one chip each. */}
          <View style={styles.chips}>
            <Chip label="VIN number" icon="barcode-scan" />
            <Chip label="6 trailer photos" icon="truck-trailer" />
            <Chip label="4 truck photos" icon="truck-outline" />
          </View>
        </View>
      </View>

      <AppButton
        title="Start verification"
        icon="camera-outline"
        onPress={handleOpenForm}
        style={styles.button}
      />
      <AppButton
        title="Mark done"
        onPress={onComplete}
        variant="secondary"
        style={styles.secondButton}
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
    gap: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  button: {
    marginTop: 16,
  },
  secondButton: {
    marginTop: 10,
  },
});
