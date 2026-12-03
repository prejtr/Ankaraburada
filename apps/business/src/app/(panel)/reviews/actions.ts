'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireBusiness } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

export async function replyReview(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireBusiness();
  const body = String(fd.get('body') ?? '').trim();
  if (body.length < 2 || body.length > 1000)
    return { ok: false, message: 'Yanıt 2–1000 karakter olmalı.' };
  const db = await createClient();
  const { error } = await db.rpc('business_reply_review', {
    p_review: String(fd.get('review_id') ?? ''),
    p_body: body,
  });
  if (error) return { ok: false, message: errorMessage(error) };
  // "Yanıt bekleyen" listesinde kart kaybolacağı için bildirim sayfa üstünde gösterilir.
  redirect('/reviews?replied=1');
}

export async function deleteReply(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireBusiness();
  const db = await createClient();
  const { error } = await db
    .from('review_replies')
    .delete()
    .eq('review_id', String(fd.get('review_id') ?? ''));
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/reviews');
  return { ok: true, message: 'Yanıt silindi.' };
}
