import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { minTouchTarget, spacing, useAppTheme } from '@/theme';
import { Icon, Text, type IconName } from '@/ui';

export function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.group}>
      {title ? (
        <Text variant="label" tone="textMuted" style={styles.groupTitle}>
          {title.toLocaleUpperCase()}
        </Text>
      ) : null}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

export function SettingsRow({
  icon,
  label,
  value,
  onPress,
  danger,
  right,
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  right?: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.row,
        { opacity: pressed ? 0.6 : 1, borderBottomColor: colors.border },
      ]}
    >
      <Icon name={icon} size={20} tone={danger ? 'danger' : 'text'} />
      <Text variant="body" tone={danger ? 'danger' : 'text'} style={styles.label}>
        {label}
      </Text>
      {right ?? (
        <>
          {value ? (
            <Text variant="callout" tone="textMuted">
              {value}
            </Text>
          ) : null}
          {onPress ? <Icon name="chevron-right" size={18} tone="textMuted" /> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[2] },
  groupTitle: { paddingHorizontal: spacing[2] },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: minTouchTarget + 8,
    paddingHorizontal: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { flex: 1 },
});
