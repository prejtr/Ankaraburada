'use server';

import type { Json } from '@ab/db-types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { errorMessage, type ActionState } from '@/lib/errors';
import { parseEventForm } from '@/lib/place-form';
import { createClient } from '@/lib/supabase/server';

export async function saveEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff('events.manage');
  const parsed = parseEventForm(formData);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_save_event', {
    p: parsed.value as unknown as Json,
  });
  if (error) return { ok: false, message: errorMessage(error) };
  revalidatePath('/events');
  redirect(`/events/${data}?saved=1`);
}
