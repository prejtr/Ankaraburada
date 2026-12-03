'use server';

import type { Json } from '@ab/db-types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { errorMessage, type ActionState } from '@/lib/errors';
import { parseAdForm, parseSponsorForm } from '@/lib/promo-form';
import { createClient } from '@/lib/supabase/server';
import { uploadFile } from '@/lib/upload';

export async function saveAd(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff('ads.manage');
  const supabase = await createClient();

  // Görsel: yeni dosya seçildiyse yüklenir, yoksa mevcut yol korunur
  let imagePath = String(formData.get('image_path') ?? '');
  const file = formData.get('image');
  if (file instanceof File && file.size > 0) {
    const up = await uploadFile(supabase, 'place-media', 'ads', file, [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
    if (!up.ok) return { ok: false, message: up.message };
    imagePath = up.path;
  }

  const parsed = parseAdForm(formData, imagePath);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const { data, error } = await supabase.rpc('admin_save_ad', {
    p: parsed.value as unknown as Json,
  });
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/ads');
  redirect(`/ads/${data}?saved=1`);
}

export async function saveSponsorship(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff('ads.manage');
  const parsed = parseSponsorForm(formData);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_save_sponsorship', {
    p: parsed.value as unknown as Json,
  });
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/ads');
  redirect(`/ads/sponsorships/${data}?saved=1`);
}
