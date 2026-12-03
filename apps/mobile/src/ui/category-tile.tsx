import { StyleSheet, View } from 'react-native';
import { radius, spacing, useAppTheme } from '@/theme';
import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export interface CategoryTileProps {
  label: string;
  icon: string;
  /** Kategorinin veritabanındaki rengi (#RRGGBB) */
  color?: string | null;
  onPress?: () => void;
}

export function CategoryTile({ label, icon, color, onPress }: CategoryTileProps) {
  const { colors, scheme } = useAppTheme();
  const base = color ?? colors.primary;
  // Koyu temada koyu kategori renklerini okunur olacak kadar aç
  const tint = scheme === 'dark' && luminance(base) < 0.3 ? mix(base, '#FFFFFF', 0.55) : base;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.root}
    >
      <View style={[styles.circle, { backgroundColor: `${tint}1F`, borderColor: `${tint}33` }]}>
        <Icon name={icon} size={24} color={tint} />
      </View>
      <Text variant="caption" align="center" numberOfLines={2} style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { width: 80, alignItems: 'center', gap: spacing[2] },
  circle: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  label: { minHeight: 32 },
});

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) =>
    Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
}
