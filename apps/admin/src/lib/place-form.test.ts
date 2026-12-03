import { describe, expect, it } from 'vitest';
import {
  istanbulIso,
  parseCoordinates,
  parseEventForm,
  parseHours,
  parsePlaceForm,
} from './place-form';

const CAT = '11111111-1111-4111-8111-111111111111';
const DIST = '22222222-2222-4222-8222-222222222222';

function fd(entries: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

const validPlace = {
  tr_name: 'Test Kitabevi',
  primary_category_id: CAT,
  district_id: DIST,
  lat: '39.9208',
  lng: '32.8541',
  address: 'Karanfil Sokak No: 1',
};

describe('parseCoordinates', () => {
  it('ayrı alanları ve virgüllü ondalığı okur', () => {
    expect(parseCoordinates('39,92', '32,85')).toEqual({ lat: 39.92, lng: 32.85 });
  });
  it('enlem alanına yapıştırılan "enlem, boylam" çiftini böler', () => {
    expect(parseCoordinates('39.9208, 32.8541', '')).toEqual({ lat: 39.9208, lng: 32.8541 });
  });
  it('eksik veya sayı olmayan değerde null döner', () => {
    expect(parseCoordinates('39.9', '')).toBeNull();
    expect(parseCoordinates('abc', '32')).toBeNull();
  });
});

describe('parseHours', () => {
  it('iki aralık, 24:00 ve gece yarısı taşmasını kabul eder; kapalı günü atlar', () => {
    const r = parseHours(
      fd({
        h1_o1: '09:00',
        h1_c1: '12:00',
        h1_o2: '13:00',
        h1_c2: '24:00',
        h6_o1: '18:00',
        h6_c1: '02:00',
        h7_closed: 'on',
        h7_o1: '10:00',
        h7_c1: '11:00',
      }),
    );
    expect(r).toEqual({
      ok: true,
      value: [
        { weekday: 1, opens: '09:00', closes: '12:00' },
        { weekday: 1, opens: '13:00', closes: '24:00' },
        { weekday: 6, opens: '18:00', closes: '02:00' },
      ],
    });
  });
  it('hatalı biçimi, 24:00 açılışı ve eşit saatleri reddeder', () => {
    const r = parseHours(
      fd({
        h1_o1: '9',
        h1_c1: '12:00',
        h2_o1: '24:00',
        h2_c1: '10:00',
        h3_o1: '10:00',
        h3_c1: '10:00',
      }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toHaveLength(3);
  });
  it('yalnızca biri doldurulmuş aralığı reddeder', () => {
    expect(parseHours(fd({ h4_o1: '10:00' })).ok).toBe(false);
  });
});

describe('parsePlaceForm', () => {
  it('geçerli formu yüke çevirir', () => {
    const r = parsePlaceForm(
      fd({
        ...validPlace,
        instagram: '@kitabevi',
        is_free: 'on',
        en_name: 'Bookstore',
        en_machine: 'on',
        tag_ids: [CAT, 'gecersiz'],
        verify_method: 'phone_call',
        verify_note: 'arandı',
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({
      id: null,
      status: 'draft',
      source_type: 'editorial',
      lat: 39.9208,
      instagram: 'kitabevi',
      is_free: true,
      tag_ids: [CAT],
      verify: { method: 'phone_call', note: 'arandı' },
    });
    expect(r.value.translations.en).toMatchObject({
      name: 'Bookstore',
      translation_status: 'machine',
    });
    expect(r.value.translations.tr).not.toHaveProperty('translation_status');
  });
  it('tüm hataları birlikte listeler', () => {
    const r = parsePlaceForm(
      fd({
        tr_name: 'X',
        slug: 'Büyük Harf',
        primary_category_id: 'x',
        district_id: '',
        lat: '',
        lng: '',
        address: 'kısa',
        postal_code: '123',
        website: 'ornek.com',
        email: 'a@',
        phone: 'abc',
        status: 'yok',
        verify_method: 'tahmin',
      }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThanOrEqual(12);
  });
});

describe('parseEventForm', () => {
  const base = { tr_title: 'Söyleşi', starts_at: '2027-01-15T19:30', district_id: DIST };
  it('İstanbul saatini korur', () => {
    expect(istanbulIso('2027-01-15T19:30')).toBe('2027-01-15T19:30:00+03:00');
    const r = parseEventForm(fd(base));
    expect(r.ok).toBe(true);
    if (r.ok) expect(new Date(r.value.starts_at).toISOString()).toBe('2027-01-15T16:30:00.000Z');
  });
  it('bitiş başlangıçtan önceyse ve mekan/ilçe yoksa reddeder', () => {
    const r = parseEventForm(fd({ ...base, district_id: '', ends_at: '2027-01-15T18:00' }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors).toContain('Bitiş başlangıçtan önce olamaz.');
      expect(r.errors).toContain('Bir mekan veya ilçe seçin.');
    }
  });
});
