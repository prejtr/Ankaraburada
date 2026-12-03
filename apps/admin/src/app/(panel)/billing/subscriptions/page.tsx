import type { Metadata } from 'next';
import { QueuePage, StatusTabs } from '@/components/moderation';
import { Badge, Button, Card, Input, Select } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtDate, fmtMoney } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { assignSubscription, cancelSubscription, extendSubscription } from '../actions';
import { BillingTabs, ManualPaymentNotice } from '../tabs';
import type { PlanRow, SubscriptionRow } from '../types';

export const metadata: Metadata = { title: 'Abonelikler' };
const STATUSES: [string, string][] = [
  ['live', 'Süren'],
  ['ended', 'Sona eren'],
];
/** Sunucu bileşeni her istekte yeniden çizilir; “şimdi” istek anıdır. */
function endsWithin(iso: string, days: number) {
  return new Date(iso).getTime() - Date.now() < days * 86400_000;
}
const small = 'min-h-10 rounded-xl border border-border bg-surface px-3 text-sm';

export default async function SubscriptionsPage({
  searchParams,
}: PageProps<'/billing/subscriptions'>) {
  await requireStaff('billing.manage');
  const sp = await searchParams;
  const status = sp.status === 'ended' ? 'ended' : 'live';
  const supabase = await createClient();
  const [{ data }, { data: plans }, { data: businesses }] = await Promise.all([
    supabase.rpc('admin_list_subscriptions', { p_status: status }),
    supabase.rpc('admin_list_plans'),
    supabase.from('business_accounts').select('id, display_name').order('display_name').limit(500),
  ]);
  const rows = (data ?? []) as unknown as SubscriptionRow[];
  const paid = ((plans ?? []) as unknown as PlanRow[]).filter(
    (p) => p.code !== 'free' && p.is_active,
  );

  return (
    <QueuePage
      title="Abonelikler"
      description="Paket atama, uzatma ve kapatma. Her işlem kayda geçer ve işletme sahibine bildirim gider."
      sp={sp}
      tabs={
        <>
          <BillingTabs current="/billing/subscriptions" />
          <ManualPaymentNotice />
          <Card className="mb-4">
            <h2 className="mb-3 font-bold">Elle abonelik başlat</h2>
            <form action={assignSubscription} className="grid gap-2 md:grid-cols-3">
              <Select name="business_id" required aria-label="İşletme" defaultValue="">
                <option value="" disabled>
                  İşletme seçin
                </option>
                {(businesses ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.display_name}
                  </option>
                ))}
              </Select>
              <Select name="plan_id" required aria-label="Paket" defaultValue="">
                <option value="" disabled>
                  Paket seçin
                </option>
                {paid.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.translations.tr?.name ?? p.code} · {fmtMoney(p.price, p.currency)}/
                    {p.billing_interval === 'year' ? 'yıl' : 'ay'}
                    {p.is_public ? '' : ' (gizli)'}
                  </option>
                ))}
              </Select>
              <Input
                name="months"
                type="number"
                min={1}
                max={36}
                defaultValue={1}
                required
                aria-label="Süre (ay)"
              />
              <Input
                name="amount"
                inputMode="decimal"
                placeholder="Tahsil edilecek tutar (₺, boş = ücretsiz)"
                aria-label="Tutar"
              />
              <Input
                name="note"
                maxLength={500}
                placeholder="Not (isteğe bağlı)"
                aria-label="Not"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="trial" /> Deneme
                </label>
                <Button type="submit" variant="primary">
                  Başlat
                </Button>
              </div>
            </form>
            <p className="mt-2 text-xs text-muted">
              İşletmenin süren aboneliği varsa kapatılır ve yenisi bugünden başlar. Tutar girilirse
              “bekliyor” durumunda ödeme kaydı açılır.
            </p>
          </Card>
          <StatusTabs base="/billing/subscriptions" current={status} items={STATUSES} />
        </>
      }
      empty={rows.length === 0}
    >
      {rows.map((r) => {
        const endsSoon = endsWithin(r.current_period_end, 7);
        return (
          <Card key={r.id}>
            <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
              <div>
                <p className="font-semibold">{r.business_name}</p>
                <p className="text-muted">
                  {r.plan_name} · {fmtDate(r.current_period_start)} –{' '}
                  {fmtDate(r.current_period_end)}
                  {r.provider === 'manual' ? ' · elle' : ` · ${r.provider}`}
                </p>
                {Number(r.pending_amount) > 0 ? (
                  <p className="text-warning">Bekleyen ödeme: {fmtMoney(r.pending_amount)}</p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone={r.status} />
                {r.cancel_at_period_end ? (
                  <Badge tone="cancelled">Dönem sonunda kapanacak</Badge>
                ) : null}
                {status === 'live' && endsSoon && !r.cancel_at_period_end ? (
                  <Badge tone="pending">Süresi yaklaşıyor</Badge>
                ) : null}
              </div>
            </div>
            {status === 'live' ? (
              <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                <form action={extendSubscription} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input
                    name="months"
                    type="number"
                    min={1}
                    max={36}
                    defaultValue={1}
                    aria-label="Uzatma (ay)"
                    className={`${small} w-24`}
                  />
                  <input
                    name="amount"
                    inputMode="decimal"
                    placeholder="Tutar (₺)"
                    aria-label="Uzatma tutarı"
                    className={`${small} w-36`}
                  />
                  <input
                    name="note"
                    maxLength={500}
                    placeholder="Not"
                    aria-label="Not"
                    className={`${small} flex-1`}
                  />
                  <Button type="submit">Uzat</Button>
                </form>
                <form action={cancelSubscription} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input
                    name="note"
                    maxLength={500}
                    placeholder="Kapatma nedeni"
                    aria-label="Kapatma nedeni"
                    className={`${small} flex-1`}
                  />
                  <Button type="submit" name="decision" value="end">
                    Dönem sonunda kapat
                  </Button>
                  <Button type="submit" name="decision" value="now" variant="danger">
                    Hemen kapat
                  </Button>
                </form>
              </div>
            ) : null}
          </Card>
        );
      })}
    </QueuePage>
  );
}
