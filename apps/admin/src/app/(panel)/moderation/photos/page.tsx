import type { Metadata } from 'next';
import Link from 'next/link';
import { DecisionCard, QueuePage } from '@/components/moderation';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime } from '@/lib/format';
import { trOf } from '@/lib/names';
import { publicUrl, signedUrls } from '@/lib/storage';
import { createClient } from '@/lib/supabase/server';
import { Button, Card } from '@/components/ui';
import { moderatePhoto, retryPromotePhoto } from '../actions';

export const metadata: Metadata = { title: 'Fotoğraf moderasyonu' };
const SOURCES: Record<string, string> = {
  user: 'Kullanıcı',
  business: 'İşletme',
  editorial: 'Editoryal',
};

export default async function PhotosQueue({ searchParams }: PageProps<'/moderation/photos'>) {
  await requireStaff('photos.moderate');
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from('place_photos')
    .select(
      'id, storage_bucket, storage_path, caption, attribution, source, created_at, profiles(display_name), places!place_photos_place_id_fkey(id, slug, place_translations(name, locale))',
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(30);
  const rows = data ?? [];
  // Onaylanmış ama herkese açık kovaya taşınamamış fotoğraflar (uygulamada görünmez)
  const { data: stuck } = await supabase
    .from('place_photos')
    .select('id, storage_path')
    .eq('status', 'approved')
    .eq('storage_bucket', 'user-uploads')
    .limit(20);
  const privatePaths = rows
    .filter((r) => r.storage_bucket === 'user-uploads')
    .map((r) => r.storage_path);
  const signed = await signedUrls(supabase, 'user-uploads', privatePaths);
  const url = (r: (typeof rows)[number]) =>
    r.storage_bucket === 'user-uploads'
      ? signed.get(r.storage_path)
      : publicUrl(supabase, r.storage_bucket, r.storage_path);

  return (
    <QueuePage
      title="Fotoğraflar"
      description="Kullanıcı ve işletme fotoğrafları onaylanmadan yayımlanmaz. Kişisel veri, plaka, yüz veya telifli içerik olup olmadığını kontrol edin."
      sp={sp}
      empty={rows.length === 0 && !stuck?.length}
    >
      {stuck && stuck.length > 0 ? (
        <Card className="border-danger">
          <p className="font-semibold">
            {stuck.length} onaylı fotoğraf yayına taşınamadı ve uygulamada görünmüyor.
          </p>
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {stuck.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="truncate font-mono text-xs">{p.storage_path}</span>
                <form action={retryPromotePhoto}>
                  <input type="hidden" name="id" value={p.id} />
                  <Button type="submit" variant="secondary" className="min-h-8 px-3">
                    Yayına taşı
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {rows.map((r) => {
        const src = url(r);
        return (
          <DecisionCard
            key={r.id}
            id={r.id}
            action={moderatePhoto}
            notePlaceholder="Ret nedeni (yükleyene bildirilir)"
            decisions={[
              { value: 'approve', label: 'Onayla', variant: 'primary' },
              { value: 'reject', label: 'Reddet', variant: 'danger' },
            ]}
          >
            <div className="flex flex-col gap-4 md:flex-row">
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src}
                  alt={r.caption ?? 'Bekleyen fotoğraf'}
                  className="max-h-72 rounded-xl object-contain md:w-96"
                />
              ) : (
                <div className="flex h-48 items-center justify-center rounded-xl bg-background text-sm text-muted md:w-96">
                  Önizleme alınamadı
                </div>
              )}
              <div className="flex flex-col gap-1 text-sm">
                {r.places ? (
                  <Link
                    href={`/places/${r.places.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {trOf(r.places.place_translations, r.places.slug)}
                  </Link>
                ) : null}
                <p className="text-muted">
                  {SOURCES[r.source] ?? r.source} · {r.profiles?.display_name ?? '—'} ·{' '}
                  {fmtDateTime(r.created_at)}
                </p>
                {r.caption ? <p>{r.caption}</p> : null}
                {r.attribution ? (
                  <p className="text-muted">Telif / kaynak: {r.attribution}</p>
                ) : null}
              </div>
            </div>
          </DecisionCard>
        );
      })}
    </QueuePage>
  );
}
