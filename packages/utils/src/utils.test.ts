import { describe, expect, it } from 'vitest';
import { isOpenAt, normalizeForSearch, parseHHMM, slugify, toAnkaraLocal } from './index';
import type { OpeningHoursRow } from './index';

describe('metin', () => {
  it('Türkçe karakterleri normalize eder', () => {
    expect(normalizeForSearch('KIZILAY')).toBe('kizilay');
    expect(normalizeForSearch('Kızılay')).toBe('kizilay');
    expect(normalizeForSearch('  İstanbul   Caddesi ')).toBe('istanbul caddesi');
    expect(normalizeForSearch('Çamlıdere Göleti')).toBe('camlidere goleti');
  });
  it('slug üretir', () => {
    expect(slugify('Gençlik Parkı')).toBe('genclik-parki');
    expect(slugify('Anıtkabir & Müzesi!')).toBe('anitkabir-muzesi');
  });
});

// Türkiye 2016'dan beri sabit UTC+3. 2026-12-07 bir Pazartesi.
const at = (local: string) => new Date(`${local}+03:00`);
const weekdays: OpeningHoursRow[] = [1, 2, 3, 4, 5].map((d) => ({
  weekday: d as 1,
  opens: '09:00',
  closes: '17:30',
}));

describe('çalışma saatleri', () => {
  it('Ankara yerel saatine çevirir', () => {
    expect(toAnkaraLocal(new Date('2026-12-07T06:00:00Z'))).toEqual({
      date: '2026-12-07',
      weekday: 1,
      minutes: 9 * 60,
    });
  });
  it('saat ayrıştırır ve hatalıyı reddeder', () => {
    expect(parseHHMM('24:00')).toBe(1440);
    expect(() => parseHHMM('25:00')).toThrow();
  });
  it('mesai saatlerini değerlendirir', () => {
    expect(isOpenAt(at('2026-12-07T09:00:00'), weekdays)).toBe(true);
    expect(isOpenAt(at('2026-12-07T17:29:00'), weekdays)).toBe(true);
    expect(isOpenAt(at('2026-12-07T17:30:00'), weekdays)).toBe(false);
    expect(isOpenAt(at('2026-12-06T12:00:00'), weekdays)).toBe(false); // Pazar
  });
  it('gece yarısını aşan saatleri destekler', () => {
    const bar: OpeningHoursRow[] = [{ weekday: 5, opens: '18:00', closes: '02:00' }];
    expect(isOpenAt(at('2026-12-11T23:00:00'), bar)).toBe(true); // Cuma
    expect(isOpenAt(at('2026-12-12T01:30:00'), bar)).toBe(true); // Cumartesi gecesi taşma
    expect(isOpenAt(at('2026-12-12T02:00:00'), bar)).toBe(false);
  });
  it('24 saat açık', () => {
    const park: OpeningHoursRow[] = [1, 2, 3, 4, 5, 6, 7].map((d) => ({
      weekday: d as 1,
      opens: '00:00',
      closes: '24:00',
    }));
    expect(isOpenAt(at('2026-12-06T03:00:00'), park)).toBe(true);
  });
  it('tatil istisnalarını uygular', () => {
    const ex = [{ date: '2026-12-07', isClosed: true }];
    expect(isOpenAt(at('2026-12-07T10:00:00'), weekdays, ex)).toBe(false);
    const special = [{ date: '2026-12-06', isClosed: false, opens: '10:00', closes: '14:00' }];
    expect(isOpenAt(at('2026-12-06T11:00:00'), weekdays, special)).toBe(true);
  });
  it('saat bilgisi yoksa bilinmiyor döner', () => {
    expect(isOpenAt(new Date(), [])).toBeNull();
  });
});
