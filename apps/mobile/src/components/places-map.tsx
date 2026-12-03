import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, type Region } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryFilterRow } from '@/components/category-filter-row';
import { useFavoriteToggle } from '@/data/favorites';
import { toPlaceCard } from '@/data/mappers';
import { usePlacesInArea } from '@/data/places';
import { useTaxonomy } from '@/data/taxonomy';
import { useDebounced } from '@/hooks/use-debounced';
import { useUserLocation } from '@/hooks/use-user-location';
import { useI18n } from '@/i18n';
import { elevation, minTouchTarget, radius, spacing, useAppTheme } from '@/theme';
import { Icon, PlaceCard, Text } from '@/ui';

/** Ankara merkezi (Kızılay civarı) ve il genelini kapsayan başlangıç görünümü */
export const ANKARA_REGION: Region = {
  latitude: 39.925,
  longitude: 32.85,
  latitudeDelta: 0.35,
  longitudeDelta: 0.35,
};

/** Görünen bölgenin yaklaşık yarıçapı (m); sunucuya en fazla 60 km gönderilir */
export function regionRadius(r: Region): number {
  const km = (Math.max(r.latitudeDelta, r.longitudeDelta) * 111) / 2;
  return Math.min(Math.round(km * 1000 * 1.2), 60_000);
}

export function PlacesMap() {
  const router = useRouter();
  const fav = useFavoriteToggle();
  const { t } = useI18n();
  const { colors, scheme } = useAppTheme();
  const mapRef = useRef<MapView>(null);
  const taxonomy = useTaxonomy();
  const { location, request, refetch } = useUserLocation();
  const [region, setRegion] = useState<Region>(ANKARA_REGION);
  const [categoryId, setCategoryId] = useState<string>();
  const [selectedId, setSelectedId] = useState<string>();
  const [locationMessage, setLocationMessage] = useState<string>();
  const area = useDebounced(region, 400);

  const filters = useMemo(
    () => ({
      categoryId,
      near: { lat: area.latitude, lng: area.longitude, radiusM: regionRadius(area) },
      sort: 'distance' as const,
    }),
    [categoryId, area],
  );
  const query = usePlacesInArea(filters);
  const places = (query.data ?? []).map((row) => ({ row, card: toPlaceCard(row, taxonomy.data) }));
  const selected = places.find((p) => p.row.id === selectedId);

  const goToMe = async () => {
    setLocationMessage(undefined);
    let coords = location?.coords ?? null;
    if (!coords) {
      if (!(await request())) {
        setLocationMessage(t('map.locationDenied'));
        return;
      }
      coords = (await refetch()).data?.coords ?? null;
    }
    if (coords) {
      mapRef.current?.animateToRegion(
        { latitude: coords.lat, longitude: coords.lng, latitudeDelta: 0.04, longitudeDelta: 0.04 },
        400,
      );
    }
  };

  return (
    <View style={styles.flex}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={ANKARA_REGION}
        onRegionChangeComplete={setRegion}
        showsUserLocation={location?.permission === 'granted'}
        showsMyLocationButton={false}
        userInterfaceStyle={scheme}
        onPress={() => setSelectedId(undefined)}
      >
        {places.map(({ row }) => {
          const cat = taxonomy.data?.categoryById.get(row.primary_category_id);
          return (
            <Marker
              key={row.id}
              coordinate={{ latitude: row.lat, longitude: row.lng }}
              title={row.name}
              pinColor={cat?.color ?? colors.primary}
              onPress={(e) => {
                e.stopPropagation();
                setSelectedId(row.id);
              }}
            />
          );
        })}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.top}>
        <CategoryFilterRow
          categories={taxonomy.data?.categories ?? []}
          value={categoryId}
          onChange={(id) => {
            setCategoryId(id);
            setSelectedId(undefined);
          }}
        />
        {query.isFetching ? (
          <ActivityIndicator color={colors.primary} style={styles.spinner} />
        ) : null}
        {locationMessage || query.error ? (
          <View style={[styles.toast, { backgroundColor: colors.surface }]}>
            <Text variant="caption">{locationMessage ?? t('map.loadFailed')}</Text>
          </View>
        ) : null}
      </SafeAreaView>

      <Pressable
        onPress={() => void goToMe()}
        accessibilityRole="button"
        accessibilityLabel={t('map.myLocation')}
        style={[
          styles.me,
          { backgroundColor: colors.surface, bottom: selected ? 150 : spacing[6] },
        ]}
      >
        <Icon name="navigation" size={20} tone="primary" />
      </Pressable>

      {selected ? (
        <View style={styles.card}>
          <PlaceCard
            place={selected.card}
            variant="row"
            onPress={() => router.push(`/place/${selected.row.slug}`)}
            isFavorite={fav.isFavorite(selected.card.id)}
            onToggleFavorite={() => fav.toggle(selected.card.id)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, gap: spacing[2], paddingTop: spacing[2] },
  spinner: { alignSelf: 'center' },
  toast: {
    alignSelf: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    marginHorizontal: spacing[4],
    ...elevation.card,
  },
  me: {
    position: 'absolute',
    right: spacing[4],
    width: minTouchTarget + 4,
    height: minTouchTarget + 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.floating,
  },
  card: { position: 'absolute', left: spacing[4], right: spacing[4], bottom: spacing[4] },
});
