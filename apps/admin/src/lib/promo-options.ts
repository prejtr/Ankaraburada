import 'server-only';
import { createClient } from '@/lib/supabase/server';

export interface SlugOption {
  slug: string;
  name: string;
}

/** Reklam/sponsorluk formları için hedef seçenekleri */
export async function getPromoOptions() {
  const supabase = await createClient();
  const [places, events, businesses] = await Promise.all([
    supabase.rpc('admin_list_places', { p_status: 'published', p_limit: 200 }),
    supabase.rpc('admin_list_events', { p_status: 'published', p_limit: 200 }),
    supabase.from('business_accounts').select('id, display_name').order('display_name').limit(500),
  ]);
  const byName = (a: SlugOption, b: SlugOption) => a.name.localeCompare(b.name, 'tr');
  return {
    places: (places.data ?? []).map((p) => ({ slug: p.slug, name: p.name })).sort(byName),
    events: (events.data ?? []).map((e) => ({ slug: e.slug, name: e.title })).sort(byName),
    businesses: (businesses.data ?? []).map((b) => ({ id: b.id, name: b.display_name })),
  };
}
