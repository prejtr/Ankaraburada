// Testlerde cihaz dili Türkçe kabul edilir.
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'tr-TR', languageCode: 'tr' }],
}));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-maps', () => {
  const { View } = require('react-native');
  const MapView = (props) =>
    require('react').createElement(View, { testID: 'map' }, props.children);
  const Marker = () => null;
  return { __esModule: true, default: MapView, Marker, PROVIDER_DEFAULT: undefined };
});
jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(async () => ({
    status: 'undetermined',
    canAskAgain: true,
  })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'denied' })),
  getLastKnownPositionAsync: jest.fn(async () => null),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));
