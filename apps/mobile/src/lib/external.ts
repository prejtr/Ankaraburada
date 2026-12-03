import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform, Share } from 'react-native';

/** Cihazın harita uygulamasında yol tarifi açar (Apple Haritalar / Google Haritalar). */
export function openDirections(lat: number, lng: number, label: string) {
  const q = encodeURIComponent(label);
  const url = Platform.select({
    ios: `maps://?daddr=${lat},${lng}&q=${q}`,
    android: `geo:0,0?q=${lat},${lng}(${q})`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  });
  return Linking.openURL(url).catch(() =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`),
  );
}

export function callPhone(phone: string) {
  return Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);
}

export function openWebsite(url: string) {
  if (!/^https?:\/\//i.test(url)) return Promise.resolve();
  return Platform.OS === 'web' ? Linking.openURL(url) : WebBrowser.openBrowserAsync(url);
}

/** Uygulama içi bağlantı (ankaraburada://...) ve metin paylaşımı */
export function sharePlace(title: string, path: string) {
  const url = `ankaraburada://${path.replace(/^\//, '')}`;
  return Share.share({ title, message: `${title}\n${url}` }).catch(() => undefined);
}
