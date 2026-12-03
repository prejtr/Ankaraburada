/**
 * Ankara Burada tasarım token'ları.
 * Mobil (React Native) ve web (Tailwind) aynı değerleri kullanır.
 *
 * Marka paleti:
 *  - Andezit Gülü: Ankara taşının pembemsi tonu (ana vurgu)
 *  - Başkent Gecesi: koyu zemin / metin
 *  - Bozkır Altını: puan, rozet, sponsorlu etiketi
 *  - Travertin: açık zemin
 */

export const palette = {
  andezit: {
    50: '#FBF3F1',
    100: '#F5E1DD',
    200: '#EBC2BA',
    300: '#DC9A8E',
    400: '#C97464',
    500: '#B5584A',
    600: '#9A463A',
    700: '#7D3830',
    800: '#5F2B25',
    900: '#3F1D19',
  },
  gece: {
    50: '#EEF1F7',
    100: '#D5DBE8',
    200: '#ABB6CF',
    300: '#7C8BAF',
    400: '#4F618D',
    500: '#2E406B',
    600: '#223155',
    700: '#1A2647',
    800: '#14213D',
    900: '#0B1326',
  },
  bozkir: {
    50: '#FCF6E8',
    100: '#F7E8C4',
    200: '#EFD38D',
    300: '#E5BC5E',
    400: '#D9A441',
    500: '#BF8A2C',
    600: '#986C22',
    700: '#73511A',
    800: '#4E3712',
    900: '#2C1F0A',
  },
  travertin: {
    50: '#FBF9F5',
    100: '#F4EFE6',
    200: '#E8DFCF',
    300: '#D6C8B0',
  },
  white: '#FFFFFF',
  black: '#000000',
  success: '#2F7D5B',
  warning: '#C98A1B',
  danger: '#B8372B',
  info: '#2E6CA8',
} as const;

export type ColorScheme = 'light' | 'dark';

export const semanticColors = {
  light: {
    background: palette.travertin[100],
    surface: palette.white,
    surfaceMuted: palette.travertin[50],
    border: palette.travertin[200],
    text: palette.gece[800],
    textMuted: palette.gece[400],
    textInverse: palette.white,
    primary: palette.andezit[500],
    primaryPressed: palette.andezit[600],
    onPrimary: palette.white,
    accent: palette.bozkir[400],
    onAccent: palette.gece[900],
    sponsored: palette.bozkir[400],
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
  },
  dark: {
    background: palette.gece[900],
    surface: palette.gece[800],
    surfaceMuted: palette.gece[700],
    border: palette.gece[600],
    text: palette.travertin[100],
    textMuted: palette.gece[200],
    textInverse: palette.gece[900],
    primary: palette.andezit[400],
    primaryPressed: palette.andezit[300],
    onPrimary: palette.white,
    accent: palette.bozkir[300],
    onAccent: palette.gece[900],
    sponsored: palette.bozkir[300],
    success: '#4FAF85',
    warning: '#E3A93C',
    danger: '#E0675B',
  },
} as const satisfies Record<ColorScheme, Record<string, string>>;

export type SemanticColorName = keyof (typeof semanticColors)['light'];

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/**
 * Yazı tipleri. React Native'de özel fontlarda `fontWeight` güvenilir çalışmadığı
 * (özellikle Android) için her ağırlık ayrı bir aile adıyla yüklenir.
 * Mobil: @expo-google-fonts, Web: @fontsource (self-host).
 */
export const fontFamily = {
  sans: {
    regular: 'PlusJakartaSans_400Regular',
    medium: 'PlusJakartaSans_500Medium',
    semibold: 'PlusJakartaSans_600SemiBold',
    bold: 'PlusJakartaSans_700Bold',
    extrabold: 'PlusJakartaSans_800ExtraBold',
  },
  display: {
    semibold: 'Fraunces_600SemiBold',
    bold: 'Fraunces_700Bold',
  },
} as const;

/** Tipografi ölçeği: [aile, boyut, satır yüksekliği, harf aralığı] */
export const typography = {
  display: {
    fontFamily: fontFamily.display.bold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  title1: {
    fontFamily: fontFamily.display.semibold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  title2: { fontFamily: fontFamily.sans.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  title3: { fontFamily: fontFamily.sans.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.1 },
  body: { fontFamily: fontFamily.sans.regular, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodyStrong: {
    fontFamily: fontFamily.sans.semibold,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  callout: { fontFamily: fontFamily.sans.medium, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  caption: { fontFamily: fontFamily.sans.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  label: { fontFamily: fontFamily.sans.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
} as const;
export type TypographyVariant = keyof typeof typography;

/** Gölgeler (iOS shadow* + Android elevation) */
export const elevation = {
  card: {
    shadowColor: '#14213D',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  floating: {
    shadowColor: '#14213D',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;

/** Animasyon süreleri (ms) */
export const motion = { fast: 120, normal: 220, slow: 360 } as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  '2xl': 28,
  '3xl': 34,
} as const;

export const lineHeight = {
  tight: 1.2,
  normal: 1.45,
  relaxed: 1.6,
} as const;

/** Minimum dokunma alanı (Apple HIG 44pt, Material 48dp) */
export const minTouchTarget = 44;
