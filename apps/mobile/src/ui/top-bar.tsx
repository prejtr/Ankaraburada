import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { minTouchTarget, spacing, useAppTheme } from '@/theme';
import { Icon } from './icon';
import { Text } from './text';

/** Alt ekranlar için üst çubuk: geri düğmesi + başlık + isteğe bağlı sağ içerik */
export function TopBar({
  title,
  onBack,
  right,
}: {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  return (
    <View style={styles.root}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Icon name="chevron-left" size={22} />
        </Pressable>
      ) : null}
      {title ? (
        <Text variant="title3" numberOfLines={1} accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      ) : right ? null : (
        <View style={styles.title} />
      )}
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    minHeight: minTouchTarget + 8,
  },
  back: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  title: { flex: 1 },
});
