import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { Locale } from '@ab/i18n';
import { useI18n } from '@/i18n';
import { isBackendConfigured } from '@/lib/env';
import { ConfigError } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import { placeCardRowSchema, type PlaceCardRow } from './schemas';

export type PlaceSort = 'relevance' | 'rating' | 'newest' | 'distance';

export interface PlaceFilters {
  query?: string;
  categoryId?: string;
  districtId?: string;
  freeOnly?: boolean;
  openNow?: boolean;
  sort?: PlaceSort;
  /** Konuma göre: mesafe hesaplanır; radiusM verilirse o yarıçapla sınırlanır */
  near?: { lat: number; lng: number; radiusM?: number };
}

export const PAGE_SIZE = 20;

export async function fetchPlacesPage(
  filters: PlaceFilters,
  locale: Locale,
  offset: number,
  limit: number = PAGE_SIZE,
): Promise<PlaceCardRow[]> {
  if (!isBackendConfigured) throw new ConfigError();
  const { data, error } = await supabase.rpc('search_places', {
    p_query: filters.query?.trim() || undefined,
    p_locale: locale,
    p_category: filters.categoryId,
    p_district: filters.districtId,
    p_free_only: filters.freeOnly ?? false,
    p_open_now: filters.openNow ?? false,
    p_lat: filters.near?.lat,
    p_lng: filters.near?.lng,
    p_radius_m: filters.near?.radiusM,
    p_sort: filters.sort ?? 'relevance',
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;
  return placeCardRowSchema.array().parse(data);
}

export function usePlaceSearch(filters: PlaceFilters, enabled = true) {
  const { locale } = useI18n();
  return useInfiniteQuery({
    queryKey: ['places', locale, filters],
    queryFn: ({ pageParam }) => fetchPlacesPage(filters, locale, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE,
    enabled,
  });
}

/** Harita: görünen bölgedeki mekanlar (en fazla 100) */
export function usePlacesInArea(filters: PlaceFilters, enabled = true) {
  const { locale } = useI18n();
  return useQuery({
    queryKey: ['places-area', locale, filters],
    queryFn: () => fetchPlacesPage(filters, locale, 0, 100),
    placeholderData: keepPreviousData,
    enabled,
  });
}
