import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/action-form';
import { HoursFields } from '@/components/hours-fields';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Notice,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { publicUrl, signedUrls } from '@/lib/storage';
import { createClient } from '@/lib/supabase/server';
import { getTaxonomy, type Option } from '@/lib/taxonomy';
import { cancelEdit, deletePhoto, requestEdit, saveFree, setCover, uploadPhoto } from '../actions';

export const metadata: Metadata = { title: 'Mekan' };

interface Tr {
  name?: string;
  short_description?: string | null;
  description?: string | null;
}
interface Editor {
  id: string;
  slug: string;
  status: string;
  is_demo: boolean;
  primary_category_id: string;
  district_id: string;
  lat: number;
  lng: number;
  address: string;
  postal_code: string | null;
  phone: string | null;
  website: string | null;
  email: string | null;
  instagram: string | null;
  is_free: boolean;
  cover_photo_id: string | null;
  rating_avg: number;
  rating_count: number;
  translations: Record<string, Tr>;
  hours: { weekday: number; opens: string; closes: string }[];
  amenity_ids: string[];
  pending_edit: { id: string; changes: Record<string, unknown>; created_at: string } | null;
  last_decision: { status: string; review_note: string | null; reviewed_at: string } | null;
  photos: {
    id: string;
    bucket: string;
    path: string;
    status: string;
    source: string;
    caption: string | null;
  }[];
  max_photos: number;
}

const FIELD_LABELS: Record<string, string> = {
  address: 'Adres',
  postal_code: 'Posta kodu',
  primary_category_id: 'Kategori',
  district_id: 'İlçe',
  location: 'Konum',
  name: 'Ad',
  short_description: 'Kısa açıklama',
  description: 'Açıklama',
};

function describeChanges(changes: Record<string, unknown>, names: Map<string, string>) {
  const rows: { label: string; value: string }[] = [];
  for (const [k, v] of Object.entries(changes)) {
    if (k === 'translations') {
      for (const [loc, fields] of Object.entries(
        v as Record<string, Record<string, string | null>>,
      ))
        for (const [f, val] of Object.entries(fields))
          rows.push({
            label: `${FIELD_LABELS[f] ?? f} (${loc.toUpperCase()})`,
            value: val ?? '(boş)',
          });
    } else if (k === 'location') {
      const l = v as { lat: number; lng: number };
      rows.push({ label: 'Konum', value: `${l.lat}, ${l.lng}` });
    } else {
      rows.push({
        label: FIELD_LABELS[k] ?? k,
        value: names.get(String(v)) ?? String(v ?? '(boş)'),
      });
    }
  }
  return rows;
}

