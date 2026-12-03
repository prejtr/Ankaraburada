import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { PlanForm } from '../plan-form';

export const metadata: Metadata = { title: 'Yeni paket' };

export default async function NewPlanPage() {
  await requireStaff('billing.manage');
  return (
    <>
      <PageHeader title="Yeni paket" />
      <PlanForm />
    </>
  );
}
