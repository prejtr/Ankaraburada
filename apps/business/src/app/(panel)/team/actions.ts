'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireBusiness, type MemberRole } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

const ROLES: MemberRole[] = ['owner', 'manager', 'editor'];
const asRole = (v: FormDataEntryValue | null) =>
  ROLES.includes(v as MemberRole) ? (v as MemberRole) : null;

export async function addMember(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { business } = await requireBusiness('owner');
  const role = asRole(fd.get('role'));
  if (!role || role === 'owner') return { ok: false, message: 'Rol seçin.' };
  const db = await createClient();
  const { error } = await db.rpc('business_add_member', {
    p_business: business.id,
    p_email: String(fd.get('email') ?? ''),
    p_role: role,
  });
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/team');
  return { ok: true, message: 'Ekip üyesi eklendi; kendisine bildirim gönderildi.' };
}

export async function setMemberRole(fd: FormData) {
  const { business } = await requireBusiness('owner');
  const role = asRole(fd.get('role'));
  const db = await createClient();
  const { error } = role
    ? await db.rpc('business_set_member_role', {
        p_business: business.id,
        p_user: String(fd.get('user_id')),
        p_role: role,
      })
    : { error: { message: 'ERR_VALIDATION: Rol geçersiz' } };
  redirect(`/team?${error ? 'error=' + encodeURIComponent(errorMessage(error)) : 'updated=1'}`);
}

export async function removeMember(fd: FormData) {
  const { business, user } = await requireBusiness();
  const target = String(fd.get('user_id') ?? '');
  const db = await createClient();
  const { error } = await db.rpc('business_remove_member', {
    p_business: business.id,
    p_user: target,
  });
  if (error) redirect(`/team?error=${encodeURIComponent(errorMessage(error))}`);
  redirect(target === user.id ? '/' : '/team?removed=1');
}
