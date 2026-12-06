import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';
import { HomeHero } from '@/components/home/home-hero';
import { HomeSectionView } from '@/components/home/home-section';
import { errorMessageKey } from '@/data/errors';
import { useHomeFeed } from '@/data/home';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { EmptyState, ErrorState, PlaceCardSkeleton, Skeleton } from '@/ui';

export default function ExploreScreen() {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const router = useRouter();
  const { scheme } = useAppTheme();
  // Kırmızı bant üzerinde açık renk durum çubuğu; ekrandan çıkınca temaya dön
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(scheme === 'dark' ? 'light' : 'dark');
    }, [scheme]),
  );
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
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
        <HomeHero onSearch={() => router.push('/search')} />

        {loading ? (
          <View style={styles.pad} testID="home-loading">
            <Skeleton height={200} radius={24} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: spacing[10], gap: spacing[8] },
  pad: { paddingHorizontal: spacing[4], gap: spacing[4] },
  skeletonRow: { flexDirection: 'row', gap: spacing[3] },
});
