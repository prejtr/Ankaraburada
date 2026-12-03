'use server';

import type { Json } from '@ab/db-types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { errorMessage, type ActionState } from '@/lib/errors';
import { parsePlaceForm } from '@/lib/place-form';
import { createClient } from '@/lib/supabase/server';

export async function savePlace(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff('places.manage');
  const parsed = parsePlaceForm(formData);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_save_place', {
    p: parsed.value as unknown as Json,
  });
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/places');
  revalidatePath('/');
  redirect(`/places/${data}?saved=1`);
}

/** Yumuşak silme: kayıt arşivlenir ve uygulamadan kalkar (geri alınabilir). */
export async function archivePlace(formData: FormData) {
  await requireStaff('places.manage');
  const id = String(formData.get('id') ?? '');
  const supabase = await createClient();
  const { error } = await supabase.from('places').update({ status: 'archived' }).eq('id', id);
  if (error) redirect(`/places/${id}?error=${encodeURIComponent(errorMessage(error))}`);
  revalidatePath('/places');
  redirect(`/places/${id}?saved=1`);
}
