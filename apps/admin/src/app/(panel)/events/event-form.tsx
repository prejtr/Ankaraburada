'use client';

import { useFormAction } from '@/lib/use-form-action';
import { Button, Card, Field, Input, Notice, Select, Textarea } from '@/components/ui';
import { CONTENT_STATUSES, SOURCE_TYPES } from '@/lib/place-form';
import type { Option } from '@/lib/taxonomy';
import { saveEvent } from './actions';

export interface EventEditorData {
  id?: string;
  slug?: string;
  status?: string;
  place_id?: string | null;
  district_id?: string | null;
  category_id?: string | null;
  venue_name?: string | null;
  starts_local?: string;
  ends_local?: string;
  is_free?: boolean;
  price_from?: number | null;
  ticket_url?: string | null;
  organizer?: string | null;
  is_demo?: boolean;
  source_type?: string;
  source_url?: string | null;
  translations?: Record<
    string,
    { title?: string; summary?: string | null; description?: string | null }
  >;
}

export function EventForm({
  initial,
  places,
  districts,
  categories,
}: {
  initial: EventEditorData;
  places: Option[];
  districts: Option[];
  categories: Option[];
}) {
  const { state, pending, onSubmit, action } = useFormAction(saveEvent);
  const t = (loc: string) => initial.translations?.[loc] ?? {};
  return (
    <form action={action} onSubmit={onSubmit} className="flex min-w-0 flex-col gap-6 pb-24">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      {state && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
      <Card>
        <h2 className="mb-4 text-lg font-bold">Etkinlik</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Başlık (Türkçe) *">
            <Input name="tr_title" defaultValue={t('tr').title ?? ''} required maxLength={160} />
          </Field>
          <Field label="Başlık (İngilizce)">
            <Input name="en_title" defaultValue={t('en').title ?? ''} maxLength={160} />
          </Field>
          <Field label="Kısa ad (slug)" hint="Boş bırakılırsa başlıktan üretilir.">
            <Input name="slug" defaultValue={initial.slug ?? ''} pattern="[a-z0-9\-]+" />
          </Field>
          <Field label="Durum">
            <Select name="status" defaultValue={initial.status ?? 'draft'}>
              {CONTENT_STATUSES.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Başlangıç * (İstanbul saati)">
            <Input
              name="starts_at"
              type="datetime-local"
              defaultValue={initial.starts_local ?? ''}
              required
            />
          </Field>
          <Field label="Bitiş">
            <Input name="ends_at" type="datetime-local" defaultValue={initial.ends_local ?? ''} />
          </Field>
          <Field label="Mekan" hint="Seçilirse konum ve ilçe mekandan alınır.">
            <Select name="place_id" defaultValue={initial.place_id ?? ''}>
              <option value="">Mekan yok (yalnızca ilçe)</option>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="İlçe">
            <Select name="district_id" defaultValue={initial.district_id ?? ''}>
              <option value="">Seçin</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Mekan adı (mekan seçilmediyse)">
            <Input name="venue_name" defaultValue={initial.venue_name ?? ''} maxLength={160} />
          </Field>
          <Field label="Kategori">
            <Select name="category_id" defaultValue={initial.category_id ?? ''}>
              <option value="">Seçin</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Organizatör">
            <Input name="organizer" defaultValue={initial.organizer ?? ''} maxLength={160} />
          </Field>
          <Field label="Bilet bağlantısı">
            <Input
              name="ticket_url"
              type="url"
              defaultValue={initial.ticket_url ?? ''}
              placeholder="https://"
            />
          </Field>
          <Field label="Başlangıç fiyatı (₺)">
            <Input name="price_from" inputMode="decimal" defaultValue={initial.price_from ?? ''} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input
              type="checkbox"
              name="is_free"
              defaultChecked={initial.is_free ?? false}
              className="size-4"
            />
            Ücretsiz etkinlik
          </label>
        </div>
      </Card>
      {(['tr', 'en'] as const).map((loc) => (
        <Card key={loc}>
          <h2 className="mb-4 text-lg font-bold">
            {loc === 'tr' ? 'Türkçe metin' : 'İngilizce metin'}
          </h2>
          <div className="grid gap-4">
            <Field label={loc === 'tr' ? 'Özet' : 'Summary'} hint="En fazla 300 karakter.">
              <Input name={`${loc}_summary`} defaultValue={t(loc).summary ?? ''} maxLength={300} />
            </Field>
            <Field label={loc === 'tr' ? 'Açıklama' : 'Description'}>
              <Textarea
                name={`${loc}_description`}
                defaultValue={t(loc).description ?? ''}
                rows={5}
                maxLength={8000}
              />
            </Field>
          </div>
        </Card>
      ))}
      <Card>
        <h2 className="mb-4 text-lg font-bold">Kaynak</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Bilgi kaynağı">
            <Select
              name="source_type"
              defaultValue={initial.source_type ?? 'editorial'}
              disabled={initial.is_demo}
            >
              {initial.is_demo ? <option value="demo">Demo</option> : null}
              {SOURCE_TYPES.filter(([k]) => k !== 'user_suggestion').map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Kaynak bağlantısı">
            <Input
              name="source_url"
              type="url"
              defaultValue={initial.source_url ?? ''}
              placeholder="https://"
            />
          </Field>
        </div>
      </Card>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur md:left-64">
        <div className="flex items-center justify-end gap-3">
          {pending ? <span className="text-sm text-muted">Kaydediliyor…</span> : null}
          <Button type="submit" disabled={pending}>
            {initial.id ? 'Değişiklikleri kaydet' : 'Etkinliği oluştur'}
          </Button>
        </div>
      </div>
    </form>
  );
}
