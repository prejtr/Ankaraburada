import { useRouter, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { AdCard } from '@/components/ad-card';
import { HList } from '@/components/h-list';
import { useFavoriteToggle } from '@/data/favorites';
import { toPlaceCard } from '@/data/mappers';
import type { HomeSection } from '@/data/schemas';
import type { Taxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { publicStorageUrl } from '@/lib/supabase';
import { useSponsoredTracking } from '@/lib/use-sponsored-tracking';
import { spacing } from '@/theme';
import { EventCard, PlaceCard, SectionHeader } from '@/ui';
import { CategoryGrid, type GridCategory } from './category-grid';
import { QUICK_GRADIENTS, QuickCards, type QuickCard } from './quick-cards';
import type { MessageKey } from '@ab/i18n';

const DEFAULT_TITLES: Partial<Record<HomeSection['kind'], MessageKey>> = {
  featured: 'home.featured',
  today: 'home.openToday',
  weekend: 'home.weekend',
  upcoming_events: 'home.upcomingEvents',
  popular: 'home.popular',
  newly_added: 'home.newlyAdded',
  sponsored: 'common.sponsored',
};

const SEE_ALL: Partial<Record<HomeSection['kind'], Href>> = {
  today: '/search?open=1',
  popular: '/search?sort=rating',
  newly_added: '/search?sort=newest',
  upcoming_events: '/events',
};

export function HomeSectionView({
  section,
  taxonomy,
}: {
  section: HomeSection;
  taxonomy: Taxonomy | undefined;
}) {
  const router = useRouter();
  const fav = useFavoriteToggle();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const sponsoredClick = useSponsoredTracking(
    section.kind === 'sponsored' && section.item_type !== 'event' && section.item_type !== 'ad'
      ? section.items
      : [],
    'home_sponsored',
  );

  // Arama kutusu ana sayfanın üst bandında (HomeHero) sabit durur.
  if (section.kind === 'search') return null;

  if (section.kind === 'categories') {
    if (!taxonomy) return null;
    const home = taxonomy.categories.filter((c) => c.showOnHome).slice(0, 7);
    const grid: GridCategory[] = [
      ...home.map((c) => ({
        key: c.id,
        label: c.name,
        icon: c.icon,
        onPress: () => router.push(`/category/${c.slug}`),
      })),
      {
        key: 'all',
        label: t('common.all'),
        icon: 'layout-grid',
        strong: true,
        onPress: () => router.push('/categories'),
      },
    ];
    const has = (slug: string) => taxonomy.categoryBySlug.has(slug);
    const quick: QuickCard[] = [
      {
        key: 'open',
        title: t('common.openNow'),
        subtitle: t('home.quickOpen'),
        icon: 'clock',
        href: '/search?open=1' as Href,
        colors: QUICK_GRADIENTS.red,
      },
      ...(has('ucretsiz')
        ? [
            {
              key: 'free',
              title: t('common.free'),
              subtitle: t('home.quickFree'),
              icon: 'badge-check',
              href: '/category/ucretsiz' as Href,
              colors: QUICK_GRADIENTS.dark,
            },
          ]
        : []),
      ...(has('cocuklarla')
        ? [
            {
              key: 'kids',
              title: t('home.kids'),
              subtitle: t('home.quickKids'),
              icon: 'baby',
              href: '/category/cocuklarla' as Href,
              colors: QUICK_GRADIENTS.deep,
            },
          ]
        : []),
      {
        key: 'events',
        title: t('tabs.events'),
        subtitle: t('home.quickEvents'),
        icon: 'calendar-days',
        href: '/events' as Href,
        colors: QUICK_GRADIENTS.coal,
      },
    ];
    return (
      <View style={styles.sections}>
        <View style={styles.block}>
          <View style={styles.pad}>
            <SectionHeader title={t('home.browseCategories')} />
          </View>
          <CategoryGrid items={grid} />
        </View>
        <View style={styles.block}>
          <View style={styles.pad}>
            <SectionHeader title={t('home.quickTitle')} />
          </View>
          <QuickCards items={quick} />
        </View>
      </View>
    );
  }

  const titleKey = DEFAULT_TITLES[section.kind];
  const title = section.title ?? (titleKey ? t(titleKey) : '');
  const seeAll = SEE_ALL[section.kind];
  const header = (
    <View style={styles.pad}>
      <SectionHeader
        title={title}
        subtitle={section.kind === 'sponsored' ? t('home.sponsoredNote') : undefined}
        onSeeAll={seeAll ? () => router.push(seeAll) : undefined}
      />
    </View>
  );

  if (section.item_type === 'ad') {
    return (
      <View style={[styles.pad, styles.rows]}>
        {section.items.map((ad) => (
          <AdCard key={ad.ad_id} ad={ad} />
        ))}
      </View>
    );
  }

  if (section.item_type === 'event') {
    return (
      <View style={styles.block}>
        {header}
        <HList>
          {section.items.map((e) => (
            <EventCard
              key={e.id}
              event={{
                id: e.id,
                title: e.title,
                startsAt: e.starts_at,
                venueName: e.venue_name,
                imageUri: publicStorageUrl('place-media', e.cover_path),
                isFree: e.is_free,
                priceFrom: e.price_from,
                isDemo: e.is_demo,
              }}
              onPress={() => router.push(`/event/${e.slug}`)}
            />
          ))}
        </HList>
      </View>
    );
  }

  const cards = section.items.map((row) => toPlaceCard(row, taxonomy));
  const open = (slug: string) => router.push(`/place/${slug}`);
  const favProps = (id: string) => ({
    isFavorite: fav.isFavorite(id),
    onToggleFavorite: () => fav.toggle(id),
  });

  if (section.kind === 'featured') {
    const cardWidth = Math.min(width - spacing[4] * 2 - spacing[6], 420);
    return (
      <View style={styles.block}>
        {header}
        <HList snapInterval={cards.length > 1 ? cardWidth + spacing[3] : undefined}>
          {cards.map((p) => (
            <View
              key={p.id}
              style={{ width: cards.length > 1 ? cardWidth : width - spacing[4] * 2 }}
            >
              <PlaceCard
                place={p}
                variant="feature"
                onPress={() => open(p.slug)}
                {...favProps(p.id)}
              />
            </View>
          ))}
        </HList>
      </View>
    );
  }

  if (section.kind === 'sponsored') {
    return (
      <View style={styles.block}>
        {header}
        <View style={[styles.pad, styles.rows]}>
          {cards.map((p, i) => (
            <PlaceCard
              key={p.id}
              place={p}
              variant="row"
              onPress={() => {
                sponsoredClick(section.items[i]?.sponsorship_id);
                open(p.slug);
              }}
              {...favProps(p.id)}
            />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.block}>
      {header}
      <HList>
        {cards.map((p) => (
          <PlaceCard
            key={p.id}
            place={p}
            variant="tile"
            onPress={() => open(p.slug)}
            {...favProps(p.id)}
          />
        ))}
      </HList>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing[4] },
  block: { gap: spacing[3] },
  rows: { gap: spacing[3] },
  sections: { gap: spacing[6] },
});
