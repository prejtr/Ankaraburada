import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, spacing, useAppTheme } from '@/theme';
import { LogoMark, Text } from '@/ui';

/**
 * Henüz geliştirilmemiş ekranlar için açıkça işaretlenmiş yer tutucu.
 * Gerçek veriyle çalışmayan bir ekranı tamamlanmış gibi göstermemek için kullanılır.
 */
export function ScreenPlaceholder({ title, phase }: { title: string; phase: number }) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <LogoMark size={56} />
      <Text variant="title1">{title}</Text>
      <View
        style={[styles.badge, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
      >
        <Text variant="callout" tone="textMuted">
          Geliştirme aşamasında · Aşama {phase}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    padding: spacing[6],
  },
  badge: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
