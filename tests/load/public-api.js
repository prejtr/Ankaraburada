// k6 yük testi: uygulamanın ziyaretçi olarak en sık çağırdığı uçlar.
//   SUPABASE_URL=... SUPABASE_KEY=<publishable> k6 run tests/load/public-api.js
// Varsayılan profil kısa bir duman testidir; canlıya yakın ölçüm için VUS/DURATION verin
// (ör. VUS=100 DURATION=5m). CANLI PROJEYE yalnızca planlı bir zamanda ve sağlayıcı
// limitleri göz önünde tutularak çalıştırın.
import http from 'k6/http';
import { check, group, sleep } from 'k6';

const API = __ENV.SUPABASE_URL || 'http://127.0.0.1:54321';
const KEY = __ENV.SUPABASE_KEY;
if (!KEY) throw new Error('SUPABASE_KEY (publishable anahtar) gerekli');

export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '20s', target: Number(__ENV.VUS || 20) },
        { duration: __ENV.DURATION || '1m', target: Number(__ENV.VUS || 20) },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:home_feed}': ['p(95)<800'],
    'http_req_duration{name:search}': ['p(95)<800'],
    'http_req_duration{name:place_detail}': ['p(95)<600'],
    'http_req_duration{name:track}': ['p(95)<500'],
  },
};

const headers = { apikey: KEY, 'Content-Type': 'application/json' };
const rpc = (fn, body, name) =>
  http.post(`${API}/rest/v1/rpc/${fn}`, JSON.stringify(body), { headers, tags: { name } });
const QUERIES = ['müze', 'kahve', 'park', 'kale', 'ocakbaşı', 'kitap'];
const SLUGS = (__ENV.SLUGS || 'demo-kent-muzesi,demo-kahve-evi').split(',');

export default function () {
  const locale = Math.random() < 0.8 ? 'tr' : 'en';
  group('ana sayfa', () => {
    const r = rpc('get_home_feed', { p_locale: locale }, 'home_feed');
    check(r, { 'home 200': (x) => x.status === 200 });
  });
  sleep(1 + Math.random() * 2);
  group('arama', () => {
    const q = QUERIES[Math.floor(Math.random() * QUERIES.length)];
    const r = rpc('search_places', { p_query: q, p_locale: locale, p_limit: 20 }, 'search');
    check(r, { 'arama 200': (x) => x.status === 200 });
  });
  sleep(1 + Math.random() * 2);
  group('mekan detayı', () => {
    const slug = SLUGS[Math.floor(Math.random() * SLUGS.length)];
    const r = rpc('get_place_detail', { p_slug: slug, p_locale: locale }, 'place_detail');
    check(r, { 'detay 200': (x) => x.status === 200 });
    const t = http.post(
      `${API}/functions/v1/track`,
      JSON.stringify({
        device_id: `k6-${__VU}-${'x'.repeat(16)}`,
        events: [{ kind: 'view', place_id: '00000000-0000-0000-0000-000000000000' }],
      }),
      { headers, tags: { name: 'track' } },
    );
    check(t, { 'track 200': (x) => x.status === 200 });
  });
  sleep(2 + Math.random() * 3);
}
