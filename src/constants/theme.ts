/*
| DollarTraq's own look, in the spirit of delivery apps like Porter: a blue
| header band, white cards floating on a pale blue-grey page, navy text, and
| one big blue button per card. Green (from the logo's arrow) marks pickups,
| "live" and done; red marks drops and errors. Every load is drawn as a
| route: a green dot, a dotted line, a red pin.
|
| The older keys (primaryButton, secondaryButton, err, textCommon...) keep
| their names so every screen keeps working; only their values changed.
*/

/** Fixed colors, the same in light and dark mode. */
export const Palette = {
    black: "#000000",
    white: "#FFFFFF",
    navy: "#0F1B33",
    brandBlue: "#236CD9",
    brandGreen: "#0E9F55",
    success: "#0E9F55",
    warning: "#F59E0B",
    danger: "#E5483C",
} as const;

export const LightTheme = {
    /** The page: a pale blue-grey that white cards float on. */
    background: "#F2F5FA",
    card: "#FFFFFF",
    /** Fill inside a white card: inputs, chips, stat panels. */
    cardSecondary: "#F3F6FB",
    /** A faint edge on cards, under the soft shadow. */
    cardBorder: "#E8EDF5",
    border: "#E3E9F2",
    text: "#0F1B33",
    textInverse: "#FFFFFF",
    secondaryText: "#5E6B82",
    /** Always white (text on photos, on colored fills). */
    textCommon: "#FFFFFF",
    /** Always dark ink. */
    textCommon1: "#0F1B33",
    /** Main buttons: brand blue, with onPrimary (white) text. */
    primaryButton: "#236CD9",
    onPrimary: "#FFFFFF",
    /** Secondary buttons: a blue tint, with onSecondary (blue) text. */
    secondaryButton: "#E8F0FC",
    onSecondary: "#1F5FC2",
    accent: "#236CD9",
    accentText: "#1F5FC2",
    accentTint: "#E8F0FC",
    err: "#E5483C",
    success: "#0E9F55",
    successText: "#0B8043",
    successTint: "#E5F6EC",
    /** A green fill that white text can sit on. */
    successStrong: "#0B8043",
    warning: "#F59E0B",
    warningText: "#A15C00",
    warningTint: "#FFF3DC",
    dangerText: "#C8322A",
    dangerTint: "#FDECEA",
    /** The blue band at the top of the main screens. */
    headerBg: "#236CD9",
    onHeader: "#FFFFFF",
    onHeaderMuted: "rgba(255,255,255,0.78)",
    /** Round buttons sitting on the blue band. */
    headerButton: "rgba(255,255,255,0.18)",
    /** Route markers: green pickup, red drop, and the dotted line between. */
    pickup: "#0E9F55",
    drop: "#E5483C",
    routeLine: "#C3CCDA",
    tabInactive: "#8592A8",
    /** Shadow tint: navy, never pure black. */
    shadow: "#0F1B33",
} as const;

export const DarkTheme = {
    background: "#0B111C",
    card: "#151D2C",
    cardSecondary: "#1C2638",
    cardBorder: "#222C40",
    border: "#27324A",
    text: "#EEF2F8",
    textInverse: "#0F1B33",
    secondaryText: "#9AA6BA",
    textCommon: "#FFFFFF",
    textCommon1: "#0F1B33",
    primaryButton: "#2F7BEA",
    onPrimary: "#FFFFFF",
    secondaryButton: "#172A4A",
    onSecondary: "#8DB6F5",
    accent: "#2F7BEA",
    accentText: "#8DB6F5",
    accentTint: "#172A4A",
    err: "#FF5A4F",
    success: "#22C06E",
    successText: "#4CD68A",
    successTint: "#10291C",
    successStrong: "#15803D",
    warning: "#F5B23C",
    warningText: "#F5C04A",
    warningTint: "#2E240B",
    dangerText: "#FF7B73",
    dangerTint: "#3A1614",
    headerBg: "#13243F",
    onHeader: "#FFFFFF",
    onHeaderMuted: "rgba(255,255,255,0.72)",
    headerButton: "rgba(255,255,255,0.12)",
    pickup: "#22C06E",
    drop: "#FF5A4F",
    routeLine: "#3A465E",
    tabInactive: "#7D8AA0",
    shadow: "#000000",
} as const;

export type AppTheme = typeof LightTheme | typeof DarkTheme;

/** Corner sizes: small chips, controls, cards, big cards, the sheet, pills. */
export const Radius = {
    xs: 8,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 20,
    sheet: 24,
    pill: 999,
} as const;

/** The soft lift under every card. */
export const CardShadow = {
    shadowColor: "#0F1B33",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
} as const;

/** Stronger, for things that float over the map. */
export const FloatShadow = {
    shadowColor: "#0F1B33",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
} as const;

/** Upward, for bars stuck to the bottom of the screen. */
export const FooterShadow = {
    shadowColor: "#0F1B33",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 10,
} as const;
