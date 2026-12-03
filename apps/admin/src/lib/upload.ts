import 'server-only';
import type { createClient } from '@/lib/supabase/server';

type Db = Awaited<ReturnType<typeof createClient>>;

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

/** Dosya türünü uzantıya değil içeriğin ilk baytlarına göre doğrular. */
export function sniffType(head: Uint8Array): string | null {
  const b = head;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50
  )
    return 'image/webp';
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'application/pdf';
  return null;
}

/**
 * Kullanıcının oturumuyla Storage'a yükler (kova politikaları geçerli).
 * Dönen yol: `${folder}/${uuid}.${ext}`
 */
export async function uploadFile(
  db: Db,
  bucket: string,
  folder: string,
  file: File,
  allowed: string[],
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  if (file.size === 0) return { ok: false, message: 'Dosya boş.' };
  if (file.size > MAX_FILE_BYTES)
    return { ok: false, message: `${file.name}: en fazla 10 MB olabilir.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffType(bytes.subarray(0, 16));
  if (!type || !allowed.includes(type))
    return { ok: false, message: `${file.name}: desteklenmeyen dosya türü.` };
  const path = `${folder}/${crypto.randomUUID()}.${EXT[type]}`;
  const { error } = await db.storage
    .from(bucket)
    .upload(path, bytes, { contentType: type, upsert: false });
  if (error) return { ok: false, message: `${file.name}: yüklenemedi.` };
  return { ok: true, path };
}
