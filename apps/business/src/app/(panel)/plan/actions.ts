'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireBusiness } from '@/lib/business';
import { errorMessage } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

function back(error: unknown, done: string): never {
  revalidatePath('/plan');
  redirect(`/plan?${new URLSearchParams(error ? { error: errorMessage(error) } : { done })}`);
}

export async function requestPlan(fd: FormData) {
  const { business } = await requireBusiness('owner');
  const db = await createClient();
  const note = String(fd.get('note') ?? '').trim();
  const { error } = await db.rpc('business_request_plan', {
    p_business: business.id,
    p_plan: String(fd.get('plan_id') ?? ''),
    p_note: note || undefined,
  });
  back(error, 'Talebiniz alındı. Ekibimiz ödeme bilgileriyle size dönecek.');
}

export async function cancelPlanRequest(fd: FormData) {
  await requireBusiness('owner');
  const db = await createClient();
  const { error } = await db.rpc('business_cancel_plan_request', {
    p_request: String(fd.get('id') ?? ''),
  });
  back(error, 'Talep geri çekildi.');
}

export async function setCancelAtPeriodEnd(fd: FormData) {
  const { business } = await requireBusiness('owner');
  const on = fd.get('value') === 'on';
  const db = await createClient();
  const { error } = await db.rpc('business_set_cancel_at_period_end', {
    p_business: business.id,
    p_cancel: on,
  });
  back(error, on ? 'Paketiniz dönem sonunda sona erecek.' : 'Paketiniz devam edecek.');
}
