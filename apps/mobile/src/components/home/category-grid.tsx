import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { elevation, radius, spacing, useAppTheme } from '@/theme';
import { Icon, PressableScale, Text } from '@/ui';

export interface GridCategory {
  key: string;
  label: string;
  icon: string;
  onPress: () => void;
  /** "Tümü" gibi vurgulu kutu */
  strong?: boolean;
}

const COLS = 4;
const GAP = spacing[2];

/** 4 sütunlu kategori ızgarası; beyaz bir kart içinde. */
export function CategoryGrid({ items }: { items: GridCategory[] }) {
  const { colors, scheme } = useAppTheme();
  const { width } = useWindowDimensions();
  const inner = Math.min(width, 520) - spacing[4] * 2 - spacing[3] * 2;
  const cell = Math.floor((inner - GAP * (COLS - 1)) / COLS);
  const soft = scheme === 'dark' ? 'rgba(227,10,23,0.18)' : '#FEF2F2';

  return (
    <View
      style={[
        styles.card,
        elevation.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {items.map((c) => (
        <PressableScale
          key={c.key}
          onPress={c.onPress}
          accessibilityRole="button"
          accessibilityLabel={c.label}
          style={[styles.cell, { width: cell }]}
        >
          <View style={[styles.icon, { backgroundColor: c.strong ? colors.primary : soft }]}>
            <Icon name={c.icon} size={24} color={c.strong ? '#FFFFFF' : colors.primary} />
          </View>
          <Text variant="caption" align="center" numberOfLines={2} style={styles.label}>
            {c.label}
          </Text>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing[4],
    padding: spacing[3],
    borderRadius: radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: GAP,
    rowGap: spacing[4],
  },
  cell: { alignItems: 'center', gap: spacing[2] },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { minHeight: 32 },
});
