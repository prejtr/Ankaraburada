import { describe, expect, it } from 'vitest';
import { istanbulIso, parseCampaignForm, parseEditForm, parseFreeForm, parseHours } from './forms';

const PLACE = '11111111-1111-4111-8111-111111111111';
const CAT = '22222222-2222-4222-8222-222222222222';
const DIST = '33333333-3333-4333-8333-333333333333';
const BIZ = '44444444-4444-4444-8444-444444444444';

function fd(entries: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

describe('parseFreeForm', () => {
  it('iletişim alanlarını normalleştirir', () => {
    const r = parseFreeForm(
      fd({
        id: PLACE,
        phone: '+90 312 555 11 22',
        website: 'ornek.com.tr',
        instagram: 'https://www.instagram.com/mekan.adi/',
        is_free: 'on',
        h5_o1: '12:00',
        h5_c1: '01:00',
        amenity_ids: [CAT, 'gecersiz'],
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({
      website: 'https://ornek.com.tr',
      instagram: 'mekan.adi',
      is_free: true,
      amenity_ids: [CAT],
      hours: [{ weekday: 5, opens: '12:00', closes: '01:00' }],
    });
  });
  it('hatalı telefon, e-posta ve saatleri birlikte reddeder', () => {
    const r = parseFreeForm(
      fd({ id: PLACE, phone: 'abc', email: 'x@', h1_o1: '25:00', h1_c1: '10:00' }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toHaveLength(3);
  });
  it('mekan kimliği olmadan kabul etmez', () => {
    expect(parseFreeForm(fd({ id: 'x' })).ok).toBe(false);
  });
});

describe('parseHours', () => {
  it('kapalı günü ve boş günleri atlar', () => {
    expect(parseHours(fd({ h1_closed: 'on', h1_o1: '09:00', h1_c1: '10:00' }))).toEqual({
      ok: true,
      value: [],
    });
  });
});

describe('parseEditForm', () => {
  const base = {
    id: PLACE,
    tr_name: 'Kent Müzesi',
    address: 'Örnek Sokak No: 1, Altındağ',
    primary_category_id: CAT,
    district_id: DIST,
    lat: '39.94, 32.86',
    lng: '',
  };
  it('tüm alanları gönderir; İngilizce ad boşsa İngilizceye dokunmaz', () => {
    const r = parseEditForm(fd(base));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.changes.location).toEqual({ lat: 39.94, lng: 32.86 });
    expect(r.value.changes.translations).toEqual({
      tr: { name: 'Kent Müzesi', short_description: '', description: '' },
    });
  });
  it('İngilizce ad varsa İngilizce metinleri de ekler', () => {
    const r = parseEditForm(
      fd({ ...base, en_name: 'City Museum', en_short_description: 'History' }),
    );
    expect(r.ok && r.value.changes.translations?.en).toEqual({
      name: 'City Museum',
      short_description: 'History',
      description: '',
    });
  });
  it('eksik zorunlu alanları listeler', () => {
    const r = parseEditForm(
      fd({ id: PLACE, tr_name: 'X', address: 'kısa', lat: '', lng: '', postal_code: '12' }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThanOrEqual(6);
  });
});

describe('parseCampaignForm', () => {
  const base = {
    place_id: PLACE,
    tr_title: 'Müze gecesi',
    starts_at: '2027-02-01T10:00',
    ends_at: '2027-02-14T22:00',
  };
  it('tarihleri İstanbul saatine çevirir ve işletmeyi ekler', () => {
    const r = parseCampaignForm(fd(base), BIZ);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.business_id).toBe(BIZ);
    expect(r.value.starts_at).toBe(istanbulIso('2027-02-01T10:00'));
    expect(new Date(r.value.starts_at).toISOString()).toBe('2027-02-01T07:00:00.000Z');
    expect(r.value.translations.tr).toEqual({ title: 'Müze gecesi', body: '' });
  });
  it('bitiş başlangıçtan önceyse reddeder', () => {
    const r = parseCampaignForm(fd({ ...base, ends_at: '2027-01-01T10:00' }), BIZ);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toContain('Bitiş başlangıçtan sonra olmalı.');
  });
});
