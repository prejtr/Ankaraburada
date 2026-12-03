'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

function back(fd: FormData, result: { error?: unknown; done?: string }) {
  const q = s(fd, 'q');
  const params = new URLSearchParams(q ? { q } : {});
  if (result.error) params.set('error', errorMessage(result.error));
  else if (result.done) params.set('done', result.done);
  revalidatePath('/users');
  redirect(`/users?${params}`);
}

export async function banUser(fd: FormData) {
  await requireStaff('users.ban');
  const reason = s(fd, 'reason');
  if (reason.length < 3)
    back(fd, { error: { message: 'ERR_VALIDATION: Yasaklama nedeni yazın.' } });
  const days = Number(s(fd, 'days'));
  const until = days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : undefined;
  const supabase = await createClient();
  const { error } = await supabase.rpc('moderate_ban_user', {
    p_user: s(fd, 'id'),
    p_reason: reason,
    p_until: until,
  });
  back(fd, { error, done: 'Kullanıcı yasaklandı.' });
}

export async function unbanUser(fd: FormData) {
  await requireStaff('users.ban');
  const supabase = await createClient();
  const { error } = await supabase.rpc('moderate_unban_user', {
    p_user: s(fd, 'id'),
    p_reason: s(fd, 'reason') || undefined,
  });
  back(fd, { error, done: 'Yasak kaldırıldı.' });
}

export async function setRole(fd: FormData) {
  await requireStaff('roles.manage');
  const role = s(fd, 'role');
  const enabled = s(fd, 'enabled') === 'true';
  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_set_role', {
    p_user: s(fd, 'id'),
    p_role: role,
    p_enabled: enabled,
  });
  back(fd, { error, done: enabled ? 'Rol verildi.' : 'Rol kaldırıldı.' });
}
