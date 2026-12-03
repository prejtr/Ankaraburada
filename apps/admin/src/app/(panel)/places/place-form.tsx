'use client';

import { useFormAction } from '@/lib/use-form-action';
import { Button, Card, Field, Input, Notice, Select, Textarea } from '@/components/ui';
import { CONTENT_STATUSES, SOURCE_TYPES, VERIFY_METHODS, WEEKDAYS } from '@/lib/place-form';
import type { Option } from '@/lib/taxonomy';
import { savePlace } from './actions';

export interface PlaceEditorData {
  id?: string;
  slug?: string;
  status?: string;
  primary_category_id?: string;
  district_id?: string;
  lat?: number;
  lng?: number;
  address?: string;
  postal_code?: string | null;
  phone?: string | null;
  website?: string | null;
  email?: string | null;
  instagram?: string | null;
  is_free?: boolean;
  is_demo?: boolean;
  source_type?: string;
  source_url?: string | null;
  translations?: Record<
    string,
    {
      name?: string;
      short_description?: string | null;
      description?: string | null;
      directions_note?: string | null;
      translation_status?: string;
    }
  >;
  extra_category_ids?: string[];
  tag_ids?: string[];
  amenity_ids?: string[];
  hours?: { weekday: number; opens: string; closes: string }[];
}

