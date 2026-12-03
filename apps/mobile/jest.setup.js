// Testlerde cihaz dili Türkçe kabul edilir.
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'tr-TR', languageCode: 'tr' }],
}));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
