import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Option } from '@/lib/taxonomy';

/** Etkinlik formundaki mekan seçimi için (yayında ve taslak, arşiv hariç). */
export async function getPlaceOptions(): Promise<Option[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc('admin_list_places', { p_limit: 200 });
  return (data ?? [])
    .filter((p) => p.status !== 'archived')
    .map((p) => ({ id: p.id, name: p.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}
