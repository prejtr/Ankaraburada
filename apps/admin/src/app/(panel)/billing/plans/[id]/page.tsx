import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Notice, PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { PlanForm } from '../plan-form';
import type { PlanRow } from '../../types';

export const metadata: Metadata = { title: 'Paketi düzenle' };

export default async function EditPlanPage({
  params,
  searchParams,
}: PageProps<'/billing/plans/[id]'>) {
  await requireStaff('billing.manage');
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc('admin_list_plans');
  const plan = ((data ?? []) as unknown as PlanRow[]).find((p) => p.id === id);
  if (!plan) notFound();
  return (
    <>
      <PageHeader title={plan.translations.tr?.name ?? plan.code} />
      {sp.saved ? (
        <div className="mb-6">
          <Notice tone="success">Kaydedildi.</Notice>
        </div>
      ) : null}
      <PlanForm initial={plan} />
    </>
  );
}
