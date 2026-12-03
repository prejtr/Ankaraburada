import type { Metadata } from 'next';
import { QueuePage, StatusTabs } from '@/components/moderation';
import { Badge, Button, Card } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtDate, fmtDateTime, fmtMoney } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { markPayment, recordInvoice } from '../actions';
import { BillingTabs, ManualPaymentNotice } from '../tabs';
import type { PaymentRow } from '../types';

export const metadata: Metadata = { title: 'Ödemeler' };
const STATUSES: [string, string][] = [
  ['pending', 'Bekleyen'],
  ['succeeded', 'Ödenen'],
  ['failed', 'Başarısız'],
  ['refunded', 'İade'],
  ['all', 'Tümü'],
];
const PURPOSES: Record<string, string> = {
  subscription: 'Abonelik',
  advertisement: 'Reklam',
  sponsorship: 'Sponsorluk',
};
const small = 'min-h-10 rounded-xl border border-border bg-surface px-3 text-sm';

export default async function PaymentsPage({ searchParams }: PageProps<'/billing/payments'>) {
  await requireStaff('billing.manage');
  const sp = await searchParams;
  const status = STATUSES.some(([k]) => k === sp.status) ? String(sp.status) : 'pending';
  const supabase = await createClient();
  const { data } = await supabase.rpc('admin_list_payments', {
    p_status: status === 'all' ? undefined : status,
  });
  const rows = (data ?? []) as unknown as PaymentRow[];

  return (
    <QueuePage
      title="Ödemeler"
      description="Havale/EFT geldiğinde ödemeyi “ödendi” olarak işaretleyin; faturayı kestikten sonra numarasını girin."
      sp={sp}
      tabs={
        <>
          <BillingTabs current="/billing/payments" />
          <ManualPaymentNotice />
          <StatusTabs base="/billing/payments" current={status} items={STATUSES} />
        </>
      }
      empty={rows.length === 0}
    >
      {rows.map((r) => (
        <Card key={r.id}>
          <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
            <div>
              <p className="font-semibold">
                {r.payer ?? '—'} · {fmtMoney(r.amount, r.currency)}
              </p>
              <p className="text-muted">
                {PURPOSES[r.purpose] ?? r.purpose} · oluşturma {fmtDateTime(r.created_at)}
                {r.paid_at ? ` · ödeme ${fmtDateTime(r.paid_at)}` : ''}
              </p>
              {r.provider_payment_id ? (
                <p className="text-muted">Referans: {r.provider_payment_id}</p>
              ) : null}
              {r.notes ? <p className="whitespace-pre-wrap text-muted">{r.notes}</p> : null}
              {r.invoice ? (
                <p>
                  Fatura: <span className="font-mono">{r.invoice.invoice_number}</span> (
                  {fmtDate(r.invoice.issued_at)})
                </p>
              ) : null}
            </div>
            <Badge tone={r.status} />
          </div>
          {r.status === 'pending' ? (
            <form
              action={markPayment}
              className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4"
            >
              <input type="hidden" name="id" value={r.id} />
              <input
                name="reference"
                maxLength={120}
                placeholder="Dekont / EFT referansı"
                aria-label="Referans"
                className={`${small} w-56`}
              />
              <input
                name="note"
                maxLength={500}
                placeholder="Not"
                aria-label="Not"
                className={`${small} flex-1`}
              />
              <Button type="submit" name="decision" value="succeeded" variant="primary">
                Ödendi
              </Button>
              <Button type="submit" name="decision" value="failed" variant="danger">
                Başarısız
              </Button>
            </form>
          ) : null}
          {r.status === 'succeeded' ? (
            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
              <form action={recordInvoice} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input
                  name="invoice_number"
                  required
                  pattern="[\w\/\-]{3,40}"
                  placeholder="Fatura numarası (ör. ABC2026000000001)"
                  aria-label="Fatura numarası"
                  defaultValue={r.invoice?.invoice_number ?? ''}
                  className={`${small} flex-1 font-mono`}
                />
                <Button type="submit">
                  {r.invoice ? 'Fatura numarasını değiştir' : 'Fatura numarası kaydet'}
                </Button>
              </form>
              <form action={markPayment} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input
                  name="note"
                  maxLength={500}
                  placeholder="İade nedeni"
                  aria-label="İade nedeni"
                  className={`${small} flex-1`}
                />
                <Button type="submit" name="decision" value="refunded" variant="danger">
                  İade edildi
                </Button>
              </form>
            </div>
          ) : null}
        </Card>
      ))}
    </QueuePage>
  );
}
