import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryFilterRow } from '@/components/category-filter-row';
import { PlaceResults } from '@/components/place-results';
import { useTaxonomy } from '@/data/taxonomy';
import { useI18n } from '@/i18n';
import { radius, spacing, useAppTheme } from '@/theme';
import { Icon, Text } from '@/ui';

/**
 * Web önizlemesi: react-native-maps web'i desteklemez. Haritayı taklit etmek yerine
 * açık bir not ve aynı verinin listesini gösteririz.
 */
export function PlacesMap() {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const taxonomy = useTaxonomy();
  const [categoryId, setCategoryId] = useState<string>();
  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <View
          style={[
            styles.note,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <Icon name="info" size={18} tone="textMuted" />
          <Text variant="caption" tone="textMuted" style={styles.flex}>
            {t('map.webUnsupported')}
          </Text>
        </View>
        <CategoryFilterRow
          categories={taxonomy.data?.categories ?? []}
          value={categoryId}
          onChange={setCategoryId}
        />
      </View>
      <PlaceResults
        filters={{ categoryId, sort: 'rating' }}
        empty={{ title: t('categories.emptyTitle') }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { gap: spacing[3], paddingTop: spacing[16], paddingBottom: spacing[3] },
  note: {
    flexDirection: 'row',
    gap: spacing[2],
    alignItems: 'center',
    marginHorizontal: spacing[4],
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
