import { useRouter } from 'expo-router';
import { FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/auth-provider';
import { errorMessageKey } from '@/data/errors';
import { useFavoriteToggle, useMyFavorites } from '@/data/favorites';
import { toPlaceCard } from '@/data/mappers';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { Button, EmptyState, ErrorState, PlaceCard, Skeleton, Text } from '@/ui';

export default function FavoritesScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const { user, ready } = useAuth();
  const taxonomy = useTaxonomy();
  const query = useMyFavorites();
  const fav = useFavoriteToggle();

  const title = (
    <Text variant="title1" accessibilityRole="header" style={styles.title}>
      {t('favorites.title')}
    </Text>
  );

  let body;
  if (!ready || (user && query.isPending)) {
    body = (
      <View style={styles.list} testID="favorites-loading">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={104} radius={16} />
        ))}
      </View>
    );
  } else if (!user) {
    body = (
      <View style={styles.guest}>
        <EmptyState
          icon="heart"
          title={t('favorites.title')}
          message={t('favorites.guestMessage')}
        />
        <Button
          label={t('auth.signIn')}
          fullWidth
          onPress={() => router.push({ pathname: '/auth/sign-in', params: { next: '/favorites' } })}
        />
      </View>
    );
  } else if (query.error) {
    body = (
      <ErrorState message={t(errorMessageKey(query.error))} onRetry={() => void query.refetch()} />
    );
  }

  if (body) {
    return (
      <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
        <View style={styles.content}>
          {title}
          {body}
        </View>
      </SafeAreaView>
    );
  }

  const items = (query.data ?? []).map((row) => toPlaceCard(row, taxonomy.data));
  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={title}
        ListEmptyComponent={
          <EmptyState
            icon="heart"
            title={t('favorites.emptyTitle')}
            message={t('favorites.emptyMessage')}
          />
        }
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
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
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
    padding: spacing[4],
    paddingTop: Platform.OS === 'web' ? spacing[16] : spacing[2],
    paddingBottom: spacing[10],
    flexGrow: 1,
  },
  title: { marginBottom: spacing[4] },
  list: { gap: spacing[3] },
  item: { marginBottom: spacing[3] },
  guest: { gap: spacing[4] },
});
