import { formatPrice, formatRating } from '@ab/utils';
import type { MessageKey } from '@ab/i18n';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton, DetailSection, Gallery, InfoRow } from '@/components/detail-parts';
import { MiniMap } from '@/components/mini-map';
import { usePlaceDetail } from '@/data/detail';
import type { PlaceDetail } from '@/data/detail-schemas';
import { useMyReview } from '@/data/community';
import { errorMessageKey } from '@/data/errors';
import { useFavoriteToggle } from '@/data/favorites';
import { istanbulNow, todayStatus, weekTable } from '@/data/hours';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { callPhone, openDirections, openWebsite, sharePlace } from '@/lib/external';
import { track } from '@/lib/tracker';
import { minTouchTarget, palette, radius, spacing, useAppTheme } from '@/theme';
import { Badge, Button, EmptyState, ErrorState, Icon, Skeleton, Text, TopBar } from '@/ui';

const HERO = 300;

const SOURCE_KEYS: Record<string, MessageKey> = {
  demo: 'place.sourceDemo',
  editorial: 'place.sourceEditorial',
  official_website: 'place.sourceOfficial',
  business: 'place.sourceBusiness',
  user_suggestion: 'place.sourceUser',
  open_data: 'place.sourceOpenData',
};

export default function PlaceDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const query = usePlaceDetail(slug);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (query.isPending || query.error || !query.data) {
    return (
      <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
        <TopBar onBack={back} />
        {query.isPending ? (
          <View style={styles.loading} testID="place-loading">
            <Skeleton height={220} radius={radius.xl} />
            <Skeleton width="70%" height={28} />
            <Skeleton width="45%" height={16} />
          </View>
        ) : query.error ? (
          <ErrorState
            message={t(errorMessageKey(query.error))}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <EmptyState icon="search" title={t('place.notFound')} />
        )}
      </SafeAreaView>
    );
  }

  return <PlaceDetailView place={query.data} onBack={back} />;
}

