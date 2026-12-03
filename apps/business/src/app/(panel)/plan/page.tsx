import type { Metadata } from 'next';
import { Badge, Button, Card, Notice, PageHeader } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { fmtDate, fmtDateTime, fmtMoney, STATUS_LABELS } from '@/lib/format';
import { featureList, PLAN_NAMES } from '@/lib/plans';
import { createClient } from '@/lib/supabase/server';
import { cancelPlanRequest, requestPlan, setCancelAtPeriodEnd } from './actions';

export const metadata: Metadata = { title: 'Paket' };

interface Billing {
  is_owner: boolean;
  plans: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    billing_interval: 'month' | 'year';
    features: Record<string, number | boolean>;
  }[];
  subscription: {
    plan_id: string;
    plan_name: string;
    status: string;
    current_period_end: string;
    cancel_at_period_end: boolean;
  } | null;
  pending_request: { id: string; plan_id: string; plan_name: string; created_at: string } | null;
  last_request: {
    status: string;
    plan_name: string;
    review_note: string | null;
    reviewed_at: string;
  } | null;
  payments: {
    id: string;
    amount: number;
    currency: string;
    status: string;
    paid_at: string | null;
    created_at: string;
    invoice_number: string | null;
  }[];
}

/** Sunucu bileşeni her istekte yeniden çizilir; “şimdi” istek anıdır. */
function daysLeft(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400_000);
}

