import { z } from 'zod';

/**
 * Ortak doğrulama şemaları. Aynı şema mobil formlarda, web panellerinde ve
 * Edge Function'larda kullanılır. Veritabanındaki CHECK kısıtlarıyla uyumlu tutun.
 */

export const localeSchema = z.enum(['tr', 'en']);

/** Ankara il sınırlarını kabaca kapsayan kutu (yanlış girilen koordinatları yakalar). */
export const ANKARA_BOUNDS = { minLat: 38.6, maxLat: 40.8, minLng: 30.8, maxLng: 34.0 } as const;

export const coordinatesSchema = z
  .object({ lat: z.number(), lng: z.number() })
  .refine(
    ({ lat, lng }) =>
      lat >= ANKARA_BOUNDS.minLat &&
      lat <= ANKARA_BOUNDS.maxLat &&
      lng >= ANKARA_BOUNDS.minLng &&
      lng <= ANKARA_BOUNDS.maxLng,
    { message: 'Konum Ankara il sınırları dışında' },
  );

export const hhmmSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/, 'SS:DD biçiminde olmalı');

export const openingHoursRowSchema = z.object({
  weekday: z.number().int().min(1).max(7),
  opens: hhmmSchema,
  closes: hhmmSchema,
});

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, 'Geçerli bir telefon numarası girin');

export const urlSchema = z.url({ protocol: /^https?$/ });

export const reviewInputSchema = z.object({
  placeId: z.uuid(),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(10, 'En az 10 karakter').max(2000, 'En fazla 2000 karakter'),
  locale: localeSchema,
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const placeSuggestionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  categoryId: z.uuid().optional(),
  districtId: z.uuid().optional(),
  address: z.string().trim().max(300).optional(),
  location: coordinatesSchema.optional(),
  note: z.string().trim().max(1000).optional(),
});
export type PlaceSuggestionInput = z.infer<typeof placeSuggestionSchema>;

export const reportReasonSchema = z.enum([
  'wrong_info',
  'closed_permanently',
  'spam',
  'offensive',
  'copyright',
  'other',
]);

export const reportInputSchema = z.object({
  targetType: z.enum(['place', 'review', 'photo', 'event', 'profile']),
  targetId: z.uuid(),
  reason: reportReasonSchema,
  details: z.string().trim().max(1000).optional(),
});
export type ReportInput = z.infer<typeof reportInputSchema>;

/** Fotoğraf yükleme kuralları (Edge Function sunucu tarafında tekrar doğrular). */
export const UPLOAD_RULES = {
  maxBytes: 10 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'] as const,
  maxPhotosPerReview: 5,
} as const;

export const uploadRequestSchema = z.object({
  mimeType: z.enum(UPLOAD_RULES.allowedMimeTypes),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(UPLOAD_RULES.maxBytes, 'Dosya en fazla 10 MB olabilir'),
  purpose: z.enum(['review_photo', 'place_photo', 'avatar', 'claim_document']),
});
