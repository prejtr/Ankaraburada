'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { fromIstanbulLocal } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const go = (path: string, error: unknown, done: string) => {
  revalidatePath('/home-sections', 'layout');
  redirect(`${path}?${new URLSearchParams(error ? { error: errorMessage(error) } : { done })}`);
};

/** Tüm bölümleri tek formda kaydeder (sıra, açık/kapalı, öğe sayısı, liste bağlantısı). */
export async function saveSections(fd: FormData) {
  await requireStaff('curation.manage');
  const supabase = await createClient();
  const keys = fd.getAll('key').map(String);
  for (const key of keys) {
    const limit = Math.min(30, Math.max(1, Number(s(fd, `${key}.limit`)) || 10));
    const { error } = await supabase
      .from('home_sections')
      .update({
        sort_order: Number(s(fd, `${key}.order`)) || 0,
        is_enabled: fd.get(`${key}.enabled`) === 'on',
        item_limit: limit,
        ...(fd.has(`${key}.list`) ? { curated_list_id: s(fd, `${key}.list`) || null } : {}),
      })
      .eq('key', key);
    if (error) go('/home-sections', error, '');
  }
  go('/home-sections', null, 'Ana sayfa düzeni kaydedildi.');
}

export async function createList(fd: FormData) {
  await requireStaff('curation.manage');
  const title = s(fd, 'title');
  if (title.length < 2)
    go('/home-sections', { message: 'ERR_VALIDATION: Liste başlığı girin.' }, '');
  const supabase = await createClient();
  const { data: slugData } = await supabase.rpc('ab_slugify', { input: title });
  const { data, error } = await supabase
    .from('curated_lists')
    .insert({ slug: `${slugData ?? 'liste'}-${Date.now().toString(36)}`, status: 'draft' })
    .select('id')
    .single();
  if (error || !data) go('/home-sections', error, '');
  const { error: e2 } = await supabase
    .from('curated_list_translations')
    .insert({ list_id: data!.id, locale: 'tr', title });
  if (e2) go('/home-sections', e2, '');
  revalidatePath('/home-sections', 'layout');
  redirect(`/home-sections/lists/${data!.id}`);
}

export async function saveList(fd: FormData) {
  await requireStaff('curation.manage');
  const id = s(fd, 'id');
  const path = `/home-sections/lists/${id}`;
  const supabase = await createClient();
  const { error } = await supabase
    .from('curated_lists')
    .update({
      status: (s(fd, 'status') || 'draft') as 'draft',
      visible_from: s(fd, 'visible_from') ? fromIstanbulLocal(s(fd, 'visible_from')) : null,
      visible_until: s(fd, 'visible_until') ? fromIstanbulLocal(s(fd, 'visible_until')) : null,
    })
    .eq('id', id);
  if (error) go(path, error, '');
  for (const loc of ['tr', 'en'] as const) {
    const title = s(fd, `${loc}_title`);
    const description = s(fd, `${loc}_description`) || null;
    if (title.length >= 2) {
      const { error: e } = await supabase
        .from('curated_list_translations')
        .upsert({ list_id: id, locale: loc, title, description });
      if (e) go(path, e, '');
    } else if (loc === 'en') {
      await supabase
        .from('curated_list_translations')
        .delete()
        .eq('list_id', id)
        .eq('locale', 'en');
    } else {
      go(path, { message: 'ERR_VALIDATION: Türkçe başlık zorunlu.' }, '');
    }
  }
  // Öğe sıraları
  for (const itemId of fd.getAll('item').map(String)) {
    await supabase
      .from('curated_list_items')
      .update({ sort_order: Number(s(fd, `order.${itemId}`)) || 0 })
      .eq('id', itemId);
  }
  go(path, null, 'Liste kaydedildi.');
}

export async function addListItem(fd: FormData) {
  await requireStaff('curation.manage');
  const id = s(fd, 'id');
  const supabase = await createClient();
  const placeId = s(fd, 'place_id') || null;
  const eventId = s(fd, 'event_id') || null;
  const { count } = await supabase
    .from('curated_list_items')
    .select('id', { count: 'exact', head: true })
    .eq('list_id', id);
  const { error } = await supabase
    .from('curated_list_items')
    .insert({
      list_id: id,
      place_id: placeId,
      event_id: placeId ? null : eventId,
      sort_order: (count ?? 0) + 1,
    });
  go(`/home-sections/lists/${id}`, error, 'Öğe eklendi.');
}

export async function removeListItem(fd: FormData) {
  await requireStaff('curation.manage');
  const supabase = await createClient();
  const { error } = await supabase.from('curated_list_items').delete().eq('id', s(fd, 'item_id'));
  go(`/home-sections/lists/${s(fd, 'id')}`, error, 'Öğe çıkarıldı.');
}
