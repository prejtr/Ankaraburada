import { formatPrice } from '@ab/utils';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton, DetailSection, InfoRow } from '@/components/detail-parts';
import { MiniMap } from '@/components/mini-map';
import { useEventDetail } from '@/data/detail';
import { errorMessageKey } from '@/data/errors';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { openDirections, openWebsite, sharePlace } from '@/lib/external';
import { publicStorageUrl } from '@/lib/supabase';
import { minTouchTarget, palette, radius, spacing, useAppTheme } from '@/theme';
import { Badge, EmptyState, ErrorState, Icon, PlaceMedia, Skeleton, Text, TopBar } from '@/ui';

export default function EventDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();
  const query = useEventDetail(slug);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const event = query.data;
  if (query.isPending || query.error || !event) {
    return (
      <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
        <TopBar onBack={back} />
        {query.isPending ? (
          <View style={styles.loading}>
            <Skeleton height={200} radius={radius.xl} />
            <Skeleton width="70%" height={28} />
          </View>
        ) : query.error ? (
          <ErrorState
            message={t(errorMessageKey(query.error))}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <EmptyState icon="search" title={t('event.notFound')} />
        )}
      </SafeAreaView>
    );
  }

  const tag = locale === 'tr' ? 'tr-TR' : 'en-US';
  const dt = new Intl.DateTimeFormat(tag, {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  });
  const time = new Intl.DateTimeFormat(tag, { timeStyle: 'short', timeZone: 'Europe/Istanbul' });
  const when = event.ends_at
    ? `${dt.format(new Date(event.starts_at))} – ${time.format(new Date(event.ends_at))}`
    : dt.format(new Date(event.starts_at));
  const district = event.district_id
    ? taxonomy.data?.districtById.get(event.district_id)
    : undefined;
  const price = event.is_free
    ? t('events.free')
    : event.price_from != null
      ? t('events.fromPrice', { price: formatPrice(event.price_from, locale) })
      : null;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing[10] }}>
        <View>
          <PlaceMedia
            uri={publicStorageUrl('place-media', event.cover_path)}
            fallbackIcon="calendar-days"
            scrim
            style={{ height: 260 + insets.top }}
          />
          <View style={[styles.heroBar, { top: insets.top + spacing[2] }]}>
            <Pressable
              onPress={back}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              style={styles.round}
            >
              <Icon name="chevron-left" size={22} color={palette.white} />
            </Pressable>
            <Pressable
              onPress={() => void sharePlace(event.title, `/event/${event.slug}`)}
              accessibilityRole="button"
              accessibilityLabel={t('place.share')}
              style={styles.round}
            >
              <Icon name="share-2" size={22} color={palette.white} />
            </Pressable>
          </View>
        </View>
        <View style={[styles.body, { backgroundColor: colors.background }]}>
          <View style={styles.badges}>
            {event.is_demo ? <Badge label={t('common.demoContent')} tone="demo" /> : null}
            {event.is_free ? <Badge label={t('common.free')} tone="free" /> : null}
            {event.translation_status === 'machine' ? (
              <Badge label={t('common.machineTranslated')} tone="machine" />
            ) : null}
          </View>
          <Text variant="title1" accessibilityRole="header">
            {event.title}
          </Text>
          {event.summary ? (
            <Text variant="callout" tone="textMuted">
              {event.summary}
            </Text>
          ) : null}

          <View style={styles.actions}>
            {event.ticket_url ? (
              <ActionButton
                icon="ticket"
                label={t('event.tickets')}
                primary
                onPress={() => void openWebsite(event.ticket_url!)}
              />
            ) : null}
            {event.lat != null && event.lng != null ? (
              <ActionButton
                icon="navigation"
                label={t('place.directions')}
                primary={!event.ticket_url}
                onPress={() =>
                  void openDirections(event.lat!, event.lng!, event.venue_name ?? event.title)
                }
              />
            ) : null}
            {event.place_slug ? (
              <ActionButton
                icon="map-pin"
                label={t('event.goToPlace')}
                onPress={() => router.push(`/place/${event.place_slug}`)}
              />
            ) : null}
          </View>

          <DetailSection title={t('event.when')}>
            <InfoRow icon="calendar-days">
              <Text variant="body">{when}</Text>
            </InfoRow>
            {price ? (
              <InfoRow icon="ticket">
                <Text variant="body" tone={event.is_free ? 'success' : 'text'}>
                  {price}
                </Text>
              </InfoRow>
            ) : null}
            {event.organizer ? (
              <InfoRow icon="info">
                <Text variant="body">
                  {t('event.organizer')}: {event.organizer}
                </Text>
              </InfoRow>
            ) : null}
          </DetailSection>

          {event.description ? (
            <DetailSection title={t('place.about')}>
              <Text variant="body">{event.description}</Text>
            </DetailSection>
          ) : null}

          {event.venue_name || event.address || (event.lat != null && event.lng != null) ? (
            <DetailSection title={t('event.where')}>
              <InfoRow icon="map-pin">
                {event.venue_name ? <Text variant="bodyStrong">{event.venue_name}</Text> : null}
                <Text variant="callout" tone="textMuted">
                  {[event.address, district?.name].filter(Boolean).join(' · ')}
                </Text>
              </InfoRow>
              {event.lat != null && event.lng != null ? (
                <MiniMap lat={event.lat} lng={event.lng} title={event.venue_name ?? event.title} />
              ) : null}
            </DetailSection>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { padding: spacing[4], gap: spacing[3] },
  heroBar: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  round: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,19,38,0.5)',
  },
  body: {
    marginTop: -spacing[6],
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[2],
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] },
  actions: { flexDirection: 'row', gap: spacing[2], marginTop: spacing[4] },
});
