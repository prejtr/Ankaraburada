import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { env, isBackendConfigured } from './env';

/**
 * Reklam/sponsorluk gösterim-tıklama ve mekan etkileşim ölçümü.
 *
 * - Cihaz için rastgele bir kimlik üretilir (reklam kimliği / IDFA kullanılmaz, uygulamalar arası
 *   takip yoktur). Sunucu bu kimliğin yalnızca tuzlu karmasını saklar.
 * - Olaylar kuyrukta toplanır ve toplu gönderilir; gönderim başarısız olursa sessizce düşer
 *   (ölçüm hiçbir zaman kullanıcı deneyimini bozmaz).
 * - Tekilleştirme sunucuda yapılır; burada aynı oturumdaki tekrar gösterimler ayrıca elenir.
 */
export type TrackEvent =
  | {
      kind: 'impression' | 'click';
      subject_type: 'advertisement' | 'sponsored_place';
      subject_id: string;
      placement_key?: string;
    }
  | { kind: 'view' | 'direction' | 'phone' | 'website'; place_id: string };

const DEVICE_KEY = 'ab.device_id';
const FLUSH_MS = 8000;
const MAX_BATCH = 50;

let queue: TrackEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let deviceId: Promise<string> | null = null;
const seenThisSession = new Set<string>();

function randomId() {
  const hex = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 32; i++) s += hex[Math.floor(Math.random() * 16)];
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

function getDeviceId() {
  deviceId ??= (async () => {
    try {
      const saved = await AsyncStorage.getItem(DEVICE_KEY);
      if (saved) return saved;
      const id = randomId();
      await AsyncStorage.setItem(DEVICE_KEY, id);
      return id;
    } catch {
      return randomId();
    }
  })();
  return deviceId;
}

export async function flush() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (queue.length === 0 || !isBackendConfigured) return;
  const batch = queue.slice(0, MAX_BATCH);
  queue = queue.slice(MAX_BATCH);
  try {
    await fetch(`${env.supabaseUrl}/functions/v1/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: env.supabaseKey },
      body: JSON.stringify({ device_id: await getDeviceId(), events: batch }),
      // Sayfa kapanırken de (web) isteğin tamamlanmasına izin verir
      keepalive: true,
    });
  } catch {
    // Ölçüm kaybı kabul edilebilir; yeniden deneme yapılmaz.
  }
  if (queue.length > 0) void flush();
}

export function track(event: TrackEvent) {
  if (!isBackendConfigured) return;
  const key =
    'subject_id' in event ? `${event.kind}:${event.subject_id}` : `${event.kind}:${event.place_id}`;
  // Gösterim ve görüntüleme oturumda bir kez gönderilir; tıklamalar her seferinde (sunucu eler)
  if (event.kind === 'impression' || event.kind === 'view') {
    if (seenThisSession.has(key)) return;
    seenThisSession.add(key);
  }
  queue.push(event);
  if (queue.length >= MAX_BATCH) void flush();
  else timer ??= setTimeout(() => void flush(), FLUSH_MS);
}

/** Yalnızca testler için */
export function __resetTracker() {
  queue = [];
  seenThisSession.clear();
  if (timer) clearTimeout(timer);
  timer = null;
}
export function __queued() {
  return queue;
}

AppState.addEventListener?.('change', (s) => {
  if (s !== 'active') void flush();
});
// Web önizlemesinde sekme kapanır/yenilenirken kuyruk gönderilir
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pagehide', () => void flush());
}
