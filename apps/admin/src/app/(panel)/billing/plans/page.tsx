import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, LinkButton, PageHeader, Table } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtMoney } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { BillingTabs } from '../tabs';
import type { PlanRow } from '../types';

export const metadata: Metadata = { title: 'Paketler' };

export default async function PlansPage() {
  await requireStaff('billing.manage');
  const supabase = await createClient();
  const { data } = await supabase.rpc('admin_list_plans');
  const rows = (data ?? []) as unknown as PlanRow[];
  return (
    <>
      <PageHeader
        title="Paketler"
        description="Fiyatlar ve paket içerikleri sizin kararınızdır; demo paketler yalnızca örnektir."
        actions={<LinkButton href="/billing/plans/new">Yeni paket</LinkButton>}
      />
      <BillingTabs current="/billing/plans" />
      <Table>
        <thead>
          <tr>
            <th>Paket</th>
            <th>Fiyat</th>
            <th>Fotoğraf / kampanya</th>
            <th>Süren abonelik</th>
            <th>Durum</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>
                <Link
                  href={`/billing/plans/${p.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {p.translations.tr?.name ?? p.code}
                </Link>
                <span className="ml-2 font-mono text-xs text-muted">{p.code}</span>
              </td>
              <td>
                {fmtMoney(p.price, p.currency)} / {p.billing_interval === 'year' ? 'yıl' : 'ay'}
              </td>
              <td>
                {String(p.features.max_photos ?? 0)} / {String(p.features.campaigns_per_month ?? 0)}
              </td>
              <td>{p.live_subscriptions}</td>
              <td className="flex flex-wrap gap-1">
                <Badge tone={p.is_active ? 'active' : 'draft'}>
                  {p.is_active ? 'Aktif' : 'Pasif'}
                </Badge>
                {p.is_public ? null : <Badge tone="draft">Gizli</Badge>}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
