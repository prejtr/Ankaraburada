/**
 * Ankara Burada tasarım token'ları.
 * Mobil (React Native) ve web (Tailwind) aynı değerleri kullanır.
 *
 * Marka paleti (beyaz + kırmızı ağırlıklı):
 *  - Kırmızı: ana vurgu (Türk bayrağı kırmızısı #E30A17; üzerinde beyaz metin WCAG AA)
 *  - Gri: nötr metin, kenarlık ve koyu tema zeminleri
 *  - Bozkır Altını: yalnızca puan yıldızı ve "Sponsorlu" etiketi
 */

export const palette = {
  kirmizi: {
    50: '#FEF2F2',
    100: '#FDE3E4',
    200: '#FBCBCD',
    300: '#F6A3A6',
    400: '#EE5A5F',
    500: '#E30A17',
    600: '#C4161C',
    700: '#A01217',
    800: '#7F1115',
    900: '#4D0A0D',
  },
  gri: {
    50: '#F6F6F7',
    100: '#EDEDEF',
    200: '#E4E4E7',
    300: '#D4D4D8',
    400: '#A1A1AA',
    500: '#71717A',
    600: '#5E5E66',
    700: '#3F3F46',
    800: '#27272A',
    900: '#18181B',
    950: '#111113',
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
  white: '#FFFFFF',
  black: '#000000',
  success: '#1F7A4D',
  warning: '#B7791F',
  danger: '#C4161C',
  info: '#2563A8',
} as const;

export type ColorScheme = 'light' | 'dark';

export const semanticColors = {
  light: {
    background: palette.white,
    surface: palette.white,
    surfaceMuted: palette.gri[50],
    border: palette.gri[200],
    text: palette.gri[900],
    textMuted: palette.gri[600],
    textInverse: palette.white,
    primary: palette.kirmizi[500],
    primaryPressed: palette.kirmizi[600],
    onPrimary: palette.white,
    accent: palette.bozkir[400],
    onAccent: palette.gri[900],
    sponsored: palette.bozkir[400],
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
  },
  dark: {
    background: palette.gri[950],
    surface: '#1B1B1E',
    surfaceMuted: palette.gri[800],
    border: '#2E2E33',
    text: '#FAFAFA',
    textMuted: palette.gri[400],
    textInverse: palette.gri[900],
    primary: palette.kirmizi[500],
    primaryPressed: palette.kirmizi[400],
    onPrimary: palette.white,
    accent: palette.bozkir[300],
    onAccent: palette.gri[900],
    sponsored: palette.bozkir[300],
    success: '#4ADE80',
    warning: '#F5B544',
    danger: '#F87171',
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
    shadowColor: '#18181B',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  floating: {
    shadowColor: '#18181B',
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
