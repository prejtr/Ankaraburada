import { errorMessageKey } from '@/data/errors';
import { toPlaceCard } from '@/data/mappers';
import { homeFeedSchema, placeCardRowSchema } from '@/data/schemas';
import type { Taxonomy } from '@/data/taxonomy';
import { ConfigError } from '@/lib/query-client';

const row = {
  id: 'p1',
  slug: 'demo-kent-muzesi',
  name: 'Demo Kent Müzesi',
  short_description: null,
  primary_category_id: 'c1',
  district_id: 'd1',
  cover_path: null,
  cover_blurhash: null,
  lat: 39.94,
  lng: 32.86,
  rating_avg: '4.50',
  rating_count: 3,
  is_free: false,
  is_open: null,
  is_demo: true,
};

const categories = [
  {
    id: 'c1',
    slug: 'muzeler',
    icon: 'building-2',
    color: null,
    name: 'Müzeler',
    description: null,
    isVirtual: false,
    showOnHome: true,
  },
];
const districts = [{ id: 'd1', slug: 'altindag', name: 'Altındağ' }];
const taxonomy: Taxonomy = {
  categories,
  districts,
  categoryById: new Map(categories.map((c) => [c.id, c])),
  categoryBySlug: new Map(categories.map((c) => [c.slug, c])),
  districtById: new Map(districts.map((d) => [d.id, d])),
};

describe('placeCardRowSchema', () => {
  it('numeric puanı sayıya çevirir', () => {
    expect(placeCardRowSchema.parse(row).rating_avg).toBe(4.5);
  });
  it('eksik alanlı satırı reddeder', () => {
    expect(() => placeCardRowSchema.parse({ ...row, slug: undefined })).toThrow();
  });
});

describe('homeFeedSchema', () => {
  it('mekan ve etkinlik bölümlerini ayırt eder', () => {
    const feed = homeFeedSchema.parse([
      { key: 'search', kind: 'search', title: null, items: [] },
      { key: 'popular', kind: 'popular', title: null, item_type: 'place', items: [row] },
      {
        key: 'upcoming_events',
        kind: 'upcoming_events',
        title: null,
        item_type: 'event',
        items: [
          {
            id: 'e1',
            slug: 'demo-konser',
            title: 'Demo Konser',
            starts_at: '2026-12-08T17:00:00+00:00',
            is_free: true,
            is_demo: true,
          },
        ],
      },
    ]);
    expect(feed).toHaveLength(3);
    expect(feed[2]?.item_type).toBe('event');
  });
  it('bilinmeyen bölüm türünü reddeder', () => {
    expect(() =>
      homeFeedSchema.parse([{ key: 'x', kind: 'bilinmeyen', title: null, items: [] }]),
    ).toThrow();
  });
});

describe('toPlaceCard', () => {
  it('kategori ve ilçe adlarından alt başlık üretir, demo/sponsor bilgisini taşır', () => {
    const card = toPlaceCard(placeCardRowSchema.parse({ ...row, sponsorship_id: 's1' }), taxonomy);
    expect(card.subtitle).toBe('Müzeler · Altındağ');
    expect(card.categoryIcon).toBe('building-2');
    expect(card.isDemo).toBe(true);
    expect(card.isSponsored).toBe(true);
    expect(card.isOpen).toBeNull();
    expect(card.imageUri).toBeNull();
  });
  it('taksonomi henüz yüklenmediyse alt başlıksız döner', () => {
    expect(toPlaceCard(placeCardRowSchema.parse(row), undefined).subtitle).toBeUndefined();
  });
});

describe('errorMessageKey', () => {
  it('hata türlerini kullanıcı mesajına eşler', () => {
    expect(errorMessageKey(new ConfigError())).toBe('errors.notConfigured');
    expect(errorMessageKey(new TypeError('Network request failed'))).toBe('errors.network');
    expect(errorMessageKey({ message: 'TypeError: Failed to fetch' })).toBe('errors.network');
    expect(errorMessageKey(new Error('permission denied'))).toBe('errors.generic');
  });
});
