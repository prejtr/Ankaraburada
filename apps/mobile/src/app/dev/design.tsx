import { Redirect } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { useI18n } from '@/i18n';
import { spacing } from '@/theme';
import {
  Badge,
  Button,
  CategoryTile,
  Chip,
  EmptyState,
  ErrorState,
  Logo,
  PlaceCard,
  PlaceCardSkeleton,
  Screen,
  SearchField,
  SectionHeader,
  Text,
  type PlaceCardData,
} from '@/ui';

/**
 * TASARIM GALERİSİ — yalnızca geliştirme sürümünde açılır (/dev/design).
 * Buradaki kartlar bileşenleri göstermek içindir; içerikler kurgusaldır ve "Demo" etiketlidir.
 */
const SAMPLE: PlaceCardData[] = [
  {
    id: '1',
    name: 'Demo Kent Müzesi',
    subtitle: 'Müze · Altındağ',
    categoryIcon: 'building-2',
    ratingAvg: 4.6,
    ratingCount: 128,
    isOpen: true,
    distanceM: 2380,
    isDemo: true,
  },
  {
    id: '2',
    name: 'Demo Kent Parkı',
    subtitle: 'Park · Çankaya',
    categoryIcon: 'trees',
    ratingAvg: 4.2,
    ratingCount: 54,
    isOpen: true,
    isFree: true,
    distanceM: 342,
    isDemo: true,
  },
  {
    id: '3',
    name: 'Demo Kahve Evi',
    subtitle: 'Kafe · Çankaya',
    categoryIcon: 'coffee',
    ratingAvg: 4.8,
    ratingCount: 12,
    isOpen: false,
    distanceM: 2102,
    isDemo: true,
    isSponsored: true,
  },
];

export default function DesignGallery() {
  const { t, locale, setLocale } = useI18n();
  const [selected, setSelected] = useState<string[]>(['free']);
  const [fav, setFav] = useState<string[]>(['2']);
  if (!__DEV__) return <Redirect href="/" />;

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <Screen>
      <View style={styles.pad}>
        <Logo />
        <Text variant="caption" tone="textMuted">
          Tasarım galerisi · yalnızca geliştirme
        </Text>
      </View>

      <View style={styles.pad}>
        <SearchField onPressAsButton={() => {}} onPressFilter={() => {}} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hList}
      >
        {[
          ['compass', 'Gezilecek Yerler', '#E30A17'],
          ['building-2', 'Müzeler', '#E30A17'],
          ['trees', 'Parklar ve Bahçeler', '#E30A17'],
          ['coffee', 'Kafeler', '#E30A17'],
          ['tent', 'Kamp Alanları', '#E30A17'],
          ['baby', 'Çocuklarla', '#E30A17'],
        ].map(([icon, label, color]) => (
          <CategoryTile key={label} icon={icon!} label={label!} color={color} />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hList}
      >
        {[
          ['free', t('common.free'), 'badge-check'],
          ['open', t('common.openNow'), 'clock'],
          ['cankaya', 'Çankaya', 'map-pin'],
        ].map(([id, label, icon]) => (
          <Chip
            key={id}
            label={label!}
            icon={icon as 'clock'}
            selected={selected.includes(id!)}
            onPress={() => setSelected(toggle(selected, id!))}
          />
        ))}
      </ScrollView>

      <View style={styles.pad}>
        <SectionHeader title={t('home.featured')} />
      </View>
      <View style={styles.pad}>
        <PlaceCard
          variant="feature"
          place={SAMPLE[0]!}
          isFavorite={fav.includes('1')}
          onToggleFavorite={() => setFav(toggle(fav, '1'))}
        />
      </View>

      <View style={styles.pad}>
        <SectionHeader
          title={t('home.popular')}
          subtitle={t('home.todayInAnkara')}
          onSeeAll={() => {}}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hList}
      >
        {SAMPLE.map((p) => (
          <PlaceCard
            key={p.id}
            place={p}
            isFavorite={fav.includes(p.id)}
            onToggleFavorite={() => setFav(toggle(fav, p.id))}
          />
        ))}
        <PlaceCardSkeleton />
      </ScrollView>

      <View style={[styles.pad, styles.gap]}>
        <SectionHeader title={t('home.newlyAdded')} />
        {SAMPLE.map((p) => (
          <PlaceCard key={p.id} variant="row" place={p} />
        ))}
      </View>

      <View style={[styles.pad, styles.wrap]}>
        <Badge label={t('common.sponsored')} tone="sponsored" />
        <Badge label={t('common.demoContent')} tone="demo" />
        <Badge label={t('common.free')} tone="free" />
        <Badge label={t('common.openNow')} tone="open" />
        <Badge label={t('common.closed')} tone="closed" />
        <Badge label={t('common.machineTranslated')} tone="machine" />
      </View>

      <View style={[styles.pad, styles.wrap]}>
        <Button label={t('auth.signIn')} icon="heart" />
        <Button label={t('common.seeAll')} variant="secondary" />
        <Button label={t('common.retry')} variant="ghost" icon="refresh-cw" />
        <Button label={t('common.loading')} loading />
        <Button
          label={locale === 'tr' ? 'English' : 'Türkçe'}
          size="sm"
          variant="secondary"
          onPress={() => setLocale(locale === 'tr' ? 'en' : 'tr')}
        />
      </View>

      <EmptyState title={t('errors.notFound')} />
      <ErrorState onRetry={() => {}} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing[4] },
  gap: { gap: spacing[3] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  hList: { paddingHorizontal: spacing[4], gap: spacing[3] },
});
