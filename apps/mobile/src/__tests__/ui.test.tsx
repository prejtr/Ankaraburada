import { fireEvent, screen } from '@testing-library/react-native';
import { Badge, Button, ErrorState, PlaceCard, type PlaceCardData } from '@/ui';
import { renderWithProviders } from './test-utils';

const place: PlaceCardData = {
  id: '1',
  name: 'Demo Kent Müzesi',
  subtitle: 'Müze · Altındağ',
  ratingAvg: 4.25,
  ratingCount: 12,
  distanceM: 1234,
  isOpen: true,
  isDemo: true,
  isSponsored: true,
};

describe('Badge', () => {
  it('Türkçe kurallarıyla büyük harfe çevirir (i → İ)', async () => {
    await renderWithProviders(<Badge label="Ücretsiz giriş" tone="free" />);
    expect(screen.getByText('ÜCRETSİZ GİRİŞ')).toBeTruthy();
  });
});

describe('PlaceCard', () => {
  it('demo ve sponsorlu etiketlerini her zaman gösterir', async () => {
    await renderWithProviders(<PlaceCard place={place} />);
    expect(screen.getByText('DEMO İÇERİK')).toBeTruthy();
    expect(screen.getByText('SPONSORLU')).toBeTruthy();
  });

  it('puanı, açık durumunu ve mesafeyi Türkçe biçimler', async () => {
    await renderWithProviders(<PlaceCard place={place} variant="row" />);
    expect(screen.getByText('Şu an açık')).toBeTruthy();
    expect(screen.getByText('1,2 km')).toBeTruthy();
    expect(screen.getByText(/4,3/)).toBeTruthy();
  });

  it('saat bilgisi yoksa açık/kapalı yazmaz (varsayım yapmaz)', async () => {
    await renderWithProviders(<PlaceCard place={{ ...place, isOpen: null }} />);
    expect(screen.queryByText('Şu an açık')).toBeNull();
    expect(screen.queryByText('Kapalı')).toBeNull();
  });

  it('ekran okuyucu için anlamlı etiket üretir', async () => {
    await renderWithProviders(<PlaceCard place={place} />);
    expect(screen.getByLabelText(/Demo Kent Müzesi, Müze · Altındağ/)).toBeTruthy();
  });

  it.each(['feature', 'row', 'tile'] as const)(
    'favori düğmesi kart tıklamasından bağımsız çalışır (%s)',
    async (variant) => {
      const onPress = jest.fn();
      const onToggle = jest.fn();
      await renderWithProviders(
        <PlaceCard place={place} variant={variant} onPress={onPress} onToggleFavorite={onToggle} />,
      );
      fireEvent.press(screen.getByLabelText('Favorilere ekle'));
      expect(onToggle).toHaveBeenCalledTimes(1);
      expect(onPress).not.toHaveBeenCalled();
    },
  );
});

describe('Button', () => {
  it('devre dışıyken basılamaz', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<Button label="Kaydet" onPress={onPress} disabled />);
    fireEvent.press(screen.getByRole('button', { name: 'Kaydet' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('yüklenirken meşgul durumu bildirir', async () => {
    await renderWithProviders(<Button label="Kaydet" loading />);
    expect(screen.getByRole('button', { name: 'Kaydet' }).props.accessibilityState).toMatchObject({
      busy: true,
    });
  });
});

describe('ErrorState', () => {
  it('tekrar dene düğmesi çalışır', async () => {
    const onRetry = jest.fn();
    await renderWithProviders(<ErrorState onRetry={onRetry} />);
    fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
