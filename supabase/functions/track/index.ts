// Reklam/sponsorluk gösterim-tıklama ve mekan etkileşim olaylarını alır.
//
// Uygulama rastgele bir cihaz kimliği gönderir; burada gizli tuzla SHA-256 karması alınır ve
// yalnızca karma saklanır (ham kimlik, IP veya kullanıcı kimliği tutulmaz). Tekilleştirme ve
// doğrulama veritabanında `public.track_events` içinde yapılır; o fonksiyonu yalnızca service
// role çağırabilir, bu yüzden istemciler doğrudan sayaç yazamaz.
// Bağımlılıksız (yalnızca fetch).

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
// Canlıda `supabase secrets set TRACK_SALT=...` ile ayrı bir tuz verilmelidir.
const SALT = Deno.env.get('TRACK_SALT') ?? SERVICE_KEY;

const MAX_BODY = 16_000;
const MAX_EVENTS = 50;
const DEVICE = /^[A-Za-z0-9-]{16,64}$/;
const KINDS = new Set(['impression', 'click', 'view', 'direction', 'phone', 'website']);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY)
    return json(413, { error: 'too_large' });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json(413, { error: 'too_large' });
  let body: { device_id?: unknown; events?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'invalid_json' });
  }

  if (typeof body.device_id !== 'string' || !DEVICE.test(body.device_id))
    return json(400, { error: 'invalid_device' });
  if (!Array.isArray(body.events) || body.events.length === 0 || body.events.length > MAX_EVENTS)
    return json(400, { error: 'invalid_events' });

  // Yalnızca bilinen alanlar iletilir
  const events = body.events
    .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
    .filter((e) => typeof e.kind === 'string' && KINDS.has(e.kind))
    .map((e) => ({
      kind: e.kind,
      subject_type: typeof e.subject_type === 'string' ? e.subject_type : undefined,
      subject_id: typeof e.subject_id === 'string' ? e.subject_id : undefined,
      placement_key: typeof e.placement_key === 'string' ? e.placement_key.slice(0, 40) : undefined,
      place_id: typeof e.place_id === 'string' ? e.place_id : undefined,
    }));
  if (events.length === 0) return json(200, { accepted: 0 });

  // Kaynak başına oran sınırı: IP günlük değişen tuzla karmalanır, ham hali hiçbir yere yazılmaz.
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const rateKey = await sha256(`${SALT}:rate:${day}:${ip}`);

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/track_events_limited`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_device_hash: await sha256(`${SALT}:${body.device_id}`),
      p_events: events,
      p_rate_key: rateKey,
    }),
  });
  if (!res.ok) return json(502, { error: 'ingest_failed' });
  return json(200, { accepted: await res.json() });
});
