'use server';

import type { Database, Json } from '@ab/db-types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { errorMessage, type ActionState } from '@/lib/errors';
import { parsePlanForm, parsePrice } from '@/lib/plan-form';
import { createClient } from '@/lib/supabase/server';

type Db = Awaited<ReturnType<typeof createClient>>;
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const opt = (fd: FormData, k: string) => s(fd, k) || undefined;
const months = (fd: FormData) => Number(s(fd, 'months')) || undefined;
const amount = (fd: FormData) => {
  const v = s(fd, 'amount');
  return v ? (parsePrice(v) ?? NaN) : undefined;
};

/** Yetki → RPC → tazele → sonuçla geri dön */
async function run(
  back: string,
  call: (db: Db) => PromiseLike<{ error: unknown }>,
  done: string,
  query: Record<string, string> = {},
) {
  await requireStaff('billing.manage');
  const db = await createClient();
  const { error } = await call(db);
  revalidatePath(back);
  revalidatePath('/', 'layout');
  redirect(
    `${back}?${new URLSearchParams({ ...query, ...(error ? { error: errorMessage(error) } : { done }) })}`,
  );
}

export async function reviewPlanRequest(fd: FormData) {
  const approve = s(fd, 'decision') === 'approve';
  await run(
    '/billing/requests',
    (db) =>
      db.rpc('admin_review_plan_request', {
        p_request: s(fd, 'id'),
        p_decision: approve ? 'approve' : 'reject',
        p_months: months(fd),
        p_note: opt(fd, 'note'),
      }),
    approve
      ? 'Talep onaylandı; abonelik başladı ve ödeme kaydı “bekliyor” olarak açıldı.'
      : 'Talep reddedildi.',
  );
}

export async function assignSubscription(fd: FormData) {
  const a = amount(fd);
  if (Number.isNaN(a)) redirect('/billing/subscriptions?error=Geçerli bir tutar girin.');
  await run(
    '/billing/subscriptions',
    (db) =>
      db.rpc('admin_assign_subscription', {
        p_business: s(fd, 'business_id'),
        p_plan: s(fd, 'plan_id'),
        p_months: months(fd) ?? 0,
        p_amount: a,
        p_note: opt(fd, 'note'),
        p_status: (s(fd, 'trial') === 'on'
          ? 'trialing'
          : 'active') as Database['public']['Enums']['subscription_status'],
      }),
    'Abonelik başlatıldı.',
  );
}

export async function extendSubscription(fd: FormData) {
  const a = amount(fd);
  if (Number.isNaN(a)) redirect('/billing/subscriptions?error=Geçerli bir tutar girin.');
  await run(
    '/billing/subscriptions',
    (db) =>
      db.rpc('admin_extend_subscription', {
        p_subscription: s(fd, 'id'),
        p_months: months(fd) ?? 0,
        p_amount: a,
        p_note: opt(fd, 'note'),
      }),
    'Abonelik uzatıldı.',
  );
}

export async function cancelSubscription(fd: FormData) {
  const immediate = s(fd, 'decision') === 'now';
  await run(
    '/billing/subscriptions',
    (db) =>
      db.rpc('admin_cancel_subscription', {
        p_subscription: s(fd, 'id'),
        p_immediate: immediate,
        p_note: opt(fd, 'note'),
      }),
    immediate ? 'Abonelik hemen kapatıldı.' : 'Abonelik dönem sonunda kapanacak.',
  );
}

export async function markPayment(fd: FormData) {
  const status = s(fd, 'decision') as Database['public']['Enums']['payment_status'];
  await run(
    '/billing/payments',
    (db) =>
      db.rpc('admin_mark_payment', {
        p_payment: s(fd, 'id'),
        p_status: status,
        p_reference: opt(fd, 'reference'),
        p_note: opt(fd, 'note'),
      }),
    status === 'succeeded'
      ? 'Ödeme alındı olarak işaretlendi.'
      : status === 'refunded'
        ? 'Ödeme iade edildi olarak işaretlendi.'
        : 'Ödeme başarısız olarak işaretlendi.',
  );
}

export async function recordInvoice(fd: FormData) {
  await run(
    '/billing/payments',
    (db) =>
      db.rpc('admin_record_invoice', {
        p_payment: s(fd, 'id'),
        p_invoice_number: s(fd, 'invoice_number'),
      }),
    'Fatura numarası kaydedildi.',
    { status: 'succeeded' },
  );
}

export async function savePlan(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff('billing.manage');
  const parsed = parsePlanForm(fd);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const db = await createClient();
  const { data, error } = await db.rpc('admin_save_plan', { p: parsed.value as unknown as Json });
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/billing/plans');
  redirect(`/billing/plans/${data}?saved=1`);
}
