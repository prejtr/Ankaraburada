import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { HomeSectionView } from '@/components/home/home-section';
import type { HomeSection } from '@/data/schemas';
import { I18nProvider } from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import ExploreScreen from '@/app/(tabs)/index';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  usePathname: () => '/',
  useFocusEffect: jest.fn(),
  useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true, replace: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

const clients: ReturnType<typeof createQueryClient>[] = [];
afterEach(() => {
  clients.splice(0).forEach((c) => c.clear());
});

function renderApp(ui: ReactElement) {
  const client = createQueryClient();
  clients.push(client);
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>{ui}</I18nProvider>
    </QueryClientProvider>,
  );
}

const placeRow = {
  id: 'p4',
  slug: 'demo-kahve-evi',
  name: 'Demo Kahve Evi',
  primary_category_id: 'c1',
  district_id: 'd1',
  lat: 39.9,
  lng: 32.86,
  rating_avg: 0,
  rating_count: 0,
  is_free: false,
  is_open: true,
  is_demo: true,
};

describe('Ana sayfa', () => {
  beforeEach(() => mockPush.mockClear());

  it('sunucu yapılandırılmamışsa sahte içerik yerine açık bir uyarı gösterir', async () => {
    // Testlerde EXPO_PUBLIC_SUPABASE_* tanımlı değil.
    await renderApp(<ExploreScreen />);
    expect(await screen.findByText(/Sunucu bağlantısı yapılandırılmamış/)).toBeTruthy();
    expect(screen.queryByText('Demo Kahve Evi')).toBeNull();
  });

  it('sponsorlu bölüm "Sponsorlu" başlığı ve etiketiyle gösterilir, karta basınca detaya gider', async () => {
    const section: HomeSection = {
      key: 'sponsored',
      kind: 'sponsored',
      title: null,
      item_type: 'place',
      items: [{ ...placeRow, sponsorship_id: 's1' }],
    };
    await renderApp(<HomeSectionView section={section} taxonomy={undefined} />);
    expect(screen.getByText('Sponsorlu')).toBeTruthy();
    expect(screen.getByText('Ücretli tanıtım')).toBeTruthy();
    expect(screen.getByText('SPONSORLU')).toBeTruthy();
    expect(screen.getByText('DEMO İÇERİK')).toBeTruthy();
    fireEvent.press(screen.getByText('Demo Kahve Evi'));
    expect(mockPush).toHaveBeenCalledWith('/place/demo-kahve-evi');
  });

  it('küratör listesi başlığını kullanır, yoksa varsayılan başlığa düşer', async () => {
    const curated: HomeSection = {
      key: 'weekend',
      kind: 'weekend',
      title: 'Demo: Hafta sonu',
      item_type: 'place',
      items: [placeRow],
    };
    const plain: HomeSection = {
      key: 'popular',
      kind: 'popular',
      title: null,
      item_type: 'place',
      items: [placeRow],
    };
    await renderApp(<HomeSectionView section={curated} taxonomy={undefined} />);
    expect(screen.getByText('Demo: Hafta sonu')).toBeTruthy();
    await renderApp(<HomeSectionView section={plain} taxonomy={undefined} />);
    expect(screen.getByText('Popüler yerler')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Tümünü gör: Popüler yerler'));
    expect(mockPush).toHaveBeenCalledWith('/search?sort=rating');
  });
});
