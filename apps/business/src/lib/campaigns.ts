import 'server-only';
import { createClient } from '@/lib/supabase/server';

export async function businessPlaceOptions(businessId: string) {
  const db = await createClient();
  const { data } = await db
    .from('places')
    .select('id, slug, place_translations(name, locale)')
    .eq('business_id', businessId)
    .is('deleted_at', null);
  return (data ?? [])
    .map((p) => ({
      id: p.id,
      name: p.place_translations.find((t) => t.locale === 'tr')?.name ?? p.slug,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}
