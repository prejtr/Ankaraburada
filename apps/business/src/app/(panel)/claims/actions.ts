'use server';

import { redirect } from 'next/navigation';
import { requireBusiness } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { uploadFile } from '@/lib/upload';

export async function submitClaim(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { business } = await requireBusiness('owner');
  const placeId = String(fd.get('place_id') ?? '');
  const name = String(fd.get('contact_name') ?? '').trim();
  const phone = String(fd.get('contact_phone') ?? '').trim();
  if (name.length < 2) return { ok: false, message: 'Yetkili adını girin.' };
  if (!/^\+?[0-9 ()-]{7,20}$/.test(phone))
    return { ok: false, message: 'Telefon numarası geçersiz.' };
  const files = fd.getAll('evidence').filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 5) return { ok: false, message: 'En fazla 5 belge yükleyebilirsiniz.' };

  const db = await createClient();
  const paths: string[] = [];
  for (const file of files) {
    const r = await uploadFile(db, 'business-docs', business.id, file, [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]);
    if (!r.ok) {
      if (paths.length) await db.storage.from('business-docs').remove(paths);
      return { ok: false, message: r.message };
    }
    paths.push(r.path);
  }
  const { error } = await db.rpc('business_submit_claim', {
    p_business: business.id,
    p_place: placeId,
    p_contact_name: name,
    p_contact_phone: phone,
    p_role: String(fd.get('role_at_business') ?? ''),
    p_note: String(fd.get('note') ?? ''),
    p_evidence: paths,
  });
  if (error) {
    if (paths.length) await db.storage.from('business-docs').remove(paths);
    if (error.code === '23505')
      return { ok: false, message: 'Bu mekan için zaten bekleyen bir başvurunuz var.' };
    return { ok: false, message: errorMessage(error) };
  }
  redirect('/claims?sent=1');
}
