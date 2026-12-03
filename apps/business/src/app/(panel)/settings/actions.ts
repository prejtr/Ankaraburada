'use server';

import { revalidatePath } from 'next/cache';
import { requireBusiness } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

const opt = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? '').trim();
  return v === '' ? null : v;
};

export async function saveBusiness(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { business } = await requireBusiness('owner');
  const name = String(fd.get('display_name') ?? '').trim();
  if (name.length < 2 || name.length > 120)
    return { ok: false, message: 'İşletme adı 2–120 karakter olmalı.' };
  const tax = opt(fd, 'tax_number');
  if (tax && !/^\d{10,11}$/.test(tax))
    return { ok: false, message: 'Vergi / TC kimlik numarası 10 veya 11 haneli olmalı.' };
  const db = await createClient();
  const { error } = await db
    .from('business_accounts')
    .update({
      display_name: name,
      legal_name: opt(fd, 'legal_name'),
      tax_number: tax,
      tax_office: opt(fd, 'tax_office'),
      email: opt(fd, 'email'),
      phone: opt(fd, 'phone'),
    })
    .eq('id', business.id);
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/', 'layout');
  return { ok: true, message: 'İşletme bilgileri kaydedildi.' };
}
