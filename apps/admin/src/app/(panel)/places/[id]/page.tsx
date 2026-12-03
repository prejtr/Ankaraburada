import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge, Button, Card, Notice, PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { VERIFY_METHODS } from '@/lib/place-form';
import { createClient } from '@/lib/supabase/server';
import { getTaxonomy } from '@/lib/taxonomy';
import { archivePlace } from '../actions';
import { PlaceForm, type PlaceEditorData } from '../place-form';

export const metadata: Metadata = { title: 'Mekanı düzenle' };

type Editor = PlaceEditorData & {
  id: string;
  rating_avg: number;
  rating_count: number;
  favorite_count: number;
  last_verified_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  verifications: {
    method: string;
    note: string | null;
    verified_at: string;
    verified_by: string | null;
  }[];
};

export default async function EditPlacePage({ params, searchParams }: PageProps<'/places/[id]'>) {
  await requireStaff('places.manage');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data }, tax] = await Promise.all([
    supabase.rpc('admin_place_editor', { p_id: id }),
    getTaxonomy(),
  ]);
  if (!data) notFound();
  const place = data as unknown as Editor;
  const methodLabel = new Map<string, string>(VERIFY_METHODS);

  return (
    <>
      <PageHeader
        title={place.translations?.tr?.name ?? place.slug ?? 'Mekan'}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={place.status ?? 'draft'} />
            {place.is_demo ? <Badge tone="demo">Demo içerik</Badge> : null}
            <span>
              /{place.slug} · Puan {Number(place.rating_avg).toFixed(1)} ({place.rating_count}) ·{' '}
              {place.favorite_count} favori
            </span>
          </span>
        }
      />
      <div className="mb-6 flex flex-col gap-3">
        {sp.saved ? <Notice tone="success">Kaydedildi.</Notice> : null}
        {typeof sp.error === 'string' ? <Notice tone="error">{sp.error}</Notice> : null}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <PlaceForm initial={place} taxonomy={tax} />
        <aside className="flex flex-col gap-4">
          <Card>
            <h2 className="font-bold">Kayıt</h2>
            <dl className="mt-2 grid grid-cols-2 gap-1 text-sm">
              <dt className="text-muted">Oluşturma</dt>
              <dd>{fmtDate(place.created_at)}</dd>
              <dt className="text-muted">Yayım</dt>
              <dd>{fmtDate(place.published_at)}</dd>
              <dt className="text-muted">Güncelleme</dt>
              <dd>{fmtDateTime(place.updated_at)}</dd>
              <dt className="text-muted">Son doğrulama</dt>
              <dd>{fmtDate(place.last_verified_at)}</dd>
            </dl>
          </Card>
          <Card>
            <h2 className="font-bold">Doğrulama geçmişi</h2>
            {place.verifications.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Henüz doğrulanmadı.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2 text-sm">
                {place.verifications.map((v, i) => (
                  <li key={i}>
                    <p className="font-semibold">{methodLabel.get(v.method) ?? v.method}</p>
                    <p className="text-muted">
                      {fmtDate(v.verified_at)} · {v.verified_by ?? 'Silinmiş kullanıcı'}
                    </p>
                    {v.note ? <p>{v.note}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {place.status !== 'archived' ? (
            <Card>
              <h2 className="font-bold">Arşivle</h2>
              <p className="mt-1 text-sm text-muted">
                Mekan uygulamadan kalkar; veriler korunur ve geri alınabilir.
              </p>
              <form action={archivePlace} className="mt-3">
                <input type="hidden" name="id" value={place.id} />
                <Button variant="danger" type="submit" className="w-full">
                  Mekanı arşivle
                </Button>
              </form>
            </Card>
          ) : null}
        </aside>
      </div>
    </>
  );
}
