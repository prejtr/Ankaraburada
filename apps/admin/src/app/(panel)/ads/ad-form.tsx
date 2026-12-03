'use client';

import { useState } from 'react';
import { Button, Card, Field, Input, Notice, Select } from '@/components/ui';
import { PLACEMENTS, PROMO_STATUSES } from '@/lib/promo-form';
import type { Option } from '@/lib/taxonomy';
import { useFormAction } from '@/lib/use-form-action';
import { saveAd } from './actions';

export interface AdEditorData {
  id?: string;
  placement_key?: string;
  advertiser_name?: string;
  business_id?: string | null;
  target_category_id?: string | null;
  target_district_id?: string | null;
  target_locale?: string | null;
  image_path?: string;
  image_url?: string | null;
  link_type?: 'place' | 'event' | 'url';
  place_slug?: string | null;
  event_slug?: string | null;
  url?: string | null;
  starts_local?: string;
  ends_local?: string;
  status?: string;
  weight?: number;
  daily_impression_cap?: number | null;
  translations?: Record<string, { title?: string; cta_label?: string | null }>;
}

type Slug = { slug: string; name: string };

export function AdForm({
  initial,
  places,
  events,
  businesses,
  categories,
  districts,
}: {
  initial: AdEditorData;
  places: Slug[];
  events: Slug[];
  businesses: Option[];
  categories: Option[];
  districts: Option[];
}) {
  const { state, pending, onSubmit, action } = useFormAction(saveAd);
  const [link, setLink] = useState(initial.link_type ?? 'place');
  const t = (loc: string) => initial.translations?.[loc] ?? {};
  return (
    <form action={action} onSubmit={onSubmit} className="flex min-w-0 flex-col gap-6 pb-24">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input type="hidden" name="image_path" value={initial.image_path ?? ''} />
      {state && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
      <Card>
        <h2 className="mb-4 text-lg font-bold">Reklam</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Başlık (Türkçe) *">
            <Input name="tr_title" defaultValue={t('tr').title ?? ''} required maxLength={80} />
          </Field>
          <Field label="Başlık (İngilizce)" hint="Boşsa İngilizce kullanıcılara Türkçe gösterilir.">
            <Input name="en_title" defaultValue={t('en').title ?? ''} maxLength={80} />
          </Field>
          <Field label="Düğme metni (Türkçe)" hint="Boşsa “İncele”.">
            <Input name="tr_cta" defaultValue={t('tr').cta_label ?? ''} maxLength={30} />
          </Field>
          <Field label="Düğme metni (İngilizce)">
            <Input name="en_cta" defaultValue={t('en').cta_label ?? ''} maxLength={30} />
          </Field>
          <Field label="Reklamveren adı *" hint="Uygulamada “Reklamveren: …” olarak görünür.">
            <Input
              name="advertiser_name"
              defaultValue={initial.advertiser_name ?? ''}
              required
              minLength={2}
              maxLength={120}
            />
          </Field>
          <Field label="Bağlı işletme" hint="Seçilirse işletme panelinde sonuçları görünür.">
            <Select name="business_id" defaultValue={initial.business_id ?? ''}>
              <option value="">—</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Görsel ve bağlantı</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={initial.image_path ? 'Görseli değiştir' : 'Görsel *'}
            hint="JPEG, PNG veya WebP; en fazla 10 MB. Önerilen oran 12:5 (ör. 1200×500)."
          >
            <Input
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required={!initial.image_path}
            />
          </Field>
          {initial.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- Storage adresi, önizleme
            <img
              src={initial.image_url}
              alt="Mevcut reklam görseli"
              className="aspect-[12/5] w-full rounded-xl border border-border object-cover"
            />
          ) : (
            <div />
          )}
          <Field label="Tıklanınca *">
            <Select
              name="link_type"
              value={link}
              onChange={(e) => setLink(e.target.value as typeof link)}
            >
              <option value="place">Mekan sayfası</option>
              <option value="event">Etkinlik sayfası</option>
              <option value="url">Web adresi</option>
            </Select>
          </Field>
          {link === 'place' ? (
            <Field label="Mekan *">
              <Select name="place_slug" defaultValue={initial.place_slug ?? ''} required>
                <option value="">Seçin</option>
                {places.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : link === 'event' ? (
            <Field label="Etkinlik *">
              <Select name="event_slug" defaultValue={initial.event_slug ?? ''} required>
                <option value="">Seçin</option>
                {events.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {e.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <Field label="Web adresi *" hint="https:// ile başlamalı.">
              <Input
                name="url"
                type="url"
                defaultValue={initial.url ?? ''}
                pattern="https://.*"
                required
              />
            </Field>
          )}
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Yayın ve hedefleme</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Yerleşim *">
            <Select name="placement_key" defaultValue={initial.placement_key ?? 'home_feed'}>
              {PLACEMENTS.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Durum *"
            hint="Yalnızca “Aktif” ve tarih aralığındaki reklamlar gösterilir."
          >
            <Select name="status" defaultValue={initial.status ?? 'draft'}>
              {PROMO_STATUSES.map(([k, l]) => (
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
          <Field label="Bitiş *">
            <Input
              name="ends_at"
              type="datetime-local"
              defaultValue={initial.ends_local ?? ''}
              required
            />
          </Field>
          <Field label="Kategori hedefi" hint="Kategori listesi yerleşimlerinde geçerlidir.">
            <Select name="target_category_id" defaultValue={initial.target_category_id ?? ''}>
              <option value="">Tümü</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="İlçe hedefi">
            <Select name="target_district_id" defaultValue={initial.target_district_id ?? ''}>
              <option value="">Tümü</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Dil hedefi">
            <Select name="target_locale" defaultValue={initial.target_locale ?? ''}>
              <option value="">Tümü</option>
              <option value="tr">Türkçe</option>
              <option value="en">İngilizce</option>
            </Select>
          </Field>
          <Field
            label="Ağırlık (1–100)"
            hint="Aynı yerleşimdeki reklamlar arasında gösterilme payı."
          >
            <Input
              name="weight"
              type="number"
              min={1}
              max={100}
              defaultValue={initial.weight ?? 1}
            />
          </Field>
          <Field
            label="Günlük gösterim sınırı"
            hint="Boş = sınırsız. Sınıra ulaşınca o gün gizlenir."
          >
            <Input
              name="daily_impression_cap"
              type="number"
              min={1}
              defaultValue={initial.daily_impression_cap ?? ''}
            />
          </Field>
        </div>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? 'Kaydediliyor…' : 'Kaydet'}
        </Button>
      </div>
    </form>
  );
}
