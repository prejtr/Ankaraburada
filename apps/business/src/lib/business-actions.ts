'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { BUSINESS_COOKIE, getMyBusinesses } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

const opt = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? '').trim();
  return v === '' ? undefined : v;
};

async function setActive(id: string) {
  (await cookies()).set(BUSINESS_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function createBusiness(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const name = String(fd.get('display_name') ?? '').trim();
  if (name.length < 2 || name.length > 120)
    return { ok: false, message: 'İşletme adı 2–120 karakter olmalı.' };
  const tax = opt(fd, 'tax_number');
  if (tax && !/^\d{10,11}$/.test(tax))
    return { ok: false, message: 'Vergi / TC kimlik numarası 10 veya 11 haneli olmalı.' };
  const email = opt(fd, 'email');
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return { ok: false, message: 'E-posta geçersiz.' };
  const db = await createClient();
  const { data, error } = await db.rpc('create_business_account', {
    p_display_name: name,
    p_legal_name: opt(fd, 'legal_name'),
    p_tax_number: tax,
    p_tax_office: opt(fd, 'tax_office'),
    p_email: email,
    p_phone: opt(fd, 'phone'),
  });
  if (error) return { ok: false, message: errorMessage(error) };
  await setActive(data);
  redirect('/claims?welcome=1');
}

export async function switchBusiness(fd: FormData) {
  const id = String(fd.get('business_id') ?? '');
  // Yalnızca üyesi olunan işletmeye geçilir (çerez yine de her istekte doğrulanır).
  if ((await getMyBusinesses()).some((b) => b.id === id)) await setActive(id);
  redirect('/');
}
