import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { HomeSectionView } from '@/components/home/home-section';
import { mergePromotions, type Promotions } from '@/data/promotions';
import { homeSectionSchema, type HomeSection, type PlaceCardRow } from '@/data/schemas';
import { I18nProvider } from '@/i18n';
import { createQueryClient } from '@/lib/query-client';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true, replace: jest.fn() }),
}));
const mockTrack = jest.fn();
jest.mock('@/lib/tracker', () => ({ track: (e: unknown) => mockTrack(e) }));

const row = (id: string): PlaceCardRow => ({
  id,
  slug: `mekan-${id}`,
  name: `Mekan ${id}`,
  primary_category_id: 'c1',
  district_id: 'd1',
  lat: 39.9,
  lng: 32.8,
  rating_avg: 0,
  rating_count: 0,
  is_free: false,
  is_open: null,
  is_demo: true,
});

const ad = {
  ad_id: 'a1',
  placement_key: 'home_feed',
  title: 'Müzeye gelin',
  cta_label: 'Keşfet',
  image_path: 'ads/a.jpg',
  link_type: 'place' as const,
  place_slug: 'demo-kent-muzesi',
  event_slug: null,
  url: null,
  advertiser_name: 'Kent Müzesi',
};

const clients: ReturnType<typeof createQueryClient>[] = [];
afterEach(() => {
  clients.splice(0).forEach((c) => c.clear());
});

function renderUi(ui: React.ReactElement) {
  const client = createQueryClient();
  clients.push(client);
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>{ui}</I18nProvider>
    </QueryClientProvider>,
  );
}

describe('Reklam yerleşimi', () => {
  it('sponsorlu mekanları en üste koyar, organik listede tekrar etmez', () => {
    const promo: Promotions = {
      sponsored: [{ ...row('3'), sponsorship_id: 's3' }],
      topAd: null,
      inlineAds: [],
      inlineEvery: null,
    };
    const out = mergePromotions([row('1'), row('2'), row('3')], promo);
    expect(out.map((r) => r.key)).toEqual(['sp-3', '1', '2']);
    expect(out[0]).toMatchObject({ type: 'place', sponsored: true });
  });

  it('liste içi reklamı her N kartta bir ekler, reklam bitince eklemez', () => {
    const promo: Promotions = {
      sponsored: [],
      topAd: null,
      inlineAds: [ad],
      inlineEvery: 2,
    };
    const out = mergePromotions(['1', '2', '3', '4', '5'].map(row), promo);
    expect(out.map((r) => r.type)).toEqual(['place', 'place', 'ad', 'place', 'place', 'place']);
  });

  it('sonuç yoksa reklam da gösterilmez', () => {
    expect(
      mergePromotions([], { sponsored: [row('1')], topAd: ad, inlineAds: [ad], inlineEvery: 1 }),
    ).toEqual([]);
  });
});

describe('Reklam kartı', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockTrack.mockClear();
  });

  it('"Reklam" etiketi ve reklamveren adıyla gösterilir; gösterim ve tıklama ölçülür', async () => {
    const section = homeSectionSchema.parse({
      key: 'ad_top',
      kind: 'ad_slot',
      title: null,
      item_type: 'ad',
      items: [ad],
    }) as HomeSection;
    await renderUi(<HomeSectionView section={section} taxonomy={undefined} />);
    expect(screen.getByText('REKLAM')).toBeTruthy();
    expect(screen.getByText('Reklamveren: Kent Müzesi')).toBeTruthy();
    expect(mockTrack).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'impression', subject_id: 'a1' }),
    );
    fireEvent.press(screen.getByTestId('ad-a1'));
    expect(mockTrack).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'click', subject_id: 'a1' }),
    );
    expect(mockPush).toHaveBeenCalledWith('/place/demo-kent-muzesi');
  });

  it('sponsorlu bölüm kartları gösterim ve tıklama ölçer', async () => {
    const section = homeSectionSchema.parse({
      key: 'sponsored',
      kind: 'sponsored',
      title: null,
      items: [{ ...row('9'), sponsorship_id: 's9' }],
    }) as HomeSection;
    await renderUi(<HomeSectionView section={section} taxonomy={undefined} />);
    expect(mockTrack).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'impression',
        subject_type: 'sponsored_place',
        subject_id: 's9',
      }),
    );
    fireEvent.press(screen.getByText('Mekan 9'));
    expect(mockTrack).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'click', subject_id: 's9' }),
    );
  });
});
