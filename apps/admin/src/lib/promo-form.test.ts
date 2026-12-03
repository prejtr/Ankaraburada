import { describe, expect, it } from 'vitest';
import { ctr, parseAdForm, parseSponsorForm } from './promo-form';

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

const ad = {
  placement_key: 'home_feed',
  advertiser_name: 'Kent Müzesi',
  tr_title: 'Müzeye gelin',
  link_type: 'place',
  place_slug: 'demo-kent-muzesi',
  status: 'active',
  starts_at: '2026-12-01T09:00',
  ends_at: '2026-12-31T23:59',
};

describe('parseAdForm', () => {
  it('geçerli formu İstanbul saatiyle dönüştürür ve kullanılmayan hedefleri boşaltır', () => {
    const r = parseAdForm(fd({ ...ad, url: 'https://x.com', event_slug: 'e' }), 'ads/a.jpg');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.starts_at).toBe('2026-12-01T09:00:00+03:00');
    expect(r.value.url).toBeNull();
    expect(r.value.event_slug).toBeNull();
    expect(r.value.weight).toBe(1);
    expect(r.value.daily_impression_cap).toBeNull();
  });

  it('görselsiz, başlıksız, ters tarihli ve http bağlantılı reklamı reddeder', () => {
    const r = parseAdForm(
      fd({
        ...ad,
        tr_title: '',
        link_type: 'url',
        url: 'http://x.com',
        ends_at: '2026-11-01T00:00',
      }),
      '',
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toEqual(
      expect.arrayContaining([
        'Türkçe başlık zorunlu.',
        'Görsel zorunlu.',
        'Bağlantı https:// ile başlamalı.',
        'Bitiş başlangıçtan sonra olmalı.',
      ]),
    );
  });

  it('ağırlık ve sınır aralık dışındaysa hata verir', () => {
    const r = parseAdForm(fd({ ...ad, weight: '0', daily_impression_cap: '-5' }), 'ads/a.jpg');
    expect(r.ok).toBe(false);
  });
});

describe('parseSponsorForm', () => {
  const base = {
    place_slug: 'demo-kent-muzesi',
    scope: 'category',
    category_id: 'c1',
    district_id: 'd1',
    status: 'draft',
    starts_at: '2026-12-01T00:00',
    ends_at: '2026-12-02T00:00',
  };
  it('kategori kapsamında yalnızca kategori tutulur', () => {
    const r = parseSponsorForm(fd(base));
    expect(r.ok && r.value.category_id).toBe('c1');
    expect(r.ok && r.value.district_id).toBeNull();
  });
  it('ilçe kapsamında ilçe zorunlu', () => {
    const r = parseSponsorForm(fd({ ...base, scope: 'district', district_id: '' }));
    expect(r.ok).toBe(false);
  });
});

describe('ctr', () => {
  it('gösterim yoksa tire, varsa yüzde', () => {
    expect(ctr(0, 0)).toBe('—');
    expect(ctr(200, 3)).toBe('%1,5');
  });
});
