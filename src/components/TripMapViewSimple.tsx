import { Fonts } from '@/constants/fonts';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

interface TripMapViewSimpleProps {
  style?: ViewStyle;
}

export default function TripMapViewSimple({ style }: TripMapViewSimpleProps) {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, style, { backgroundColor: theme.cardSecondary }]}>
      <Text style={[styles.text, { color: theme.text }]}>
        Map View
      </Text>
      <Text style={[styles.subtext, { color: theme.secondaryText }]}>
        Configure Google Maps API key to see map
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.lg,
    padding: 20,
  },
  text: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    lineHeight: 23,
    marginBottom: 6,
  },
  subtext: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
