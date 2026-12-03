import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessageKey } from '@/data/errors';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { spacing, useAppTheme } from '@/theme';
import { CategoryTile, ErrorState, Skeleton, TopBar } from '@/ui';

const COLUMNS = 4;

export default function CategoriesScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('categories.title')} onBack={() => router.back()} />
      {taxonomy.isPending ? (
        <View style={styles.grid}>
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} width={72} height={72} radius={20} />
          ))}
        </View>
      ) : taxonomy.error ? (
        <ErrorState
          message={t(errorMessageKey(taxonomy.error))}
          onRetry={() => void taxonomy.refetch()}
        />
      ) : (
        <FlatList
          data={taxonomy.data.categories}
          numColumns={COLUMNS}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.column}
          renderItem={({ item }) => (
            <View style={styles.cell}>
              <CategoryTile
                label={item.name}
                icon={item.icon}
                color={item.color}
                onPress={() => router.push(`/category/${item.slug}`)}
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing[4], gap: spacing[5] },
  column: { justifyContent: 'flex-start' },
  cell: { width: `${100 / COLUMNS}%`, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[4], padding: spacing[4] },
});
