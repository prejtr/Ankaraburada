import { ScrollView, StyleSheet, View } from 'react-native';
import type { PlaceFilters, PlaceSort } from '@/data/places';
import type { District } from '@/data/taxonomy';
import { useUserLocation } from '@/hooks/use-user-location';
import { useI18n } from '@/i18n';
import { spacing } from '@/theme';
import { Chip } from '@/ui';

const SORTS: {
  value: PlaceSort;
  key: 'categories.sortRecommended' | 'categories.sortRating' | 'categories.sortNewest';
}[] = [
  { value: 'relevance', key: 'categories.sortRecommended' },
  { value: 'rating', key: 'categories.sortRating' },
  { value: 'newest', key: 'categories.sortNewest' },
];

/** Hızlı filtreler (ücretsiz, açık), sıralama ve ilçe seçimi */
export function PlaceFilterBar({
  filters,
  onChange,
  districts,
  showFree = true,
}: {
  filters: PlaceFilters;
  onChange: (next: PlaceFilters) => void;
  districts: District[];
  showFree?: boolean;
}) {
  const { t } = useI18n();
  const { location, request, refetch } = useUserLocation();
  const toggleNearby = async () => {
    if (filters.near) {
      onChange({ ...filters, near: undefined, sort: 'relevance' });
      return;
    }
    let coords = location?.coords ?? null;
    if (!coords && (await request())) coords = (await refetch()).data?.coords ?? null;
    if (coords)
      onChange({ ...filters, near: { lat: coords.lat, lng: coords.lng }, sort: 'distance' });
  };
  return (
    <View style={styles.root}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {location?.permission !== 'denied' ? (
          <Chip
            label={t('map.nearby')}
            icon="navigation"
            selected={!!filters.near}
            onPress={() => void toggleNearby()}
          />
        ) : null}
        <Chip
          label={t('common.openNow')}
          icon="clock"
          selected={!!filters.openNow}
          onPress={() => onChange({ ...filters, openNow: !filters.openNow })}
        />
        {showFree ? (
          <Chip
            label={t('common.free')}
            icon="badge-check"
            selected={!!filters.freeOnly}
            onPress={() => onChange({ ...filters, freeOnly: !filters.freeOnly })}
          />
        ) : null}
        {SORTS.map((s) => (
          <Chip
            key={s.value}
            label={t(s.key)}
            selected={(filters.sort ?? 'relevance') === s.value}
            onPress={() => onChange({ ...filters, sort: s.value, near: undefined })}
          />
        ))}
      </ScrollView>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        <Chip
          label={t('categories.allDistricts')}
          icon="map-pin"
          selected={!filters.districtId}
          onPress={() => onChange({ ...filters, districtId: undefined })}
        />
        {districts.map((d) => (
          <Chip
            key={d.id}
            label={d.name}
            selected={filters.districtId === d.id}
            onPress={() =>
              onChange({ ...filters, districtId: filters.districtId === d.id ? undefined : d.id })
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing[2], paddingBottom: spacing[4] },
  row: { paddingHorizontal: spacing[4], gap: spacing[2] },
});
