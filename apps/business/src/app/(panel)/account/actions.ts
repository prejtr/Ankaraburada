'use server';

import { getUser } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

export async function changePassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await getUser())) return { ok: false, message: 'Oturum bulunamadı.' };
  const password = String(fd.get('password') ?? '');
  if (password.length < 8 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password) || !/\d/.test(password))
    return { ok: false, message: 'Şifre en az 8 karakter olmalı, harf ve rakam içermeli.' };
  if (password !== String(fd.get('password2') ?? ''))
    return { ok: false, message: 'Şifreler eşleşmiyor.' };
  const db = await createClient();
  const { error } = await db.auth.updateUser({ password });
  if (error) return { ok: false, message: errorMessage(error) };
  return { ok: true, message: 'Şifreniz değiştirildi.' };
}
