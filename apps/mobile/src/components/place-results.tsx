import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorMessageKey } from '@/data/errors';
import { toPlaceCard } from '@/data/mappers';
import { useFavoriteToggle } from '@/data/favorites';
import { usePlaceSearch, type PlaceFilters } from '@/data/places';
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
}: {
  filters: PlaceFilters;
  header?: ReactElement;
  empty?: { title: string; message?: string };
  enabled?: boolean;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();
  const query = usePlaceSearch(filters, enabled);
  const fav = useFavoriteToggle();

  const items = (query.data?.pages.flat() ?? []).map((row) => toPlaceCard(row, taxonomy.data));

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
      data={enabled ? items : []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <PlaceCard
            place={item}
            variant="row"
            onPress={() => router.push(`/place/${item.slug}`)}
            isFavorite={fav.isFavorite(item.id)}
            onToggleFavorite={() => fav.toggle(item.id)}
          />
        </View>
      )}
      ListHeaderComponent={header}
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
