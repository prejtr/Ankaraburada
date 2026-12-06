import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json'u temel alır; hesaba/ortama bağlı değerleri ortam değişkeninden ekler.
 * Bu değerler depoya yazılmaz, EAS ortam değişkenlerinde tutulur (docs/RELEASE.md):
 *
 * - EAS_PROJECT_ID: `eas init` sonrası Expo projesinin kimliği (EAS Update adresi için)
 * - EXPO_OWNER: Expo hesap adı
 * - GOOGLE_MAPS_ANDROID_API_KEY: Android'de harita için (paket adı + SHA-1 ile kısıtlı anahtar)
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId = process.env.EAS_PROJECT_ID;
  const owner = process.env.EXPO_OWNER;
  const mapsKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;

  return {
    ...config,
    name: config.name ?? 'Ankara Burada',
    slug: config.slug ?? 'ankara-burada',
    ...(owner ? { owner } : {}),
    updates: {
      ...config.updates,
      ...(projectId ? { url: `https://u.expo.dev/${projectId}` } : {}),
    },
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { projectId } } : {}),
    },
    android: {
      ...config.android,
      ...(mapsKey ? { config: { googleMaps: { apiKey: mapsKey } } } : {}),
    },
  };
};
