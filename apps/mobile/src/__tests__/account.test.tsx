import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { isStrongEnough, emailSchemaRegex } from '@/auth/actions';
import { AuthProvider } from '@/auth/auth-provider';
import { safeNext } from '@/auth/navigation';
import { HomeSectionView } from '@/components/home/home-section';
import { validateReview } from '@/data/community';
import type { HomeSection } from '@/data/schemas';
import { I18nProvider } from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import SignUpScreen from '@/app/auth/sign-up';
import FavoritesScreen from '@/app/(tabs)/favorites';
import ProfileScreen from '@/app/(tabs)/profile';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  usePathname: () => '/',
  useLocalSearchParams: () => ({}),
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
  mockPush.mockClear();
});

function renderApp(ui: ReactElement) {
  const client = createQueryClient();
  clients.push(client);
  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <I18nProvider>{ui}</I18nProvider>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Doğrulama kuralları', () => {
  it('şifre en az 8 karakter, harf ve rakam içermeli', () => {
    expect(isStrongEnough('abc12345')).toBe(true);
    expect(isStrongEnough('abcdefgh')).toBe(false);
    expect(isStrongEnough('12345678')).toBe(false);
    expect(isStrongEnough('ab1')).toBe(false);
  });
  it('e-posta biçimi', () => {
    expect(emailSchemaRegex.test('a@b.co')).toBe(true);
    expect(emailSchemaRegex.test('a@b')).toBe(false);
    expect(emailSchemaRegex.test('a b@c.de')).toBe(false);
  });
  it('girişten sonra yalnızca uygulama içi yollara dönülür', () => {
    expect(safeNext('/place/x')).toBe('/place/x');
    expect(safeNext('//evil.com')).toBeNull();
    expect(safeNext('https://evil.com')).toBeNull();
    expect(safeNext(undefined)).toBeNull();
  });
  it('yorum: puan 1-5, metin 10-2000 karakter', () => {
    expect(validateReview(0, 'yeterince uzun metin')).toBe('ratingRequired');
    expect(validateReview(5, 'kısa')).toBe('bodyLength');
    expect(validateReview(5, 'x'.repeat(2001))).toBe('bodyLength');
    expect(validateReview(4, 'Çok güzel bir yerdi.')).toBeNull();
  });
});

describe('Kayıt formu', () => {
  it('eksik bilgilerde hataları gösterir, koşullar onaylanmadan göndermez', async () => {
    await renderApp(<SignUpScreen />);
    fireEvent.press(screen.getAllByText('Üye ol').at(-1)!);
    expect(await screen.findByText('Adınızı girin (en fazla 60 karakter).')).toBeTruthy();
    expect(screen.getByText('Geçerli bir e-posta adresi girin.')).toBeTruthy();
    expect(
      screen.getByText('Şifre çok zayıf. En az 8 karakter, harf ve rakam kullanın.'),
    ).toBeTruthy();
    expect(screen.getByText('Devam etmek için koşulları kabul etmelisiniz.')).toBeTruthy();
  });
});

describe('Misafir kullanıcı', () => {
  it('profil sekmesi giriş/üye ol çağrısı ve yasal metin bağlantıları gösterir', async () => {
    await renderApp(<ProfileScreen />);
    expect(screen.getByText('Ankara Burada hesabı')).toBeTruthy();
    expect(screen.queryByText('Hesabı sil')).toBeNull();
    fireEvent.press(screen.getByText('Giriş yap'));
    expect(mockPush).toHaveBeenCalledWith('/auth/sign-in');
  });

  it('favoriler sekmesi giriş ister', async () => {
    await renderApp(<FavoritesScreen />);
    expect(screen.getByText('Beğendiğiniz yerleri kaydetmek için giriş yapın.')).toBeTruthy();
    fireEvent.press(screen.getByText('Giriş yap'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/auth/sign-in',
      params: { next: '/favorites' },
    });
  });

  it('kalbe basınca favori yazmak yerine giriş ekranına yönlendirir', async () => {
    const section: HomeSection = {
      key: 'popular',
      kind: 'popular',
      title: null,
      item_type: 'place',
      items: [
        {
          id: 'p1',
          slug: 'demo-park',
          name: 'Demo Park',
          primary_category_id: 'c1',
          district_id: 'd1',
          lat: 39.9,
          lng: 32.8,
          rating_avg: 0,
          rating_count: 0,
          is_free: true,
          is_open: null,
          is_demo: true,
        },
      ],
    };
    await renderApp(<HomeSectionView section={section} taxonomy={undefined} />);
    fireEvent.press(screen.getByLabelText('Favorilere ekle'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/auth/sign-in', params: { next: '/' } });
  });
});
