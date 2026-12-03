import type { PlaceCardData } from '@/ui';
import { publicStorageUrl } from '@/lib/supabase';
import type { PlaceCardRow } from './schemas';
import type { Taxonomy } from './taxonomy';

export type PlaceListItem = PlaceCardData & { slug: string };

export function toPlaceCard(row: PlaceCardRow, taxonomy: Taxonomy | undefined): PlaceListItem {
  const category = taxonomy?.categoryById.get(row.primary_category_id);
  const district = taxonomy?.districtById.get(row.district_id);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: [category?.name, district?.name].filter(Boolean).join(' · ') || undefined,
    imageUri: publicStorageUrl('place-media', row.cover_path),
    blurhash: row.cover_blurhash ?? null,
    categoryIcon: category?.icon,
    ratingAvg: row.rating_avg,
    ratingCount: row.rating_count,
    distanceM: row.distance_m ?? null,
    isFree: row.is_free,
    isOpen: row.is_open,
    isDemo: row.is_demo,
    isSponsored: !!row.sponsorship_id,
  };
}
