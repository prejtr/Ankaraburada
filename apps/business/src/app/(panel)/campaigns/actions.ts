'use server';

import type { Json } from '@ab/db-types';
import { redirect } from 'next/navigation';
import { requireBusiness } from '@/lib/business';
import { errorMessage, type ActionState } from '@/lib/errors';
import { parseCampaignForm } from '@/lib/forms';
import { createClient } from '@/lib/supabase/server';

export async function saveCampaign(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { business } = await requireBusiness();
  const parsed = parseCampaignForm(fd, business.id);
  if (!parsed.ok) return { ok: false, message: parsed.errors.join(' ') };
  const db = await createClient();
  const { error } = await db.rpc('business_save_campaign', { p: parsed.value as unknown as Json });
  if (error) return { ok: false, message: errorMessage(error) };
  redirect('/campaigns?saved=1');
}

const NEXT_STATUS: Record<string, 'paused' | 'active' | 'ended'> = {
  pause: 'paused',
  resume: 'active',
  end: 'ended',
};

export async function changeCampaignStatus(fd: FormData) {
  const { business } = await requireBusiness();
  const status = NEXT_STATUS[String(fd.get('op') ?? '')];
  if (!status) redirect('/campaigns');
  if (status === 'ended') await requireBusiness('manager');
  const db = await createClient();
  const { error } = await db
    .from('campaigns')
    .update({ status })
    .eq('id', String(fd.get('id') ?? ''))
    .eq('business_id', business.id);
  redirect(
    `/campaigns?${error ? 'error=' + encodeURIComponent(errorMessage(error)) : 'updated=1'}`,
  );
}
