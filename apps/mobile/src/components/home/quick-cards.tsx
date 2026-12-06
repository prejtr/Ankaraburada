import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { HList } from '@/components/h-list';
import { palette, radius, spacing } from '@/theme';
import { Icon, PressableScale, Text } from '@/ui';

export interface QuickCard {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  href: Href;
  colors: readonly [string, string];
}

export const QUICK_GRADIENTS = {
  red: [palette.kirmizi[500], palette.kirmizi[700]],
  dark: [palette.gri[800], palette.gri[950]],
  deep: [palette.kirmizi[700], palette.kirmizi[900]],
  coal: [palette.gri[700], palette.gri[900]],
} as const;

/** Gerçek filtrelere giden renkli kısayol kartları. */
export function QuickCards({ items }: { items: QuickCard[] }) {
  const router = useRouter();
  return (
    <HList>
      {items.map((q) => (
        <PressableScale
          key={q.key}
          onPress={() => router.push(q.href)}
          accessibilityRole="button"
          accessibilityLabel={`${q.title}. ${q.subtitle}`}
        >
          <LinearGradient
            colors={q.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.card}
          >
            <View style={styles.bigIcon} pointerEvents="none">
              <Icon name={q.icon} size={88} strokeWidth={1.25} color="rgba(255,255,255,0.14)" />
            </View>
            <View style={styles.iconWrap}>
              <Icon name={q.icon} size={18} color={palette.white} />
            </View>
            <View style={styles.texts}>
              <Text variant="bodyStrong" style={styles.white} numberOfLines={1}>
                {q.title}
              </Text>
              <Text variant="caption" style={styles.soft} numberOfLines={2}>
                {q.subtitle}
              </Text>
            </View>
          </LinearGradient>
        </PressableScale>
      ))}
    </HList>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 164,
    height: 124,
    borderRadius: radius.lg,
    padding: spacing[3],
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  bigIcon: { position: 'absolute', right: -14, bottom: -14 },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  texts: { gap: 2 },
  white: { color: palette.white },
  soft: { color: 'rgba(255,255,255,0.8)' },
});
