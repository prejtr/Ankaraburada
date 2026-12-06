import { Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { Icon } from './icon';
import { Text } from './text';

export function SectionHeader({
  title,
  subtitle,
  onSeeAll,
}: {
  title: string;
  subtitle?: string;
  onSeeAll?: () => void;
}) {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  return (
    <View style={styles.root}>
      <View style={styles.titles}>
        <View style={styles.titleRow}>
          <View style={[styles.accent, { backgroundColor: colors.primary }]} />
          <Text variant="title2" accessibilityRole="header" style={styles.flex}>
            {title}
          </Text>
        </View>
        {subtitle ? (
          <Text variant="callout" tone="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onSeeAll ? (
        <Pressable
          onPress={onSeeAll}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`${t('common.seeAll')}: ${title}`}
          style={styles.seeAll}
        >
          <Text variant="callout" tone="primary">
            {t('common.seeAll')}
          </Text>
          <Icon name="chevron-right" size={16} tone="primary" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  titles: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  accent: { width: 4, height: 22, borderRadius: 2 },
  flex: { flexShrink: 1 },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: spacing[1] },
});
