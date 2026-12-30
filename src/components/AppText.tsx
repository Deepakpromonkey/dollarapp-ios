import { Fonts } from '@/constants/fonts';
import { AppTheme } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';

type Variant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'body'
  | 'label'
  | 'label1'
  | 'caption'
  | 'tiny';

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: keyof AppTheme;
  style?: TextStyle | TextStyle[];
}

/*
| Friendly and firm: bold headings at moderate sizes (the blue header band
| carries the weight, not giant type), plain and roomy for reading.
| "display" is a screen's own title on the band (Loads, Profile, sign-in).
*/
const variantStyles: Record<Variant, TextStyle> = {
  display: { fontFamily: Fonts.extraBold, fontSize: 28, letterSpacing: -0.4 },
  h1:      { fontFamily: Fonts.extraBold, fontSize: 26, letterSpacing: -0.4 },
  h2:      { fontFamily: Fonts.bold,      fontSize: 21, letterSpacing: -0.2 },
  h3:      { fontFamily: Fonts.bold,      fontSize: 18, letterSpacing: -0.1 },
  title:   { fontFamily: Fonts.semiBold,  fontSize: 17 },
  body:    { fontFamily: Fonts.regular,   fontSize: 16 },
  label:   { fontFamily: Fonts.semiBold,  fontSize: 15 },
  label1:  { fontFamily: Fonts.medium,    fontSize: 15 },
  caption: { fontFamily: Fonts.regular,   fontSize: 14 },
  tiny:    { fontFamily: Fonts.medium,    fontSize: 12 },
};

/*
| Line height as a share of the font size, worked out from the final font
| size, so a screen that sets its own fontSize still gets a line that fits.
*/
const LEADING: Record<Variant, number> = {
  display: 1.15,
  h1: 1.18,
  h2: 1.22,
  h3: 1.25,
  title: 1.3,
  body: 1.45,
  label: 1.35,
  label1: 1.35,
  caption: 1.4,
  tiny: 1.35,
};

export default function AppText({
  variant = 'body',
  color = 'text',
  style,
  ...props
}: AppTextProps) {
  const theme = useAppTheme();
  const flat = StyleSheet.flatten([variantStyles[variant], style]) ?? {};
  const lineHeight =
    flat.lineHeight ?? Math.round((flat.fontSize ?? 16) * LEADING[variant]);

  return (
    <Text
      style={[variantStyles[variant], { color: theme[color], lineHeight }, style]}
      {...props}
    />
  );
}
