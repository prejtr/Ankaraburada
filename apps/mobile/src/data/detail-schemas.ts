import { z } from 'zod';

const num = z.union([z.number(), z.string()]).transform((v) => Number(v));
const translationStatus = z.enum(['missing', 'machine', 'reviewed']).catch('reviewed');

export const placeDetailSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  short_description: z.string().nullable(),
  description: z.string().nullable(),
  directions_note: z.string().nullable(),
  translation_status: translationStatus,
  primary_category_id: z.string(),
  category_ids: z.array(z.string()),
  district_id: z.string(),
  address: z.string(),
  postal_code: z.string().nullable(),
  phone: z.string().nullable(),
  website: z.string().nullable(),
  email: z.string().nullable(),
  instagram: z.string().nullable(),
  lat: z.number(),
  lng: z.number(),
  is_free: z.boolean(),
  price_note_required: z.boolean(),
  rating_avg: num,
  rating_count: z.number(),
  favorite_count: z.number(),
  is_open: z.boolean().nullable(),
  source_type: z.string(),
  source_url: z.string().nullable(),
  last_verified_at: z.string().nullable(),
  updated_at: z.string(),
  is_demo: z.boolean(),
  hours: z.array(z.object({ weekday: z.number(), opens: z.string(), closes: z.string() })),
  hour_exceptions: z.array(
    z.object({
      date: z.string(),
      is_closed: z.boolean(),
      opens: z.string().nullable(),
      closes: z.string().nullable(),
      note: z.string().nullable(),
    }),
  ),
  prices: z.array(
    z.object({
      id: z.string(),
      amount: num.nullable(),
      currency: z.string(),
      label: z.string().nullable(),
      note: z.string().nullable(),
    }),
  ),
  amenities: z.array(
    z.object({ key: z.string(), icon: z.string(), name: z.string(), note: z.string().nullable() }),
  ),
  attributes: z.array(
    z.object({
      key: z.string(),
      type: z.enum(['boolean', 'integer', 'number', 'text', 'enum']),
      label: z.string(),
      value: z.unknown(),
    }),
  ),
  photos: z.array(
    z.object({
      id: z.string(),
      path: z.string(),
      blurhash: z.string().nullable(),
      width: z.number().nullable(),
      height: z.number().nullable(),
      caption: z.string().nullable(),
      attribution: z.string().nullable(),
      source: z.string(),
    }),
  ),
  reviews: z.array(
    z.object({
      id: z.string(),
      rating: z.number(),
      body: z.string(),
      locale: z.string(),
      created_at: z.string(),
      author: z.string(),
      reply: z.object({ body: z.string(), created_at: z.string() }).nullable(),
    }),
  ),
  events: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
      starts_at: z.string(),
      is_free: z.boolean(),
      is_demo: z.boolean(),
    }),
  ),
});
export type PlaceDetail = z.infer<typeof placeDetailSchema>;

export const eventDetailSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  description: z.string().nullable(),
  translation_status: translationStatus,
  starts_at: z.string(),
  ends_at: z.string().nullable(),
  is_free: z.boolean(),
  price_from: num.nullable(),
  ticket_url: z.string().nullable(),
  organizer: z.string().nullable(),
  cover_path: z.string().nullable(),
  venue_name: z.string().nullable(),
  place_slug: z.string().nullable(),
  district_id: z.string().nullable(),
  category_id: z.string().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  address: z.string().nullable(),
  source_type: z.string(),
  source_url: z.string().nullable(),
  is_demo: z.boolean(),
  updated_at: z.string(),
});
export type EventDetail = z.infer<typeof eventDetailSchema>;
