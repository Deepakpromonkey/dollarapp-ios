/*
| Figtree: a clean, modern sans, bold and tight in headings like the big
| ride apps. The names are the ones the fonts are loaded under in
| app/_layout.tsx.
*/
export const Fonts = {
  regular: 'Figtree-Regular',
  medium: 'Figtree-Medium',
  semiBold: 'Figtree-SemiBold',
  bold: 'Figtree-Bold',
  extraBold: 'Figtree-ExtraBold',
} as const;

export type FontFamily = (typeof Fonts)[keyof typeof Fonts];