export function PlaceForm({
  initial,
  taxonomy,
}: {
  initial: PlaceEditorData;
  taxonomy: { categories: Option[]; districts: Option[]; tags: Option[]; amenities: Option[] };
}) {
  const { state, pending, onSubmit, action } = useFormAction(savePlace);
  const t = (loc: string) => initial.translations?.[loc] ?? {};
  const hoursFor = (d: number) => (initial.hours ?? []).filter((h) => h.weekday === d);
  const isNew = !initial.id;

  return (
    <form action={action} onSubmit={onSubmit} className="flex min-w-0 flex-col gap-6 pb-24">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      {state && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}

      <Card>
        <h2 className="mb-4 text-lg font-bold">Temel bilgiler</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Ad (Türkçe) *">
            <Input
              name="tr_name"
              defaultValue={t('tr').name ?? ''}
              required
              minLength={2}
              maxLength={120}
            />
          </Field>
          <Field
            label="Kısa ad (slug)"
            hint={
              isNew
                ? 'Boş bırakılırsa Türkçe addan üretilir.'
                : 'Değiştirirseniz eski paylaşım bağlantıları çalışmaz.'
            }
          >
            <Input name="slug" defaultValue={initial.slug ?? ''} pattern="[a-z0-9\-]+" />
          </Field>
          <Field label="Ana kategori *">
            <Select
              name="primary_category_id"
              defaultValue={initial.primary_category_id ?? ''}
              required
            >
              <option value="">Seçin</option>
              {taxonomy.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="İlçe *">
            <Select name="district_id" defaultValue={initial.district_id ?? ''} required>
              <option value="">Seçin</option>
              {taxonomy.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Durum" hint='Yalnızca "Yayında" olan mekanlar uygulamada görünür.'>
            <Select name="status" defaultValue={initial.status ?? 'draft'}>
              {CONTENT_STATUSES.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input
              type="checkbox"
              name="is_free"
              defaultChecked={initial.is_free ?? false}
              className="size-4 accent-[var(--primary)]"
            />
            Ücretsiz giriş
          </label>
        </div>
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-semibold">Ek kategoriler</legend>
          <CheckGrid
            name="extra_category_ids"
            options={taxonomy.categories}
            selected={initial.extra_category_ids}
          />
        </fieldset>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Konum ve iletişim</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Adres *" className="md:col-span-2">
            <Input
              name="address"
              defaultValue={initial.address ?? ''}
              required
              minLength={5}
              maxLength={300}
            />
          </Field>
          <Field
            label="Enlem *"
            hint='Haritadan kopyalanan "39.93, 32.85" biçimi de bu alana yapıştırılabilir.'
          >
            <Input name="lat" defaultValue={initial.lat ?? ''} inputMode="decimal" required />
          </Field>
          <Field label="Boylam *">
            <Input name="lng" defaultValue={initial.lng ?? ''} inputMode="decimal" />
          </Field>
          {initial.lat && initial.lng ? (
            <p className="text-sm md:col-span-2">
              <a
                className="text-primary hover:underline"
                href={`https://www.openstreetmap.org/?mlat=${initial.lat}&mlon=${initial.lng}#map=17/${initial.lat}/${initial.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                Konumu haritada kontrol et ↗
              </a>
            </p>
          ) : null}
          <Field label="Posta kodu">
            <Input
              name="postal_code"
              defaultValue={initial.postal_code ?? ''}
              inputMode="numeric"
              maxLength={5}
            />
          </Field>
          <Field label="Telefon">
            <Input name="phone" defaultValue={initial.phone ?? ''} type="tel" />
          </Field>
          <Field label="Web sitesi">
            <Input
              name="website"
              defaultValue={initial.website ?? ''}
              type="url"
              placeholder="https://"
            />
          </Field>
          <Field label="E-posta">
            <Input name="email" defaultValue={initial.email ?? ''} type="email" />
          </Field>
          <Field label="Instagram kullanıcı adı">
            <Input
              name="instagram"
              defaultValue={initial.instagram ?? ''}
              placeholder="kullaniciadi"
            />
          </Field>
        </div>
      </Card>

      {(['tr', 'en'] as const).map((loc) => (
        <Card key={loc}>
          <h2 className="mb-4 text-lg font-bold">
            {loc === 'tr' ? 'Türkçe içerik' : 'İngilizce içerik'}
          </h2>
          <div className="grid gap-4">
            {loc === 'en' ? (
              <Field
                label="Name (English)"
                hint="Boş bırakılırsa uygulama İngilizce'de Türkçe metni gösterir."
              >
                <Input name="en_name" defaultValue={t('en').name ?? ''} maxLength={120} />
              </Field>
            ) : null}
            <Field
              label={loc === 'tr' ? 'Kısa açıklama' : 'Short description'}
              hint="En fazla 200 karakter; kartlarda görünür."
            >
              <Input
                name={`${loc}_short_description`}
                defaultValue={t(loc).short_description ?? ''}
                maxLength={200}
              />
            </Field>
            <Field label={loc === 'tr' ? 'Açıklama' : 'Description'}>
              <Textarea
                name={`${loc}_description`}
                defaultValue={t(loc).description ?? ''}
                rows={6}
                maxLength={8000}
              />
            </Field>
            <Field label={loc === 'tr' ? 'Ulaşım notu' : 'Directions note'}>
              <Input
                name={`${loc}_directions_note`}
                defaultValue={t(loc).directions_note ?? ''}
                maxLength={500}
              />
            </Field>
            {loc === 'en' ? (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="en_machine"
                  defaultChecked={t('en').translation_status === 'machine'}
                  className="size-4"
                />
                Makine çevirisi (gözden geçirilmedi) — uygulamada &quot;Otomatik çeviri&quot;
                etiketiyle gösterilir
              </label>
            ) : null}
          </div>
        </Card>
      ))}

      <Card>
        <h2 className="mb-1 text-lg font-bold">Çalışma saatleri</h2>
        <p className="mb-4 text-sm text-muted">
          Europe/Istanbul saatiyle. Gece yarısını geçen saatlerde kapanışı ertesi günün saati olarak
          girin (ör. 18:00 – 02:00). Bilinmeyen günleri boş bırakın; uygulama &quot;saat bilgisi
          yok&quot; gösterir.
        </p>
        <div className="flex flex-col gap-2">
          {WEEKDAYS.map((day, i) => {
            const d = i + 1;
            const [a, b] = hoursFor(d);
            return (
              <div
                key={d}
                className="grid grid-cols-[7rem_1fr] items-center gap-2 md:grid-cols-[7rem_repeat(4,minmax(0,1fr))_auto]"
              >
                <span className="text-sm font-semibold">{day}</span>
                <div className="col-span-1 flex flex-wrap gap-2 md:contents">
                  <Input
                    name={`h${d}_o1`}
                    defaultValue={a?.opens ?? ''}
                    placeholder="09:00"
                    aria-label={`${day} açılış`}
                  />
                  <Input
                    name={`h${d}_c1`}
                    defaultValue={a?.closes ?? ''}
                    placeholder="18:00"
                    aria-label={`${day} kapanış`}
                  />
                  <Input
                    name={`h${d}_o2`}
                    defaultValue={b?.opens ?? ''}
                    placeholder="(2. aralık)"
                    aria-label={`${day} ikinci açılış`}
                  />
                  <Input
                    name={`h${d}_c2`}
                    defaultValue={b?.closes ?? ''}
                    placeholder=""
                    aria-label={`${day} ikinci kapanış`}
                  />
                  <label className="flex items-center gap-1 text-sm">
                    <input type="checkbox" name={`h${d}_closed`} className="size-4" /> Kapalı
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Etiketler ve olanaklar</h2>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Etiketler</legend>
          <CheckGrid name="tag_ids" options={taxonomy.tags} selected={initial.tag_ids} />
        </fieldset>
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-semibold">Olanaklar</legend>
          <CheckGrid
            name="amenity_ids"
            options={taxonomy.amenities}
            selected={initial.amenity_ids}
          />
        </fieldset>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Kaynak ve doğrulama</h2>
        {initial.is_demo ? (
          <div className="mb-4">
            <Notice tone="info">
              Bu bir demo kaydıdır; kaynak türü &quot;demo&quot; olarak kalır.
            </Notice>
          </div>
        ) : null}
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Bilgi kaynağı">
            <Select
              name="source_type"
              defaultValue={initial.source_type ?? 'editorial'}
              disabled={initial.is_demo}
            >
              {initial.is_demo ? <option value="demo">Demo</option> : null}
              {SOURCE_TYPES.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Kaynak bağlantısı">
            <Input
              name="source_url"
              defaultValue={initial.source_url ?? ''}
              type="url"
              placeholder="https://"
            />
          </Field>
          <Field
            label="Bu kayıtla birlikte doğrula"
            hint='Seçerseniz "son doğrulama" tarihi bugün olur ve geçmişe işlenir.'
          >
            <Select name="verify_method" defaultValue="">
              <option value="">Doğrulama ekleme</option>
              {VERIFY_METHODS.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Doğrulama notu">
            <Input
              name="verify_note"
              maxLength={500}
              placeholder="ör. Saatler telefonla teyit edildi"
            />
          </Field>
        </div>
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur md:left-64">
        <div className="flex items-center justify-end gap-3">
          {pending ? <span className="text-sm text-muted">Kaydediliyor…</span> : null}
          <Button type="submit" disabled={pending}>
            {isNew ? 'Mekanı oluştur' : 'Değişiklikleri kaydet'}
          </Button>
        </div>
      </div>
    </form>
  );
}

function CheckGrid({
  name,
  options,
  selected = [],
}: {
  name: string;
  options: Option[];
  selected?: string[];
}) {
  if (options.length === 0) return <p className="text-sm text-muted">Tanımlı seçenek yok.</p>;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {options.map((o) => (
        <label key={o.id} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name={name}
            value={o.id}
            defaultChecked={selected.includes(o.id)}
            className="size-4"
          />
          {o.name}
        </label>
      ))}
    </div>
  );
}
