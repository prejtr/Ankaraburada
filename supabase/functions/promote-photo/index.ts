// Onaylanan kullanıcı/işletme fotoğrafını özel `user-uploads` kovasından herkese açık
// `place-media` kovasına taşır. Yalnızca `photos.moderate` izni olan personel çağırabilir.
//
// Neden ayrı fonksiyon: kovalar arası kopyalama gizli (service role) anahtar gerektirir; bu anahtar
// panellerde veya mobil uygulamada bulunmaz, yalnızca Edge Function ortamında durur.
// Bağımlılıksız (yalnızca fetch) yazıldı.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const service = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return json(401, { error: 'unauthorized' });

  // 1) Çağıranın izni, kendi oturumuyla (RLS/izin fonksiyonları geçerli) doğrulanır.
  const ctxRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_my_staff_context`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, Authorization: auth, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const ctx = ctxRes.ok ? await ctxRes.json() : null;
  if (!ctx?.permissions?.includes('photos.moderate')) return json(403, { error: 'forbidden' });

  const { photo_id: photoId } = await req.json().catch(() => ({}));
  if (typeof photoId !== 'string' || !UUID.test(photoId))
    return json(400, { error: 'invalid_photo_id' });

  // 2) Fotoğraf onaylı ve hâlâ özel kovada olmalı.
  const rowRes = await fetch(
    `${SUPABASE_URL}/rest/v1/place_photos?id=eq.${photoId}&select=id,place_id,status,storage_bucket,storage_path`,
    { headers: service },
  );
  const [photo] = rowRes.ok ? await rowRes.json() : [];
  if (!photo) return json(404, { error: 'not_found' });
  if (photo.storage_bucket === 'place-media')
    return json(200, { path: photo.storage_path, already: true });
  if (photo.status !== 'approved' || photo.storage_bucket !== 'user-uploads')
    return json(409, { error: 'not_approved' });

  // 3) Kopyala → kaydı güncelle → özgün dosyayı sil.
  const src = await fetch(`${SUPABASE_URL}/storage/v1/object/user-uploads/${photo.storage_path}`, {
    headers: service,
  });
  if (!src.ok) return json(502, { error: 'download_failed' });
  const type = (src.headers.get('Content-Type') ?? '').split(';')[0];
  const ext = EXT[type];
  if (!ext) return json(415, { error: 'unsupported_type' });
  const dest = `places/${photo.place_id}/${photo.id}.${ext}`;
  const put = await fetch(`${SUPABASE_URL}/storage/v1/object/place-media/${dest}`, {
    method: 'POST',
    headers: {
      ...service,
      'Content-Type': type,
      'x-upsert': 'true',
      'Cache-Control': 'max-age=31536000',
    },
    body: await src.arrayBuffer(),
  });
  if (!put.ok) return json(502, { error: 'upload_failed' });

  const upd = await fetch(`${SUPABASE_URL}/rest/v1/place_photos?id=eq.${photo.id}`, {
    method: 'PATCH',
    headers: { ...service, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ storage_bucket: 'place-media', storage_path: dest }),
  });
  if (!upd.ok) return json(502, { error: 'update_failed' });

  await fetch(`${SUPABASE_URL}/storage/v1/object/user-uploads/${photo.storage_path}`, {
    method: 'DELETE',
    headers: service,
  });
  return json(200, { path: dest });
});
