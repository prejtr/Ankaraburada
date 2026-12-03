import { describe, expect, it } from 'vitest';
import { formatCount, formatDistance, formatPrice, formatRating } from './format';

describe('biçimlendirme', () => {
  it('mesafe', () => {
    expect(formatDistance(342, 'tr')).toBe('340 m');
    expect(formatDistance(4, 'tr')).toBe('10 m');
    expect(formatDistance(1234, 'tr')).toBe('1,2 km');
    expect(formatDistance(1234, 'en')).toBe('1.2 km');
    expect(formatDistance(25400, 'tr')).toBe('25 km');
    expect(formatDistance(-1, 'tr')).toBe('');
  });
  it('puan', () => {
    expect(formatRating(4.25, 10, 'tr')).toBe('4,3');
    expect(formatRating(4.25, 10, 'en')).toBe('4.3');
    expect(formatRating(0, 0, 'tr')).toBe('');
  });
  it('sayı', () => {
    expect(formatCount(1234, 'tr')).toBe('1.234');
    expect(formatCount(12500, 'tr')).toBe('12,5 B');
    expect(formatCount(12500, 'en')).toBe('12.5K');
  });
  it('fiyat', () => {
    expect(formatPrice(0, 'tr')).toBe('Ücretsiz');
    expect(formatPrice(150, 'tr')).toMatch(/150/);
    expect(formatPrice(150, 'tr')).toMatch(/₺/);
    expect(formatPrice(null, 'en')).toBe('');
  });
});
