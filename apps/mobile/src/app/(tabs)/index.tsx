import { Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HomeSectionView } from '@/components/home/home-section';
import { errorMessageKey } from '@/data/errors';
import { useHomeFeed } from '@/data/home';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { EmptyState, ErrorState, Logo, PlaceCardSkeleton, Skeleton, Text } from '@/ui';

export default function ExploreScreen() {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const feed = useHomeFeed();
  const taxonomy = useTaxonomy();

  const error = feed.error ?? taxonomy.error;
  const loading = feed.isPending || taxonomy.isPending;
  const refreshing = (feed.isRefetching || taxonomy.isRefetching) && !loading;
  const refresh = () => {
    void feed.refetch();
    void taxonomy.refetch();
  };
  const contentSections = feed.data?.filter((s) => s.kind !== 'search' && s.kind !== 'categories');

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
        <View style={styles.header}>
          <Logo />
          <Text variant="title1">{t('home.greeting')}</Text>
        </View>

        {loading ? (
          <View style={styles.pad} testID="home-loading">
            <Skeleton height={52} radius={26} />
            <View style={styles.skeletonRow}>
              <PlaceCardSkeleton />
              <PlaceCardSkeleton />
            </View>
          </View>
        ) : error ? (
          <ErrorState message={t(errorMessageKey(error))} onRetry={refresh} />
        ) : (
          <>
            {feed.data?.map((section) => (
              <HomeSectionView key={section.key} section={section} taxonomy={taxonomy.data} />
            ))}
            {contentSections?.length === 0 ? (
              <EmptyState
                icon="inbox"
                title={t('home.emptyTitle')}
                message={t('home.emptyMessage')}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Web önizlemesinde sekme çubuğu üstte yüzer; içerik altında kalmasın.
  content: {
    paddingTop: Platform.OS === 'web' ? spacing[16] : spacing[2],
    paddingBottom: spacing[10],
    gap: spacing[6],
  },
  header: { paddingHorizontal: spacing[4], gap: spacing[2] },
  pad: { paddingHorizontal: spacing[4], gap: spacing[4] },
  skeletonRow: { flexDirection: 'row', gap: spacing[3] },
});
