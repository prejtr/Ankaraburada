import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export interface Option {
  id: string;
  name: string;
}

type Named = { name: string; locale: string }[];
const trName = (rows: Named | null | undefined, fallback: string) =>
  rows?.find((r) => r.locale === 'tr')?.name ?? fallback;

/** Formlarda kullanılan sınıflandırmalar (Türkçe adlarıyla). */
export const getTaxonomy = cache(async () => {
  const supabase = await createClient();
  const [cats, dists, tags, amens] = await Promise.all([
    supabase
      .from('categories')
      .select(
        'id, slug, parent_id, virtual_filter, sort_order, category_translations(name, locale)',
      )
      .is('virtual_filter', null)
      .eq('is_active', true)
      .order('sort_order'),
    supabase
      .from('districts')
      .select('id, slug, sort_order, district_translations(name, locale)')
      .order('sort_order'),
    supabase
      .from('tags')
      .select('id, key, sort_order, tag_translations(name, locale)')
      .order('sort_order'),
    supabase
      .from('amenities')
      .select('id, key, sort_order, amenity_translations(name, locale)')
      .order('sort_order'),
  ]);
  const categories: Option[] = (cats.data ?? []).map((c) => ({
    id: c.id,
    name: trName(c.category_translations, c.slug),
  }));
  const districts: Option[] = (dists.data ?? []).map((d) => ({
    id: d.id,
    name: trName(d.district_translations, d.slug),
  }));
  return {
    categories,
    districts,
    tags: (tags.data ?? []).map((t) => ({ id: t.id, name: trName(t.tag_translations, t.key) })),
    amenities: (amens.data ?? []).map((a) => ({
      id: a.id,
      name: trName(a.amenity_translations, a.key),
    })),
    categoryName: new Map(categories.map((c) => [c.id, c.name])),
    districtName: new Map(districts.map((d) => [d.id, d.name])),
  };
});
