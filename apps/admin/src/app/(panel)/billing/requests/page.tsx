import type { Metadata } from 'next';
import { DecisionCard, QueuePage, StatusTabs } from '@/components/moderation';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime, fmtMoney, STATUS_LABELS } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { reviewPlanRequest } from '../actions';
import { BillingTabs, ManualPaymentNotice } from '../tabs';
import type { PlanRequestRow } from '../types';

export const metadata: Metadata = { title: 'Paket talepleri' };
const STATUSES: [string, string][] = [
  ['pending', 'Bekleyen'],
  ['approved', 'Onaylanan'],
  ['rejected', 'Reddedilen'],
  ['cancelled', 'Geri çekilen'],
];

export default async function PlanRequestsPage({ searchParams }: PageProps<'/billing/requests'>) {
  await requireStaff('billing.manage');
  const sp = await searchParams;
  const status = STATUSES.some(([k]) => k === sp.status) ? String(sp.status) : 'pending';
  const supabase = await createClient();
  const { data } = await supabase.rpc('admin_list_plan_requests', { p_status: status });
  const rows = (data ?? []) as unknown as PlanRequestRow[];
  return (
    <QueuePage
      title="Paket talepleri"
      description="İşletmelerin ücretli paket talepleri. Onayladığınızda abonelik hemen başlar ve ödeme “bekliyor” olarak açılır."
      sp={sp}
      tabs={
        <>
          <BillingTabs current="/billing/requests" />
          <ManualPaymentNotice />
          <StatusTabs base="/billing/requests" current={status} items={STATUSES} />
        </>
      }
      empty={rows.length === 0}
    >
      {rows.map((r) => (
        <DecisionCard
          key={r.id}
          id={r.id}
          action={reviewPlanRequest}
          extra={
            <input
              name="months"
              type="number"
              min={1}
              max={36}
              defaultValue={r.billing_interval === 'year' ? 12 : 1}
              aria-label="Süre (ay)"
              title="Süre (ay)"
              className="min-h-10 w-24 rounded-xl border border-border bg-surface px-3 text-sm"
            />
          }
          decisions={
            r.status === 'pending'
              ? [
                  { value: 'approve', label: 'Onayla', variant: 'primary' },
                  { value: 'reject', label: 'Reddet', variant: 'danger' },
                ]
              : undefined
          }
        >
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <div>
              <p className="font-semibold">{r.business_name}</p>
              <p className="text-muted">
                Talep eden: {r.requested_by_email ?? '—'}
                {r.business_phone ? ` · ${r.business_phone}` : ''}
              </p>
              <p className="text-muted">Şu anki paket: {r.current_plan ?? 'Ücretsiz'}</p>
              <p className="text-muted">{fmtDateTime(r.created_at)}</p>
            </div>
            <div>
              <p className="font-semibold">{r.plan_name}</p>
              <p className="text-muted">
                {fmtMoney(r.price, r.currency)} / {r.billing_interval === 'year' ? 'yıl' : 'ay'}
              </p>
              <p className="text-muted">Durum: {STATUS_LABELS[r.status] ?? r.status}</p>
              {r.review_note ? <p className="text-muted">Karar notu: {r.review_note}</p> : null}
            </div>
          </div>
          {r.note ? <p className="whitespace-pre-wrap text-sm">“{r.note}”</p> : null}
          {r.status === 'pending' ? (
            <p className="text-xs text-muted">
              Tutar = fiyat × süre (
              {r.billing_interval === 'year' ? 'yıllık paketlerde başlayan her yıl' : 'ay'}). Not
              alanı işletmeye bildirim olarak gider.
            </p>
          ) : null}
        </DecisionCard>
      ))}
    </QueuePage>
  );
}
