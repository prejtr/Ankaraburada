import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import type { AdRow } from '@/data/schemas';
import { useI18n } from '@/i18n';
import { openWebsite } from '@/lib/external';
import { publicStorageUrl } from '@/lib/supabase';
import { track } from '@/lib/tracker';
import { radius, spacing, useAppTheme } from '@/theme';
import { Badge, Icon, PlaceMedia, PressableScale, Text } from '@/ui';

/**
 * Reklam kartı. Her zaman "Reklam" etiketi ve reklamveren adıyla gösterilir;
 * gösterim ve tıklama ölçülür.
 */
export function AdCard({ ad }: { ad: AdRow }) {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();

  useEffect(() => {
    track({
      kind: 'impression',
      subject_type: 'advertisement',
      subject_id: ad.ad_id,
      placement_key: ad.placement_key,
    });
  }, [ad.ad_id, ad.placement_key]);

  const open = () => {
    track({
      kind: 'click',
      subject_type: 'advertisement',
      subject_id: ad.ad_id,
      placement_key: ad.placement_key,
    });
    if (ad.link_type === 'place' && ad.place_slug) router.push(`/place/${ad.place_slug}`);
    else if (ad.link_type === 'event' && ad.event_slug) router.push(`/event/${ad.event_slug}`);
    else if (ad.url) void openWebsite(ad.url);
  };

  return (
    <PressableScale
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`${t('common.ad')}: ${ad.title}`}
      testID={`ad-${ad.ad_id}`}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <PlaceMedia uri={publicStorageUrl('place-media', ad.image_path)} style={styles.image} />
      <View style={styles.body}>
        <View style={styles.row}>
          <Badge label={t('common.ad')} tone="neutral" />
          <Text variant="caption" tone="textMuted" numberOfLines={1} style={styles.flex}>
            {t('common.adBy', { name: ad.advertiser_name })}
          </Text>
        </View>
        <Text variant="title3" numberOfLines={2}>
          {ad.title}
        </Text>
        <View style={styles.row}>
          <Text variant="callout" tone="primary">
            {ad.cta_label || t('common.learnMore')}
          </Text>
          <Icon name="chevron-right" size={16} color={colors.primary} />
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 2.4 },
  body: { padding: spacing[3], gap: spacing[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  flex: { flex: 1 },
});
