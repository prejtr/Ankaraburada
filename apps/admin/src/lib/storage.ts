import 'server-only';
import type { createClient } from '@/lib/supabase/server';

type Db = Awaited<ReturnType<typeof createClient>>;

/** Özel kovalardaki dosyalar için 10 dakikalık imzalı bağlantılar üretir. */
export async function signedUrls(db: Db, bucket: string, paths: string[]) {
  if (paths.length === 0) return new Map<string, string>();
  const { data } = await db.storage.from(bucket).createSignedUrls(paths, 600);
  return new Map(
    (data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl as string]),
  );
}

export function publicUrl(db: Db, bucket: string, path: string) {
  return db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
