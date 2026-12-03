import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlaceFilterBar } from '@/components/place-filters';
import { PlaceResults } from '@/components/place-results';
import type { PlaceFilters, PlaceSort } from '@/data/places';
import { useTaxonomy } from '@/data/taxonomy';
import { useDebounced } from '@/hooks/use-debounced';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { CategoryTile, SearchField, Text, TopBar } from '@/ui';

const SORTS: PlaceSort[] = ['relevance', 'rating', 'newest'];

export const MIN_QUERY_LENGTH = 2;

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string; open?: string; sort?: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();

  const [text, setText] = useState(params.q ?? '');
  const [filters, setFilters] = useState<PlaceFilters>(() => ({
    openNow: params.open === '1',
    sort: SORTS.includes(params.sort as PlaceSort) ? (params.sort as PlaceSort) : 'relevance',
  }));
  const query = useDebounced(text.trim(), 300);

  const hasFilter =
    !!filters.openNow ||
    !!filters.freeOnly ||
    !!filters.districtId ||
    !!filters.near ||
    filters.sort !== 'relevance';
  const active = query.length >= MIN_QUERY_LENGTH || hasFilter;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        onBack={back}
        right={
          <View style={styles.flex4}>
            <SearchField
              value={text}
              onChangeText={setText}
              autoFocus={!params.open && !params.sort}
            />
          </View>
        }
      />
      <View style={styles.flex}>
        {active ? (
          <PlaceResults
            filters={{ ...filters, query: query.length >= MIN_QUERY_LENGTH ? query : undefined }}
            empty={{ title: t('search.noResultsTitle'), message: t('search.noResultsMessage') }}
            promo={
              query.length >= MIN_QUERY_LENGTH
                ? {
                    scope: 'search',
                    categoryId: filters.categoryId,
                    districtId: filters.districtId,
                  }
                : undefined
            }
            header={
              <View style={styles.filters}>
                <PlaceFilterBar
                  filters={filters}
                  onChange={setFilters}
                  districts={taxonomy.data?.districts ?? []}
                />
              </View>
            }
          />
        ) : (
          <ScrollView contentContainerStyle={styles.idle} keyboardShouldPersistTaps="handled">
            <Text variant="callout" tone="textMuted">
              {t('search.hint')}
            </Text>
            {taxonomy.data ? (
              <>
                <Text variant="title3">{t('search.browseCategories')}</Text>
                <View style={styles.grid}>
                  {taxonomy.data.categories.map((c) => (
                    <CategoryTile
                      key={c.id}
                      label={c.name}
                      icon={c.icon}
                      color={c.color}
                      onPress={() => router.push(`/category/${c.slug}`)}
                    />
                  ))}
                </View>
              </>
            ) : null}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flex4: { flex: 1 },
  filters: { paddingTop: spacing[3] },
  idle: { padding: spacing[4], gap: spacing[4] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
});
