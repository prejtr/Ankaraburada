import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import PlaceDetailScreen from '@/app/place/[slug]';
import type { PlaceDetail } from '@/data/detail-schemas';
import { I18nProvider } from '@/i18n';
import { createQueryClient } from '@/lib/query-client';

const mockDetail: { value: PlaceDetail | null } = { value: null };
jest.mock('@/data/detail', () => ({
  usePlaceDetail: () => ({
    isPending: false,
    error: null,
    data: mockDetail.value,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/data/taxonomy', () => ({ useTaxonomy: () => ({ data: undefined }) }));
jest.mock('expo-router', () => ({
  usePathname: () => '/',
  useLocalSearchParams: () => ({ slug: 'demo-kent-muzesi' }),
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
    replace: jest.fn(),
  }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

const base: PlaceDetail = {
  id: 'p1',
  slug: 'demo-kent-muzesi',
  name: 'Demo Kent Müzesi',
  short_description: 'Kısa',
  description: 'Kurgusal örnek müze.',
  directions_note: null,
  translation_status: 'reviewed',
  primary_category_id: 'c1',
  category_ids: [],
  district_id: 'd1',
  address: 'Demo Mahallesi No:1',
  postal_code: null,
  phone: null,
  website: 'https://example.com',
  email: null,
  instagram: null,
  lat: 39.94,
  lng: 32.86,
  is_free: false,
  price_note_required: false,
  rating_avg: 0,
  rating_count: 0,
  favorite_count: 0,
  is_open: true,
  source_type: 'demo',
  source_url: null,
  last_verified_at: null,
  updated_at: '2026-12-03T10:00:00Z',
  is_demo: true,
  hours: [{ weekday: 2, opens: '09:00', closes: '17:30' }],
  hour_exceptions: [],
  prices: [
    { id: 'pr1', amount: 100, currency: 'TRY', label: 'Tam', note: null },
    { id: 'pr2', amount: null, currency: 'TRY', label: 'Grup', note: null },
  ],
  amenities: [],
  attributes: [
    { key: 'museum_card_valid', type: 'boolean', label: 'Müzekart geçerli', value: true },
  ],
  photos: [],
  reviews: [],
  events: [],
};

async function renderScreen() {
  const client = createQueryClient();
  const utils = await render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <PlaceDetailScreen />
      </I18nProvider>
    </QueryClientProvider>,
  );
  return { ...utils, client };
}

describe('Mekan detayı', () => {
  it('demo etiketi, bilgi kaynağı ve doğrulanmamış durumu açıkça gösterir', async () => {
    mockDetail.value = base;
    const { client } = await renderScreen();
    expect(await screen.findByText('DEMO İÇERİK')).toBeTruthy();
    expect(screen.getByText('Demo içerik (kurgusal)')).toBeTruthy();
    expect(screen.getByText(/Henüz doğrulanmadı/)).toBeTruthy();
    client.clear();
  });

  it('fiyatları, fiyatı olmayan kalemi ve özellikleri gösterir', async () => {
    mockDetail.value = base;
    const { client } = await renderScreen();
    expect(await screen.findByText('Tam')).toBeTruthy();
    expect(screen.getByText('Bilgi için arayın')).toBeTruthy();
    expect(screen.getByText('Müzekart geçerli')).toBeTruthy();
    expect(screen.getByText('Evet')).toBeTruthy();
    client.clear();
  });

  it('telefon yoksa "Ara" düğmesi gösterilmez, web sitesi varsa gösterilir', async () => {
    mockDetail.value = base;
    const { client } = await renderScreen();
    expect(await screen.findByLabelText('Web sitesi')).toBeTruthy();
    expect(screen.queryByLabelText('Ara')).toBeNull();
    expect(screen.getByLabelText('Yol tarifi')).toBeTruthy();
    client.clear();
  });

  it('yorum yoksa uydurma yorum göstermez , yorum yazma ve bildirim bağlantılarını gösterir', async () => {
    mockDetail.value = base;
    const { client } = await renderScreen();
    expect(await screen.findByText('Henüz yorum yok.')).toBeTruthy();
    expect(screen.getByText('Yorum yaz')).toBeTruthy();
    expect(screen.getByText('Bilgi hatalı mı?')).toBeTruthy();
    client.clear();
  });

  it('bulunamayan mekan için açık bir mesaj gösterir', async () => {
    mockDetail.value = null;
    const { client } = await renderScreen();
    expect(await screen.findByText('Bu mekan bulunamadı veya yayından kaldırıldı.')).toBeTruthy();
    client.clear();
  });
});
