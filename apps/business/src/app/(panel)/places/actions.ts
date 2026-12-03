'use server';

import type { Json } from '@ab/db-types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getUser, requireBusiness } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { parseEditForm, parseFreeForm } from '@/lib/forms';
import { createClient } from '@/lib/supabase/server';
import { uploadFile } from '@/lib/upload';

export async function saveFree(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireBusiness();
  const parsed = parseFreeForm(fd);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const db = await createClient();
  const { error } = await db.rpc('business_save_place', { p: parsed.value as unknown as Json });
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath(`/places/${parsed.value.id}`);
  return { ok: true, message: 'Kaydedildi. Değişiklikler uygulamada hemen görünür.' };
}

export async function requestEdit(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireBusiness();
  const parsed = parseEditForm(fd);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const db = await createClient();
  const { error } = await db.rpc('business_request_edit', {
    p_place: parsed.value.id,
    p_changes: parsed.value.changes as unknown as Json,
  });
  if (error) return { ok: false, message: errorMessage(error) };
  redirect(`/places/${parsed.value.id}?requested=1`);
}

export async function cancelEdit(fd: FormData) {
  await requireBusiness();
  const id = String(fd.get('request_id') ?? '');
  const placeId = String(fd.get('place_id') ?? '');
  const db = await createClient();
  const { error } = await db.rpc('business_cancel_edit_request', { p_id: id });
  redirect(
    `/places/${placeId}?${error ? 'error=' + encodeURIComponent(errorMessage(error)) : 'cancelled=1'}`,
  );
}

export async function uploadPhoto(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireBusiness();
  const user = await getUser();
  const placeId = String(fd.get('place_id') ?? '');
  const file = fd.get('photo');
  if (!(file instanceof File) || file.size === 0)
    return { ok: false, message: 'Bir fotoğraf seçin.' };
  const db = await createClient();
  const up = await uploadFile(db, 'user-uploads', user!.id, file, [
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);
  if (!up.ok) return up;
  const { error } = await db.rpc('business_add_photo', {
    p_place: placeId,
    p_path: up.path,
    p_caption: String(fd.get('caption') ?? ''),
  });
  if (error) {
    await db.storage.from('user-uploads').remove([up.path]);
    return { ok: false, message: errorMessage(error) };
  }
  revalidatePath(`/places/${placeId}`);
  return {
    ok: true,
    message: 'Fotoğraf yüklendi; ekibimiz onayladıktan sonra uygulamada görünür.',
  };
}

export async function deletePhoto(fd: FormData) {
  await requireBusiness();
  const id = String(fd.get('photo_id') ?? '');
  const placeId = String(fd.get('place_id') ?? '');
  const db = await createClient();
  const { data: photo } = await db
    .from('place_photos')
    .select('storage_bucket, storage_path')
    .eq('id', id)
    .maybeSingle();
  const { error } = await db.from('place_photos').delete().eq('id', id);
  // Dosyayı da silmeyi dene (yalnızca yükleyenin kendi klasörü silinebilir; diğerleri saklama işinde temizlenir).
  if (!error && photo?.storage_bucket === 'user-uploads')
    await db.storage.from('user-uploads').remove([photo.storage_path]);
  redirect(
    `/places/${placeId}?${error ? 'error=' + encodeURIComponent(errorMessage(error)) : 'photo_deleted=1'}`,
  );
}

export async function setCover(fd: FormData) {
  await requireBusiness();
  const id = String(fd.get('photo_id') ?? '');
  const placeId = String(fd.get('place_id') ?? '');
  const db = await createClient();
  const { error } = await db.from('places').update({ cover_photo_id: id }).eq('id', placeId);
  redirect(
    `/places/${placeId}?${error ? 'error=' + encodeURIComponent(errorMessage(error)) : 'cover=1'}`,
  );
}
