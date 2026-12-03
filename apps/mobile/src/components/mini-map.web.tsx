import { StyleSheet, View } from 'react-native';
import { useI18n } from '@/i18n';
import { radius, spacing, useAppTheme } from '@/theme';
import { Icon, Text } from '@/ui';

/** Web önizlemesi: react-native-maps web'de çalışmaz; koordinatı açıkça gösteririz. */
export function MiniMap({ lat, lng }: { lat: number; lng: number; title: string }) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  return (
    <View
      style={[styles.root, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
    >
      <Icon name="map-pin" size={28} tone="primary" />
      <Text variant="caption" tone="textMuted">
        {lat.toFixed(5)}, {lng.toFixed(5)}
      </Text>
      <Text variant="caption" tone="textMuted" align="center">
        {t('map.webUnsupported')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 160,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
    padding: spacing[4],
  },
});
