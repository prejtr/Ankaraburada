import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorMessageKey } from '@/data/errors';
import { toPlaceCard } from '@/data/mappers';
import { useFavoriteToggle } from '@/data/favorites';
import { usePlaceSearch, type PlaceFilters } from '@/data/places';
import { mergePromotions, usePromotions, type PromoContext } from '@/data/promotions';
import { useSponsoredTracking } from '@/lib/use-sponsored-tracking';
import { AdCard } from './ad-card';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { EmptyState, ErrorState, PlaceCard, Skeleton } from '@/ui';

/** Sonsuz kaydırmalı mekan listesi (kategori ve arama ekranları) */
export function PlaceResults({
  filters,
  header,
  empty,
  enabled = true,
  promo,
}: {
  filters: PlaceFilters;
  header?: ReactElement;
  empty?: { title: string; message?: string };
  enabled?: boolean;
  /** Sponsorlu mekan ve reklam yerleşimi için bağlam (verilmezse reklamsız) */
  promo?: PromoContext;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();
  const query = usePlaceSearch(filters, enabled);
  const fav = useFavoriteToggle();

  const promotions = usePromotions(enabled ? promo : undefined);
  const rows = mergePromotions(query.data?.pages.flat() ?? [], promotions.data);
  const sponsoredClick = useSponsoredTracking(
    rows.flatMap((r) => (r.type === 'place' && r.sponsored ? [r.row] : [])),
    promo ? `${promo.scope}_sponsored` : 'none',
  );
  const topAd = rows.length > 0 ? promotions.data?.topAd : null;

  const footer = query.isFetchingNextPage ? (
    <ActivityIndicator color={colors.primary} style={styles.footer} />
  ) : undefined;

  let emptyView: ReactElement | undefined;
  if (!enabled) emptyView = undefined;
  else if (query.isPending) {
    emptyView = (
      <View style={styles.list} testID="results-loading">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={104} radius={16} />
        ))}
      </View>
    );
  } else if (query.error) {
    emptyView = (
      <ErrorState message={t(errorMessageKey(query.error))} onRetry={() => void query.refetch()} />
    );
  } else if (empty) {
    emptyView = <EmptyState icon="search" title={empty.title} message={empty.message} />;
  }

  return (
    <FlatList
      data={enabled ? rows : []}
      keyExtractor={(item) => item.key}
      renderItem={({ item }) => {
        if (item.type === 'ad')
          return (
            <View style={styles.item}>
              <AdCard ad={item.ad} />
            </View>
          );
        const card = toPlaceCard(item.row, taxonomy.data);
        return (
          <View style={styles.item}>
            <PlaceCard
              place={card}
              variant="row"
              onPress={() => {
                if (item.sponsored) sponsoredClick(item.row.sponsorship_id);
                router.push(`/place/${card.slug}`);
              }}
              isFavorite={fav.isFavorite(card.id)}
              onToggleFavorite={() => fav.toggle(card.id)}
            />
          </View>
        );
      }}
      ListHeaderComponent={
        topAd ? (
          <View>
            {header}
            <View style={styles.item}>
              <AdCard ad={topAd} />
            </View>
          </View>
        ) : (
          header
        )
      }
      ListEmptyComponent={emptyView}
      ListFooterComponent={footer}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
      }}
      refreshControl={
        enabled ? (
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primary}
          />
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing[10] },
  item: { paddingHorizontal: spacing[4], paddingBottom: spacing[3] },
  list: { paddingHorizontal: spacing[4], gap: spacing[3] },
  footer: { padding: spacing[4] },
});
