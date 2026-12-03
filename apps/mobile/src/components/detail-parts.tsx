import type { ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useI18n } from '@/i18n';
import { publicStorageUrl } from '@/lib/supabase';
import { minTouchTarget, palette, radius, spacing, useAppTheme } from '@/theme';
import { Icon, PlaceMedia, Text, type IconName } from '@/ui';

/** Başlıklı bölüm kartı */
export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.section, { borderTopColor: colors.border }]}>
      <Text variant="title3" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Yol tarifi / Ara / Web / Paylaş gibi yuvarlak eylem düğmesi */
export function ActionButton({
  icon,
  label,
  onPress,
  primary,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View
        style={[
          styles.actionIcon,
          primary
            ? { backgroundColor: colors.primary }
            : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
        ]}
      >
        <Icon name={icon} size={22} color={primary ? colors.onPrimary : colors.text} />
      </View>
      <Text variant="caption" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function InfoRow({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={18} tone="textMuted" />
      <View style={styles.flex}>{children}</View>
    </View>
  );
}

/** Fotoğraf galerisi; fotoğraf yoksa markalı yer tutucu */
export function Gallery({
  photos,
  fallbackIcon,
  height,
}: {
  photos: { id: string; path: string; blurhash: string | null; attribution: string | null }[];
  fallbackIcon?: string;
  height: number;
}) {
  const { width } = useWindowDimensions();
  const { t } = useI18n();
  if (photos.length === 0) {
    return <PlaceMedia fallbackIcon={fallbackIcon} scrim style={{ height, width }} />;
  }
  return (
    <FlatList
      data={photos}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <View style={{ width, height }}>
          <PlaceMedia
            uri={publicStorageUrl('place-media', item.path)}
            blurhash={item.blurhash}
            scrim
            style={{ width, height }}
          />
          {item.attribution ? (
            <Text variant="caption" style={styles.attribution}>
              {t('place.photoBy', { name: item.attribution })}
            </Text>
          ) : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: {
    gap: spacing[3],
    paddingTop: spacing[5],
    marginTop: spacing[5],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  action: { alignItems: 'center', gap: spacing[1], minWidth: 72 },
  actionIcon: {
    width: minTouchTarget + 8,
    height: minTouchTarget + 8,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoRow: { flexDirection: 'row', gap: spacing[3], alignItems: 'flex-start' },
  attribution: {
    position: 'absolute',
    right: spacing[3],
    bottom: spacing[3],
    color: palette.white,
    opacity: 0.85,
  },
});
