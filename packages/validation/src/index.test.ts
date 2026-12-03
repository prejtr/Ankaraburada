import { describe, expect, it } from 'vitest';
import { coordinatesSchema, hhmmSchema, reviewInputSchema, uploadRequestSchema } from './index';

describe('doğrulama', () => {
  it('Ankara içi koordinatı kabul eder, dışını reddeder', () => {
    expect(coordinatesSchema.safeParse({ lat: 39.925, lng: 32.837 }).success).toBe(true); // Anıtkabir
    expect(coordinatesSchema.safeParse({ lat: 41.0, lng: 29.0 }).success).toBe(false); // İstanbul
  });
  it('saat biçimi', () => {
    expect(hhmmSchema.safeParse('09:30').success).toBe(true);
    expect(hhmmSchema.safeParse('24:00').success).toBe(true);
    expect(hhmmSchema.safeParse('24:30').success).toBe(false);
    expect(hhmmSchema.safeParse('9:30').success).toBe(false);
  });
  it('yorum kuralları', () => {
    const base = { placeId: '6f1c2c55-7a1b-4c3e-9d2a-1b2c3d4e5f60', rating: 5, locale: 'tr' };
    expect(
      reviewInputSchema.safeParse({ ...base, body: 'Çok güzel bir yerdi, tavsiye ederim.' })
        .success,
    ).toBe(true);
    expect(reviewInputSchema.safeParse({ ...base, body: 'kısa' }).success).toBe(false);
    expect(
      reviewInputSchema.safeParse({ ...base, rating: 6, body: 'Çok güzel bir yerdi.' }).success,
    ).toBe(false);
  });
  it('yükleme kuralları', () => {
    expect(
      uploadRequestSchema.safeParse({
        mimeType: 'image/jpeg',
        sizeBytes: 1000,
        purpose: 'review_photo',
      }).success,
    ).toBe(true);
    expect(
      uploadRequestSchema.safeParse({
        mimeType: 'application/pdf',
        sizeBytes: 1000,
        purpose: 'review_photo',
      }).success,
    ).toBe(false);
    expect(
      uploadRequestSchema.safeParse({ mimeType: 'image/png', sizeBytes: 20e6, purpose: 'avatar' })
        .success,
    ).toBe(false);
  });
});
