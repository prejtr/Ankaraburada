'use client';

import { Button, Card, Field, Input, Notice, Select, Textarea } from '@/components/ui';
import { FEATURE_LABELS, INTERVALS } from '@/lib/plan-form';
import { useFormAction } from '@/lib/use-form-action';
import { savePlan } from '../actions';
import type { PlanRow } from '../types';

export function PlanForm({ initial }: { initial?: PlanRow }) {
  const { state, pending, onSubmit, action } = useFormAction(savePlan);
  const isFree = initial?.code === 'free';
  const used = (initial?.live_subscriptions ?? 0) > 0;
  const f = initial?.features ?? {};
  const t = (loc: string) => initial?.translations?.[loc];
  return (
    <form action={action} onSubmit={onSubmit} className="flex min-w-0 flex-col gap-6 pb-24">
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}
      {state && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
      <Card>
        <h2 className="mb-4 text-lg font-bold">Paket</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Ad (Türkçe) *">
            <Input name="tr_name" defaultValue={t('tr')?.name ?? ''} required maxLength={60} />
          </Field>
          <Field label="Ad (İngilizce)">
            <Input name="en_name" defaultValue={t('en')?.name ?? ''} maxLength={60} />
          </Field>
          <Field label="Açıklama (Türkçe)">
            <Textarea
              name="tr_description"
              rows={2}
              defaultValue={t('tr')?.description ?? ''}
              maxLength={300}
            />
          </Field>
          <Field label="Açıklama (İngilizce)">
            <Textarea
              name="en_description"
              rows={2}
              defaultValue={t('en')?.description ?? ''}
              maxLength={300}
            />
          </Field>
          <Field
            label="Kod *"
            hint={
              used
                ? 'Kullanımdaki paketin kodu değiştirilemez.'
                : 'Küçük harf, rakam, alt çizgi. Ör. pro_aylik'
            }
          >
            <Input
              name="code"
              defaultValue={initial?.code ?? ''}
              required
              pattern="[a-z0-9_]{2,40}"
              readOnly={isFree || used}
            />
          </Field>
          <Field
            label="Fiyat (₺, KDV dahil) *"
            hint={
              isFree
                ? 'Ücretsiz paketin fiyatı değiştirilemez.'
                : 'Fiyatı siz belirleyin; ör. 1.499,90'
            }
          >
            <Input
              name="price"
              inputMode="decimal"
              defaultValue={initial ? String(initial.price).replace('.', ',') : ''}
              required
              readOnly={isFree}
            />
          </Field>
          <Field label="Dönem *">
            <Select name="billing_interval" defaultValue={initial?.billing_interval ?? 'month'}>
              {INTERVALS.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Sıra" hint="Küçük olan önce gösterilir.">
            <Input
              name="sort_order"
              type="number"
              min={0}
              max={999}
              defaultValue={initial?.sort_order ?? 0}
            />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="is_active"
              defaultChecked={initial?.is_active ?? true}
              disabled={isFree}
            />
            Aktif
          </label>
          {isFree ? <input type="hidden" name="is_active" value="on" /> : null}
          <label className="flex items-center gap-2">
            <input type="checkbox" name="is_public" defaultChecked={initial?.is_public ?? true} />
            İşletme panelinde göster (kapalıysa yalnızca elle atanır)
          </label>
        </div>
      </Card>
      <Card>
        <h2 className="mb-4 text-lg font-bold">Özellikler</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={`${FEATURE_LABELS.max_photos} *`}>
            <Input
              name="max_photos"
              type="number"
              min={0}
              max={200}
              defaultValue={Number(f.max_photos ?? 5)}
              required
            />
          </Field>
          <Field label={`${FEATURE_LABELS.campaigns_per_month} *`}>
            <Input
              name="campaigns_per_month"
              type="number"
              min={0}
              max={100}
              defaultValue={Number(f.campaigns_per_month ?? 0)}
              required
            />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-sm">
          {(['analytics', 'review_replies', 'priority_listing'] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" name={k} defaultChecked={Boolean(f[k])} />
              {FEATURE_LABELS[k]}
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          “Öne çıkan listeleme” şimdilik yalnızca kayıtlıdır; sıralamaya etkisi sonraki aşamada
          eklenecek.
        </p>
      </Card>
      <div className="sticky bottom-0 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Kaydediliyor…' : 'Kaydet'}
        </Button>
      </div>
    </form>
  );
}