export default async function PlanPage({ searchParams }: PageProps<'/plan'>) {
  const { business } = await requireBusiness('manager');
  const sp = await searchParams;
  const supabase = await createClient();
  const [dash, { data }] = await Promise.all([
    getDashboard(business.id),
    supabase.rpc('business_billing', { p_business: business.id }),
  ]);
  if (!dash || !data) return null;
  const b = data as unknown as Billing;
  const sub = b.subscription;
  const code = dash.subscription?.plan_code ?? 'free';
  const left = sub ? daysLeft(sub.current_period_end) : null;

  return (
    <>
      <PageHeader title="Paket" />
      <div className="mb-6 flex flex-col gap-3">
        {typeof sp.done === 'string' ? <Notice tone="success">{sp.done}</Notice> : null}
        {typeof sp.error === 'string' ? <Notice tone="error">{sp.error}</Notice> : null}
        {sub?.status === 'past_due' ? (
          <Notice tone="error">
            Paket döneminiz sona erdi; ödemeniz bekleniyor. Ek süre bitince paket özellikleri
            kapanır ve ücretsiz pakete dönersiniz.
          </Notice>
        ) : sub && !sub.cancel_at_period_end && left !== null && left <= 7 ? (
          <Notice tone="info">
            Paket döneminiz {left <= 0 ? 'bugün' : `${left} gün içinde`} bitiyor. Yenilemek için
            ekibimizle iletişime geçin.
          </Notice>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <p className="text-sm text-muted">Mevcut paket</p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-3xl font-bold">{sub?.plan_name ?? PLAN_NAMES[code] ?? code}</p>
            {sub ? <Badge tone={sub.status}>{STATUS_LABELS[sub.status]}</Badge> : null}
          </div>
          {sub ? (
            <p className="mt-1 text-sm text-muted">
              Dönem sonu {fmtDate(sub.current_period_end)}
              {sub.cancel_at_period_end ? ' · dönem sonunda bitecek' : ''}
            </p>
          ) : null}
          <ul className="mt-4 divide-y divide-border">
            {featureList(dash.features).map((f) => (
              <li key={f.label} className="flex justify-between py-2 text-sm">
                <span>{f.label}</span>
                <span className={f.on ? 'font-semibold' : 'text-muted'}>{f.value}</span>
              </li>
            ))}
          </ul>
          {sub && b.is_owner ? (
            <form action={setCancelAtPeriodEnd} className="mt-4 border-t border-border pt-4">
              <input type="hidden" name="value" value={sub.cancel_at_period_end ? 'off' : 'on'} />
              <Button type="submit" variant={sub.cancel_at_period_end ? 'primary' : 'secondary'}>
                {sub.cancel_at_period_end ? 'Paketi sürdür' : 'Dönem sonunda sonlandır'}
              </Button>
              <p className="mt-2 text-xs text-muted">
                Otomatik çekim yoktur; dönem sonunda yenilemezseniz 3 günlük ek sürenin ardından
                ücretsiz pakete dönersiniz.
              </p>
            </form>
          ) : null}
        </Card>

        <div className="flex flex-col gap-4">
          <Notice tone="info">
            Online ödeme henüz yok. Paket talebinizi bu sayfadan iletirsiniz; ekibimiz onayladıktan
            sonra ödemeyi havale/EFT ile alır ve faturanızı keser. Paket onaydan hemen sonra
            etkinleşir.
          </Notice>
          {b.pending_request ? (
            <Card>
              <p className="text-sm text-muted">Bekleyen talep</p>
              <p className="font-semibold">{b.pending_request.plan_name}</p>
              <p className="text-sm text-muted">{fmtDateTime(b.pending_request.created_at)}</p>
              {b.is_owner ? (
                <form action={cancelPlanRequest} className="mt-3">
                  <input type="hidden" name="id" value={b.pending_request.id} />
                  <Button type="submit">Talebi geri çek</Button>
                </form>
              ) : null}
            </Card>
          ) : b.last_request ? (
            <Card>
              <p className="text-sm text-muted">Son talep</p>
              <p className="font-semibold">
                {b.last_request.plan_name} · {STATUS_LABELS[b.last_request.status]}
              </p>
              <p className="text-sm text-muted">{fmtDateTime(b.last_request.reviewed_at)}</p>
              {b.last_request.review_note ? (
                <p className="mt-1 text-sm">{b.last_request.review_note}</p>
              ) : null}
            </Card>
          ) : null}
        </div>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">Paketler</h2>
      {b.plans.length === 0 ? (
        <Notice tone="info">
          Ücretli paketler henüz yayımlanmadı. Şu an sizden hiçbir ücret alınmaz.
        </Notice>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {b.plans.map((p) => {
            const current = sub ? sub.plan_id === p.id : p.code === 'free';
            const pending = b.pending_request?.plan_id === p.id;
            return (
              <Card key={p.id}>
                <p className="text-lg font-bold">{p.name}</p>
                <p className="text-2xl font-bold">
                  {fmtMoney(p.price, p.currency)}
                  <span className="text-sm font-normal text-muted">
                    {' '}
                    / {p.billing_interval === 'year' ? 'yıl' : 'ay'}
                  </span>
                </p>
                {p.description ? <p className="mt-1 text-sm text-muted">{p.description}</p> : null}
                <ul className="mt-3 divide-y divide-border">
                  {featureList(p.features).map((f) => (
                    <li key={f.label} className="flex justify-between py-1.5 text-sm">
                      <span>{f.label}</span>
                      <span className={f.on ? 'font-semibold' : 'text-muted'}>{f.value}</span>
                    </li>
                  ))}
                </ul>
                {current ? (
                  <p className="mt-4 text-sm font-semibold text-success">Mevcut paketiniz</p>
                ) : pending ? (
                  <p className="mt-4 text-sm font-semibold">Talebiniz inceleniyor</p>
                ) : p.code === 'free' ? (
                  <p className="mt-4 text-sm text-muted">
                    Ücretli paketinizi dönem sonunda sonlandırırsanız bu pakete dönersiniz.
                  </p>
                ) : b.is_owner ? (
                  <form action={requestPlan} className="mt-4 flex flex-col gap-2">
                    <input type="hidden" name="plan_id" value={p.id} />
                    <input
                      name="note"
                      maxLength={500}
                      placeholder="Not (isteğe bağlı, ör. fatura bilgisi)"
                      aria-label={`${p.name} talep notu`}
                      className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm"
                    />
                    <Button type="submit" variant="primary">
                      Bu paketi talep et
                    </Button>
                  </form>
                ) : (
                  <p className="mt-4 text-sm text-muted">Paket talebini işletme sahibi iletir.</p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {b.is_owner ? (
        <>
          <h2 className="mb-3 mt-8 text-lg font-bold">Ödemeler ve faturalar</h2>
          {b.payments.length === 0 ? (
            <p className="text-sm text-muted">Henüz ödeme kaydı yok.</p>
          ) : (
            <Card>
              <ul className="divide-y divide-border">
                {b.payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                  >
                    <span>
                      {fmtMoney(p.amount, p.currency)} ·{' '}
                      {p.paid_at
                        ? `ödeme ${fmtDate(p.paid_at)}`
                        : `oluşturma ${fmtDate(p.created_at)}`}
                      {p.invoice_number ? (
                        <span className="ml-2 font-mono text-muted">Fatura {p.invoice_number}</span>
                      ) : null}
                    </span>
                    <Badge tone={p.status}>{STATUS_LABELS[p.status]}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      ) : null}
    </>
  );
}
