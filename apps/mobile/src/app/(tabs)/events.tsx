import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUpcomingEvents, type EventFilters } from '@/data/detail';
import { errorMessageKey } from '@/data/errors';
import { useI18n } from '@/i18n';
import { publicStorageUrl } from '@/lib/supabase';
import { spacing, useAppTheme } from '@/theme';
import { Chip, EmptyState, ErrorState, EventCard, Skeleton, Text } from '@/ui';

type Range = 'all' | 'week';

export default function EventsScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const [range, setRange] = useState<Range>('all');
  const [until, setUntil] = useState<string>();
  const [freeOnly, setFreeOnly] = useState(false);
  const filters = useMemo<EventFilters>(() => ({ freeOnly, until }), [until, freeOnly]);
  const selectRange = (next: Range) => {
    setRange(next);
    // "Bu hafta" = şu andan itibaren 7 gün
    setUntil(next === 'week' ? new Date(Date.now() + 7 * 864e5).toISOString() : undefined);
  };
  const query = useUpcomingEvents(filters);
  const items = query.data?.pages.flat() ?? [];

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <FlatList
        data={items}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="title1" accessibilityRole="header">
              {t('tabs.events')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
            >
              <Chip
                label={t('event.all')}
                selected={range === 'all'}
                onPress={() => selectRange('all')}
              />
              <Chip
                label={t('event.thisWeek')}
                icon="calendar-days"
                selected={range === 'week'}
                onPress={() => selectRange('week')}
              />
              <Chip
                label={t('common.free')}
                icon="badge-check"
                selected={freeOnly}
                onPress={() => setFreeOnly((v) => !v)}
              />
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.item}>
            <EventCard
              fullWidth
              event={{
                id: item.id,
                title: item.title,
                startsAt: item.starts_at,
                venueName: item.venue_name,
                imageUri: publicStorageUrl('place-media', item.cover_path),
                isFree: item.is_free,
                priceFrom: item.price_from,
                isDemo: item.is_demo,
              }}
              onPress={() => router.push(`/event/${item.slug}`)}
            />
          </View>
        )}
        ListEmptyComponent={
          query.isPending ? (
            <View style={styles.item}>
              <Skeleton height={170} radius={16} />
            </View>
          ) : query.error ? (
            <ErrorState
              message={t(errorMessageKey(query.error))}
              onRetry={() => void query.refetch()}
            />
          ) : (
            <EmptyState
              icon="calendar-days"
              title={t('event.emptyTitle')}
              message={t('event.emptyMessage')}
            />
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined
        }
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingTop: Platform.OS === 'web' ? spacing[16] : spacing[2],
    paddingBottom: spacing[10],
  },
  header: { gap: spacing[3], paddingHorizontal: spacing[4], paddingBottom: spacing[4] },
  chips: { gap: spacing[2] },
  item: { paddingHorizontal: spacing[4], paddingBottom: spacing[5] },
});
