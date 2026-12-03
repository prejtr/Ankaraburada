import type { Metadata } from 'next';
import { Card, Notice, PageHeader } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { fmtDate } from '@/lib/format';
import { featureList, PLAN_NAMES } from '@/lib/plans';

export const metadata: Metadata = { title: 'Paket' };

export default async function PlanPage() {
  const { business } = await requireBusiness('manager');
  const dash = await getDashboard(business.id);
  if (!dash) return null;
  const code = dash.subscription?.plan_code ?? 'free';
  return (
    <>
      <PageHeader title="Paket" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <p className="text-sm text-muted">Mevcut paket</p>
          <p className="text-3xl font-bold">
            {dash.subscription?.plan_name ?? PLAN_NAMES[code] ?? code}
          </p>
          {dash.subscription ? (
            <p className="mt-1 text-sm text-muted">
              Dönem sonu {fmtDate(dash.subscription.current_period_end)}
              {dash.subscription.cancel_at_period_end ? ' · dönem sonunda bitecek' : ''}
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
        </Card>
        <div className="flex flex-col gap-4">
          <Notice tone="info">
            Ücretli paketler ve çevrim içi ödeme henüz açık değil. Paketler ve fiyatlar
            belirlendiğinde bu sayfadan satın alabileceksiniz. Şu an sizden hiçbir ücret alınmaz.
          </Notice>
        </div>
      </div>
    </>
  );
}
