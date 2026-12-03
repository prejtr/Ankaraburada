import { StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { palette, radius, spacing, useAppTheme } from '@/theme';
import { Text } from './text';

export type BadgeTone = 'demo' | 'sponsored' | 'free' | 'open' | 'closed' | 'neutral' | 'machine';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  /** Fotoğraf üzerinde okunabilirlik için yarı saydam koyu zemin */
  onImage?: boolean;
}

export function Badge({ label, tone = 'neutral', onImage }: BadgeProps) {
  const { colors, scheme } = useAppTheme();
  const { locale } = useI18n();
  const map: Record<BadgeTone, { bg: string; fg: string }> = {
    demo: {
      bg: scheme === 'dark' ? palette.gece[600] : palette.gece[100],
      fg: scheme === 'dark' ? palette.gece[50] : palette.gece[700],
    },
    sponsored: { bg: colors.sponsored, fg: palette.gece[900] },
    free: {
      bg: scheme === 'dark' ? '#1E4D3A' : '#E3F1EA',
      fg: scheme === 'dark' ? '#9FDCC0' : colors.success,
    },
    open: {
      bg: scheme === 'dark' ? '#1E4D3A' : '#E3F1EA',
      fg: scheme === 'dark' ? '#9FDCC0' : colors.success,
    },
    closed: {
      bg: scheme === 'dark' ? '#4D2320' : '#F8E4E2',
      fg: scheme === 'dark' ? '#F2A79F' : colors.danger,
    },
    neutral: { bg: colors.surfaceMuted, fg: colors.textMuted },
    machine: { bg: colors.surfaceMuted, fg: colors.textMuted },
  };
  const c =
    onImage && tone !== 'sponsored' ? { bg: 'rgba(11,19,38,0.62)', fg: palette.white } : map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]} accessibilityRole="text">
      <Text variant="label" style={{ color: c.fg }}>
        {label.toLocaleUpperCase(locale === 'tr' ? 'tr-TR' : 'en-US')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 3,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
});
