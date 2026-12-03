import { z } from 'zod';

/**
 * Sunucudan gelen verinin çalışma zamanı doğrulaması. Şema değişirse uygulama
 * sessizce yanlış veri göstermek yerine hata durumuna düşer.
 */
const num = z.union([z.number(), z.string()]).transform((v) => Number(v));

export const placeCardRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  short_description: z.string().nullable().optional(),
  primary_category_id: z.string(),
  district_id: z.string(),
  cover_path: z.string().nullable().optional(),
  cover_blurhash: z.string().nullable().optional(),
  lat: z.number(),
  lng: z.number(),
  distance_m: z.number().nullable().optional(),
  rating_avg: num,
  rating_count: z.number(),
  is_free: z.boolean(),
  is_open: z.boolean().nullable(),
  is_demo: z.boolean(),
  sponsorship_id: z.string().nullable().optional(),
});
export type PlaceCardRow = z.infer<typeof placeCardRowSchema>;

export const eventCardRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  summary: z.string().nullable().optional(),
  starts_at: z.string(),
  ends_at: z.string().nullable().optional(),
  is_free: z.boolean(),
  price_from: num.nullable().optional(),
  cover_path: z.string().nullable().optional(),
  is_demo: z.boolean(),
  district_id: z.string().nullable().optional(),
  category_id: z.string().nullable().optional(),
  venue_name: z.string().nullable().optional(),
});
export type EventCardRow = z.infer<typeof eventCardRowSchema>;

export const adRowSchema = z.object({
  ad_id: z.string(),
  placement_key: z.string(),
  title: z.string(),
  cta_label: z.string().nullable().optional(),
  image_path: z.string(),
  link_type: z.enum(['place', 'event', 'url']),
  place_slug: z.string().nullable().optional(),
  event_slug: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  advertiser_name: z.string(),
});
export type AdRow = z.infer<typeof adRowSchema>;

export const HOME_SECTION_KINDS = [
  'search',
  'categories',
  'featured',
  'today',
  'weekend',
  'upcoming_events',
  'popular',
  'newly_added',
  'sponsored',
  'curated_list',
  'ad_slot',
] as const;
export type HomeSectionKind = (typeof HOME_SECTION_KINDS)[number];

const sectionBase = {
  key: z.string(),
  kind: z.enum(HOME_SECTION_KINDS),
  title: z.string().nullable(),
};

export const homeSectionSchema = z.union([
  z.object({ ...sectionBase, item_type: z.literal('event'), items: z.array(eventCardRowSchema) }),
  z.object({ ...sectionBase, item_type: z.literal('ad'), items: z.array(adRowSchema) }),
  z.object({
    ...sectionBase,
    item_type: z.literal('place').optional(),
    items: z.array(placeCardRowSchema),
  }),
]);
export type HomeSection = z.infer<typeof homeSectionSchema>;

export const homeFeedSchema = z.array(homeSectionSchema);