function PlaceDetailView({ place, onBack }: { place: PlaceDetail; onBack: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();
  const fav = useFavoriteToggle();
  const isFav = fav.isFavorite(place.id);
  const myReview = useMyReview(place.id);
  const category = taxonomy.data?.categoryById.get(place.primary_category_id);
  const district = taxonomy.data?.districtById.get(place.district_id);
  const dateTag = locale === 'tr' ? 'tr-TR' : 'en-US';

  // İşletme istatistikleri için görüntüleme (cihaz başına 30 dakikada bir sayılır)
  useEffect(() => {
    track({ kind: 'view', place_id: place.id });
  }, [place.id]);
  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(dateTag, { dateStyle: 'medium', timeZone: 'Europe/Istanbul' }).format(
      new Date(iso),
    );

  const now = istanbulNow();
  const status = todayStatus(place.hours, place.hour_exceptions, now);
  const statusText =
    status.kind === 'open'
      ? status.until
        ? t('place.openUntil', { time: status.until })
        : t('common.openNow')
      : status.kind === 'closed'
        ? status.closedAllDay
          ? t('place.closedToday')
          : t('place.closedNow')
        : t('place.hoursUnknown');
  const rating = formatRating(place.rating_avg, place.rating_count, locale);
  const about = place.description ?? place.short_description;

  const attrValue = (a: PlaceDetail['attributes'][number]) => {
    if (a.type === 'boolean') return a.value === true ? t('place.yes') : t('place.no');
    if (a.type === 'enum' && typeof a.value === 'string') {
      const key = `attr.${a.value}` as MessageKey;
      const label = t(key);
      return label === key ? a.value : label;
    }
    if (a.key === 'price_level' && typeof a.value === 'number') return '₺'.repeat(a.value);
    return String(a.value);
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing[10] }}>
        <View>
          <Gallery photos={place.photos} fallbackIcon={category?.icon} height={HERO + insets.top} />
          <View style={[styles.heroBar, { top: insets.top + spacing[2] }]}>
            <RoundButton icon="chevron-left" label={t('common.back')} onPress={onBack} />
            <View style={styles.heroRight}>
              <RoundButton
                icon="heart"
                label={isFav ? t('favorites.remove') : t('favorites.add')}
                selected={isFav}
                onPress={() => fav.toggle(place.id)}
              />
              <RoundButton
                icon="share-2"
                label={t('place.share')}
                onPress={() => void sharePlace(place.name, `/place/${place.slug}`)}
              />
            </View>
          </View>
        </View>

        <View style={[styles.body, { backgroundColor: colors.background }]}>
          <View style={styles.badges}>
            {place.is_demo ? <Badge label={t('common.demoContent')} tone="demo" /> : null}
            {place.is_free ? <Badge label={t('common.free')} tone="free" /> : null}
            {place.translation_status === 'machine' ? (
              <Badge label={t('common.machineTranslated')} tone="machine" />
            ) : null}
          </View>
          <Text variant="title1" accessibilityRole="header">
            {place.name}
          </Text>
          <Text variant="callout" tone="textMuted">
            {[category?.name, district?.name].filter(Boolean).join(' · ')}
          </Text>
          <View style={styles.metaRow}>
            {rating ? (
              <View style={styles.metaItem}>
                <Icon
                  name="star"
                  size={16}
                  color={palette.bozkir[400]}
                  fill={palette.bozkir[400]}
                />
                <Text variant="callout">{rating}</Text>
              </View>
            ) : null}
            <View style={styles.metaItem}>
              <Icon
                name="clock"
                size={16}
                tone={status.kind === 'open' ? 'success' : 'textMuted'}
              />
              <Text variant="callout" tone={status.kind === 'open' ? 'success' : 'textMuted'}>
                {statusText}
              </Text>
            </View>
          </View>

          {place.translation_status === 'missing' && locale !== 'tr' ? (
            <Text variant="caption" tone="textMuted">
              {t('place.translationMissing')}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <ActionButton
              icon="navigation"
              label={t('place.directions')}
              primary
              onPress={() => {
                track({ kind: 'direction', place_id: place.id });
                void openDirections(place.lat, place.lng, place.name);
              }}
            />
            {place.phone ? (
              <ActionButton
                icon="phone"
                label={t('place.call')}
                onPress={() => {
                  track({ kind: 'phone', place_id: place.id });
                  void callPhone(place.phone!);
                }}
              />
            ) : null}
            {place.website ? (
              <ActionButton
                icon="globe"
                label={t('place.website')}
                onPress={() => {
                  track({ kind: 'website', place_id: place.id });
                  void openWebsite(place.website!);
                }}
              />
            ) : null}
          </View>

          {about ? (
            <DetailSection title={t('place.about')}>
              <Text variant="body">{about}</Text>
            </DetailSection>
          ) : null}

          <DetailSection title={t('place.hours')}>
            {place.hours.length === 0 ? (
              <Text variant="callout" tone="textMuted">
                {t('place.noHours')}
              </Text>
            ) : (
              weekTable(place.hours).map((row) => {
                const isToday = row.weekday === now.weekday;
                return (
                  <View key={row.weekday} style={styles.hourRow}>
                    <Text variant={isToday ? 'bodyStrong' : 'body'}>
                      {t(`weekdays.${row.weekday}` as MessageKey)}
                      {isToday ? ` · ${t('place.today')}` : ''}
                    </Text>
                    <Text
                      variant={isToday ? 'bodyStrong' : 'body'}
                      tone={row.ranges.length ? 'text' : 'textMuted'}
                    >
                      {row.allDay
                        ? t('place.open24')
                        : row.ranges.length
                          ? row.ranges.join(', ')
                          : t('place.closedDay')}
                    </Text>
                  </View>
                );
              })
            )}
            {place.hour_exceptions.length > 0 ? (
              <View style={styles.gapSm}>
                <Text variant="bodyStrong">{t('place.specialDays')}</Text>
                {place.hour_exceptions.map((e) => (
                  <Text key={e.date} variant="callout" tone="textMuted">
                    {fmtDate(e.date)}:{' '}
                    {e.is_closed ? t('place.closedDay') : `${e.opens}–${e.closes}`}
                    {e.note ? ` (${e.note})` : ''}
                  </Text>
                ))}
              </View>
            ) : null}
          </DetailSection>

          {place.is_free || place.prices.length > 0 ? (
            <DetailSection title={t('place.prices')}>
              {place.is_free ? (
                <Text variant="bodyStrong" tone="success">
                  {t('place.freeEntry')}
                </Text>
              ) : null}
              {place.prices.map((p) => (
                <View key={p.id} style={styles.hourRow}>
                  <Text variant="body">{p.label ?? '—'}</Text>
                  <Text variant="bodyStrong">
                    {p.amount == null
                      ? t('place.priceOnRequest')
                      : formatPrice(p.amount, locale, p.currency)}
                  </Text>
                </View>
              ))}
              {place.prices.length > 0 ? (
                <Text variant="caption" tone="textMuted">
                  {t('place.pricesNote')}
                </Text>
              ) : null}
            </DetailSection>
          ) : null}

          {place.amenities.length > 0 ? (
            <DetailSection title={t('place.amenities')}>
              <View style={styles.wrap}>
                {place.amenities.map((a) => (
                  <View
                    key={a.key}
                    style={[
                      styles.amenity,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Icon name={a.icon} size={16} />
                    <Text variant="callout">{a.name}</Text>
                  </View>
                ))}
              </View>
            </DetailSection>
          ) : null}

          {place.attributes.length > 0 ? (
            <DetailSection title={t('place.features')}>
              {place.attributes.map((a) => (
                <View key={a.key} style={styles.hourRow}>
                  <Text variant="body" style={styles.flex}>
                    {a.label}
                  </Text>
                  <Text variant="bodyStrong">{attrValue(a)}</Text>
                </View>
              ))}
            </DetailSection>
          ) : null}

          <DetailSection title={t('place.location')}>
            <InfoRow icon="map-pin">
              <Text variant="body">{place.address}</Text>
              {place.directions_note ? (
                <Text variant="callout" tone="textMuted">
                  {place.directions_note}
                </Text>
              ) : null}
            </InfoRow>
            <MiniMap lat={place.lat} lng={place.lng} title={place.name} />
          </DetailSection>

          {place.events.length > 0 ? (
            <DetailSection title={t('place.upcomingHere')}>
              {place.events.map((e) => (
                <Pressable
                  key={e.id}
                  onPress={() => router.push(`/event/${e.slug}`)}
                  accessibilityRole="button"
                  style={styles.hourRow}
                >
                  <View style={styles.flex}>
                    <Text variant="bodyStrong">{e.title}</Text>
                    <Text variant="caption" tone="textMuted">
                      {new Intl.DateTimeFormat(dateTag, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: 'Europe/Istanbul',
                      }).format(new Date(e.starts_at))}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={18} tone="textMuted" />
                </Pressable>
              ))}
            </DetailSection>
          ) : null}

          <DetailSection title={t('place.reviews')}>
            {place.reviews.length === 0 ? (
              <Text variant="callout" tone="textMuted">
                {t('place.noReviews')}
              </Text>
            ) : (
              place.reviews.map((r) => (
                <View
                  key={r.id}
                  style={[
                    styles.review,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.metaRow}>
                    <Text variant="bodyStrong">{r.author || '—'}</Text>
                    <View style={styles.metaItem}>
                      <Icon
                        name="star"
                        size={14}
                        color={palette.bozkir[400]}
                        fill={palette.bozkir[400]}
                      />
                      <Text variant="caption">{r.rating}</Text>
                    </View>
                    <Text variant="caption" tone="textMuted">
                      {fmtDate(r.created_at)}
                    </Text>
                  </View>
                  <Text variant="body">{r.body}</Text>
                  {r.reply ? (
                    <View style={[styles.reply, { borderLeftColor: colors.primary }]}>
                      <Text variant="caption" tone="primary">
                        {t('place.businessReply')}
                      </Text>
                      <Text variant="callout">{r.reply.body}</Text>
                    </View>
                  ) : null}
                  {r.id !== myReview.data?.id ? (
                    <View style={styles.reviewActions}>
                      <Pressable
                        hitSlop={8}
                        accessibilityRole="button"
                        onPress={() =>
                          router.push({
                            pathname: '/report',
                            params: { type: 'review', id: r.id, name: r.author },
                          })
                        }
                        style={styles.reviewAction}
                      >
                        <Icon name="flag" size={14} tone="textMuted" />
                        <Text variant="caption" tone="textMuted">
                          {t('place.reportReview')}
                        </Text>
                      </Pressable>
                      <Pressable
                        hitSlop={8}
                        accessibilityRole="button"
                        onPress={() =>
                          router.push({
                            pathname: '/block',
                            params: { review: r.id, name: r.author },
                          })
                        }
                        style={styles.reviewAction}
                      >
                        <Icon name="ban" size={14} tone="textMuted" />
                        <Text variant="caption" tone="textMuted">
                          {t('place.blockUser')}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              ))
            )}
            <Button
              label={myReview.data ? t('place.editReview') : t('place.writeReview')}
              variant="secondary"
              fullWidth
              onPress={() => router.push(`/review/${place.slug}`)}
            />
          </DetailSection>

          <DetailSection title={t('place.source')}>
            <InfoRow icon="info">
              <Text variant="callout">
                {t(SOURCE_KEYS[place.source_type] ?? 'place.sourceEditorial')}
              </Text>
              {place.source_url ? (
                <Pressable
                  onPress={() => void openWebsite(place.source_url!)}
                  accessibilityRole="link"
                >
                  <Text variant="callout" tone="primary">
                    {t('place.sourceLink')}
                  </Text>
                </Pressable>
              ) : null}
            </InfoRow>
            <InfoRow icon="badge-check">
              <Text variant="callout">
                {t('place.verifiedAt')}:{' '}
                {place.last_verified_at
                  ? fmtDate(place.last_verified_at)
                  : t('place.neverVerified')}
              </Text>
              <Text variant="caption" tone="textMuted">
                {t('place.lastUpdated')}: {fmtDate(place.updated_at)}
              </Text>
            </InfoRow>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/report',
                  params: { type: 'place', id: place.id, name: place.name },
                })
              }
              accessibilityRole="button"
              style={styles.reportLink}
            >
              <Icon name="flag" size={16} tone="textMuted" />
              <Text variant="callout" tone="textMuted">
                {t('place.reportIssue')}
              </Text>
            </Pressable>
          </DetailSection>
        </View>
      </ScrollView>
    </View>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
  selected,
}: {
  icon: 'chevron-left' | 'share-2' | 'heart';
  label: string;
  onPress: () => void;
  selected?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={6}
      style={styles.round}
    >
      <Icon
        name={icon}
        size={22}
        color={selected ? palette.kirmizi[400] : palette.white}
        fill={selected ? palette.kirmizi[400] : 'none'}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  reviewActions: { flexDirection: 'row', gap: spacing[4], marginTop: spacing[1] },
  reviewAction: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 28 },
  flex: { flex: 1 },
  loading: { padding: spacing[4], gap: spacing[3] },
  heroBar: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroRight: { flexDirection: 'row', gap: spacing[2] },
  reportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2],
  },
  round: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,8,10,0.5)',
  },
  body: {
    marginTop: -spacing[6],
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[2],
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing[3] },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  actions: { flexDirection: 'row', gap: spacing[2], marginTop: spacing[4] },
  hourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[3],
  },
  gapSm: { gap: spacing[1], marginTop: spacing[2] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  amenity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  review: { gap: spacing[2], padding: spacing[3], borderRadius: radius.lg, borderWidth: 1 },
  reply: { borderLeftWidth: 3, paddingLeft: spacing[3], gap: 2 },
});
