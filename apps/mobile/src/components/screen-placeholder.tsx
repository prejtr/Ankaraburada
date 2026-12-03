import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fontSize, radius, spacing, useAppTheme } from '@/theme';

/**
 * Henüz geliştirilmemiş ekranlar için açıkça işaretlenmiş yer tutucu.
 * Gerçek veriyle çalışmayan bir ekranı tamamlanmış gibi göstermemek için kullanılır.
 */
export function ScreenPlaceholder({ title, phase }: { title: string; phase: number }) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <View
        style={[styles.badge, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
      >
        <Text style={{ color: colors.textMuted, fontSize: fontSize.sm }}>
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
  title: { fontSize: fontSize['2xl'], fontWeight: '700' },
  badge: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
