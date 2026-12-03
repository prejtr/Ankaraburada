import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlaceFilterBar } from '@/components/place-filters';
import { PlaceResults } from '@/components/place-results';
import { errorMessageKey } from '@/data/errors';
import type { PlaceFilters } from '@/data/places';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { EmptyState, ErrorState, Icon, Skeleton, Text, TopBar } from '@/ui';

export default function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();
  const [filters, setFilters] = useState<PlaceFilters>({ sort: 'relevance' });

  const category = taxonomy.data?.categoryBySlug.get(slug);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  let body;
  if (taxonomy.isPending) {
    body = (
      <View style={styles.pad}>
        <Skeleton height={104} radius={16} />
      </View>
    );
  } else if (taxonomy.error) {
    body = (
      <ErrorState
        message={t(errorMessageKey(taxonomy.error))}
        onRetry={() => void taxonomy.refetch()}
      />
    );
  } else if (!category) {
    body = <EmptyState icon="search" title={t('categories.notFound')} />;
  } else {
    body = (
      <PlaceResults
        filters={{ ...filters, categoryId: category.id }}
        promo={{ scope: 'category', categoryId: category.id, districtId: filters.districtId }}
        empty={{ title: t('categories.emptyTitle'), message: t('categories.emptyMessage') }}
        header={
          <View>
            <View style={[styles.hero, styles.pad]}>
              <View
                style={[
                  styles.heroIcon,
                  { backgroundColor: (category.color ?? colors.primary) + '22' },
                ]}
              >
                <Icon name={category.icon} size={26} color={category.color ?? colors.primary} />
              </View>
              {category.description ? (
                <Text variant="callout" tone="textMuted" style={styles.flex}>
                  {category.description}
                </Text>
              ) : null}
            </View>
            <PlaceFilterBar
              filters={filters}
              onChange={setFilters}
              districts={taxonomy.data.districts}
              showFree={slug !== 'ucretsiz'}
            />
          </View>
        }
      />
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={category?.name} onBack={back} />
      {body}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { paddingHorizontal: spacing[4] },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[3],
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
