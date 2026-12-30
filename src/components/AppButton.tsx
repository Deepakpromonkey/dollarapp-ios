import { Fonts } from '@/constants/fonts';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle
} from 'react-native';
import AppText from './AppText';

type ButtonVariant = 'primary' | 'secondary';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  /** An icon before the label. */
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

/*
| Primary: solid brand blue with white text, the one main action on a card
| or screen. Secondary: a light blue tint with blue text, for the second
| choice next to it.
*/
export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
}: AppButtonProps) {
  const theme = useAppTheme();
  const isPrimary = variant === 'primary';
  const backgroundColor = isPrimary ? theme.primaryButton : theme.secondaryButton;
  const textColor = isPrimary ? theme.onPrimary : theme.onSecondary;
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor },
        isDisabled && styles.disabled,
        Platform.OS === 'ios' && pressed && styles.pressedIOS,
        style,
      ]}
      android_ripple={{
        color: isPrimary ? 'rgba(255,255,255,0.2)' : 'rgba(35,108,217,0.12)',
        borderless: false,
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.row}>
          {icon ? <MaterialCommunityIcons name={icon} size={20} color={textColor} /> : null}
          <AppText variant="label" style={[styles.label, { color: textColor }, textStyle ?? {}]}>
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 54,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  pressedIOS: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