export default async function PlacePage({ params, searchParams }: PageProps<'/places/[id]'>) {
  await requireBusiness();
  const { id } = await params;
  const sp = await searchParams;
  const db = await createClient();
  const { data, error } = await db.rpc('business_place_editor', { p_place: id });
  if (error || !data) notFound();
  const p = data as unknown as Editor;
  const tax = await getTaxonomy();
  const names = new Map<string, string>(
    [...tax.categories, ...tax.districts].map((o: Option) => [o.id, o.name]),
  );
  const tr = p.translations.tr ?? {};
  const en = p.translations.en ?? {};

  const pendingSigned = await signedUrls(
    db,
    'user-uploads',
    p.photos.filter((ph) => ph.bucket === 'user-uploads').map((ph) => ph.path),
  );
  const photoUrl = (ph: Editor['photos'][number]) =>
    ph.bucket === 'place-media'
      ? publicUrl(db, 'place-media', ph.path)
      : pendingSigned.get(ph.path);
  const activeBusinessPhotos = p.photos.filter(
    (ph) => ph.source === 'business' && ph.status !== 'rejected',
  ).length;

  const flash = sp.requested
    ? 'Değişiklik talebiniz ekibimize iletildi. Onaylandığında uygulamada görünür.'
    : sp.cancelled
      ? 'Talep iptal edildi.'
      : sp.photo_deleted
        ? 'Fotoğraf silindi.'
        : sp.cover
          ? 'Kapak fotoğrafı güncellendi.'
          : null;

  return (
    <>
      <PageHeader
        title={tr.name ?? p.slug}
        description={
          <>
            <Badge tone={p.status} /> {p.is_demo ? <Badge tone="demo">Demo içerik</Badge> : null}{' '}
            <span className="text-sm">
              ★ {Number(p.rating_avg).toFixed(1)} ({p.rating_count} yorum) · /{p.slug}
            </span>
          </>
        }
      />
      {flash ? (
        <div className="mb-4">
          <Notice tone="success">{flash}</Notice>
        </div>
      ) : null}
      {typeof sp.error === 'string' ? (
        <div className="mb-4">
          <Notice tone="error">{sp.error}</Notice>
        </div>
      ) : null}
      {p.status !== 'published' ? (
        <div className="mb-4">
          <Notice tone="info">Bu mekan şu an uygulamada yayında değil.</Notice>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <h2 className="text-lg font-bold">Hemen yayına giren bilgiler</h2>
          <p className="mb-4 text-sm text-muted">
            İletişim, ücretsiz giriş, çalışma saatleri ve olanaklar onay beklemeden güncellenir.
          </p>
          <ActionForm fn={saveFree} submit="Kaydet">
            <input type="hidden" name="id" value={p.id} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Telefon">
                <Input name="phone" type="tel" defaultValue={p.phone ?? ''} />
              </Field>
              <Field label="Web sitesi">
                <Input name="website" defaultValue={p.website ?? ''} placeholder="https://" />
              </Field>
              <Field label="E-posta">
                <Input name="email" type="email" defaultValue={p.email ?? ''} />
              </Field>
              <Field label="Instagram kullanıcı adı">
                <Input
                  name="instagram"
                  defaultValue={p.instagram ?? ''}
                  placeholder="kullaniciadi"
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="is_free" defaultChecked={p.is_free} className="size-4" />{' '}
              Giriş ücretsiz
            </label>
            <fieldset>
              <legend className="mb-1 font-semibold">Çalışma saatleri</legend>
              <p className="mb-3 text-sm text-muted">
                Gece yarısını geçen saatlerde kapanışı ertesi günün saati olarak girin (ör. 18:00 –
                02:00). Bilmediğiniz günleri boş bırakın.
              </p>
              <HoursFields hours={p.hours} />
            </fieldset>
            <fieldset>
              <legend className="mb-2 font-semibold">Olanaklar</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {tax.amenities.map((o) => (
                  <label key={o.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="amenity_ids"
                      value={o.id}
                      defaultChecked={p.amenity_ids.includes(o.id)}
                      className="size-4"
                    />
                    {o.name}
                  </label>
                ))}
              </div>
            </fieldset>
          </ActionForm>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">Onay gerektiren bilgiler</h2>
          <p className="mb-4 text-sm text-muted">
            Ad, açıklama, adres, konum, kategori ve ilçe değişiklikleri yanlış bilgiyi önlemek için
            ekibimizce incelenir. Yalnızca değiştirdiğiniz alanlar talebe eklenir.
          </p>
          {p.pending_edit ? (
            <div className="mb-4 rounded-xl border border-accent/50 bg-accent/10 p-4">
              <p className="font-semibold">
                Onay bekleyen talep · {fmtDateTime(p.pending_edit.created_at)}
              </p>
              <ul className="mt-2 text-sm">
                {describeChanges(p.pending_edit.changes, names).map((r) => (
                  <li key={r.label}>
                    <span className="text-muted">{r.label}:</span> {r.value}
                  </li>
                ))}
              </ul>
              <form action={cancelEdit} className="mt-3">
                <input type="hidden" name="request_id" value={p.pending_edit.id} />
                <input type="hidden" name="place_id" value={p.id} />
                <Button type="submit" variant="secondary">
                  Talebi iptal et
                </Button>
              </form>
              <p className="mt-2 text-xs text-muted">
                Yeni bir talep gönderirseniz bu talebin yerine geçer.
              </p>
            </div>
          ) : null}
          {p.last_decision?.status === 'rejected' ? (
            <div className="mb-4">
              <Notice tone="error">
                Son talebiniz {fmtDate(p.last_decision.reviewed_at)} tarihinde reddedildi
                {p.last_decision.review_note ? `: ${p.last_decision.review_note}` : '.'}
              </Notice>
            </div>
          ) : null}
          <ActionForm fn={requestEdit} submit="Onaya gönder" pendingLabel="Gönderiliyor…">
            <input type="hidden" name="id" value={p.id} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Ad (Türkçe) *">
                <Input
                  name="tr_name"
                  defaultValue={tr.name ?? ''}
                  required
                  minLength={2}
                  maxLength={120}
                />
              </Field>
              <Field label="Ad (İngilizce)">
                <Input name="en_name" defaultValue={en.name ?? ''} maxLength={120} />
              </Field>
              <Field label="Kısa açıklama (Türkçe)">
                <Input
                  name="tr_short_description"
                  defaultValue={tr.short_description ?? ''}
                  maxLength={200}
                />
              </Field>
              <Field label="Kısa açıklama (İngilizce)">
                <Input
                  name="en_short_description"
                  defaultValue={en.short_description ?? ''}
                  maxLength={200}
                />
              </Field>
              <Field label="Açıklama (Türkçe)">
                <Textarea
                  name="tr_description"
                  defaultValue={tr.description ?? ''}
                  rows={5}
                  maxLength={8000}
                />
              </Field>
              <Field label="Açıklama (İngilizce)">
                <Textarea
                  name="en_description"
                  defaultValue={en.description ?? ''}
                  rows={5}
                  maxLength={8000}
                />
              </Field>
              <Field label="Kategori *">
                <Select name="primary_category_id" defaultValue={p.primary_category_id}>
                  {tax.categories.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="İlçe *">
                <Select name="district_id" defaultValue={p.district_id}>
                  {tax.districts.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Adres *">
                <Input
                  name="address"
                  defaultValue={p.address}
                  required
                  minLength={5}
                  maxLength={300}
                />
              </Field>
              <Field label="Posta kodu">
                <Input name="postal_code" defaultValue={p.postal_code ?? ''} inputMode="numeric" />
              </Field>
              <Field
                label="Enlem *"
                hint="Haritadan kopyaladığınız “enlem, boylam” değerini buraya yapıştırabilirsiniz."
              >
                <Input name="lat" defaultValue={String(p.lat)} inputMode="decimal" required />
              </Field>
              <Field label="Boylam *">
                <Input name="lng" defaultValue={String(p.lng)} inputMode="decimal" />
              </Field>
            </div>
          </ActionForm>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">Fotoğraflar</h2>
          <p className="mb-4 text-sm text-muted">
            Paketiniz bu mekan için {p.max_photos} fotoğrafa izin veriyor ({activeBusinessPhotos}{' '}
            kullanılıyor). Fotoğraflar onaydan sonra yayına girer. Yalnızca hakkına sahip olduğunuz
            görselleri yükleyin.
          </p>
          {p.photos.length > 0 ? (
            <ul className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {p.photos.map((ph) => {
                const url = photoUrl(ph);
                return (
                  <li key={ph.id} className="overflow-hidden rounded-xl border border-border">
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt={ph.caption ?? ''}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    ) : (
                      <div className="aspect-[4/3] bg-border" />
                    )}
                    <div className="flex flex-col gap-2 p-2 text-sm">
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge tone={ph.status} />
                        {p.cover_photo_id === ph.id ? <Badge tone="active">Kapak</Badge> : null}
                        {ph.source !== 'business' ? (
                          <span className="text-xs text-muted">Editoryal</span>
                        ) : null}
                      </div>
                      {ph.caption ? <p className="truncate">{ph.caption}</p> : null}
                      <div className="flex flex-wrap gap-2">
                        {ph.status === 'approved' &&
                        ph.bucket === 'place-media' &&
                        p.cover_photo_id !== ph.id ? (
                          <form action={setCover}>
                            <input type="hidden" name="photo_id" value={ph.id} />
                            <input type="hidden" name="place_id" value={p.id} />
                            <Button type="submit" variant="ghost" className="min-h-0 px-0">
                              Kapak yap
                            </Button>
                          </form>
                        ) : null}
                        {ph.source === 'business' ? (
                          <form action={deletePhoto}>
                            <input type="hidden" name="photo_id" value={ph.id} />
                            <input type="hidden" name="place_id" value={p.id} />
                            <Button
                              type="submit"
                              variant="ghost"
                              className="min-h-0 px-0 text-danger"
                            >
                              Sil
                            </Button>
                          </form>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {activeBusinessPhotos < p.max_photos ? (
            <ActionForm fn={uploadPhoto} submit="Fotoğraf yükle" pendingLabel="Yükleniyor…">
              <input type="hidden" name="place_id" value={p.id} />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Fotoğraf" hint="JPG, PNG veya WebP; en fazla 10 MB.">
                  <Input
                    name="photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    required
                  />
                </Field>
                <Field label="Açıklama">
                  <Input name="caption" maxLength={200} />
                </Field>
              </div>
            </ActionForm>
          ) : (
            <Notice tone="info">
              Fotoğraf hakkınız doldu. Yeni fotoğraf için önce birini silin.
            </Notice>
          )}
        </Card>
      </div>
    </>
  );
}
