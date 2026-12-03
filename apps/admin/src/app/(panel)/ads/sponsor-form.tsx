'use client';

import { useState } from 'react';
import { Button, Card, Field, Input, Notice, Select } from '@/components/ui';
import { PROMO_STATUSES, SPONSOR_SCOPES } from '@/lib/promo-form';
import type { Option } from '@/lib/taxonomy';
import { useFormAction } from '@/lib/use-form-action';
import { saveSponsorship } from './actions';

export interface SponsorEditorData {
  id?: string;
  place_slug?: string;
  scope?: string;
  category_id?: string | null;
  district_id?: string | null;
  starts_local?: string;
  ends_local?: string;
  priority?: number;
  status?: string;
  daily_impression_cap?: number | null;
}

export function SponsorForm({
  initial,
  places,
  categories,
  districts,
}: {
  initial: SponsorEditorData;
  places: { slug: string; name: string }[];
  categories: Option[];
  districts: Option[];
}) {
  const { state, pending, onSubmit, action } = useFormAction(saveSponsorship);
  const [scope, setScope] = useState(initial.scope ?? 'home');
  return (
    <form action={action} onSubmit={onSubmit} className="flex min-w-0 flex-col gap-6 pb-24">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      {state && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
      <Card>
        <h2 className="mb-1 text-lg font-bold">Sponsorlu mekan</h2>
        <p className="mb-4 text-sm text-muted">
          Uygulamada her zaman “Sponsorlu” etiketiyle gösterilir.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Mekan *" hint="Yalnızca yayındaki mekanlar.">
            <Select name="place_slug" defaultValue={initial.place_slug ?? ''} required>
              <option value="">Seçin</option>
              {places.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Gösterim alanı *">
            <Select name="scope" value={scope} onChange={(e) => setScope(e.target.value)}>
              {SPONSOR_SCOPES.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          {scope === 'category' ? (
            <Field label="Kategori *">
              <Select name="category_id" defaultValue={initial.category_id ?? ''} required>
                <option value="">Seçin</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          {scope === 'district' ? (
            <Field label="İlçe *">
              <Select name="district_id" defaultValue={initial.district_id ?? ''} required>
                <option value="">Seçin</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field label="Durum *">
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
          <Field label="Öncelik (0–100)" hint="Yüksek öncelik önce gösterilir; eşitse rastgele.">
            <Input
              name="priority"
              type="number"
              min={0}
              max={100}
              defaultValue={initial.priority ?? 0}
            />
          </Field>
          <Field label="Günlük gösterim sınırı" hint="Boş = sınırsız.">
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
