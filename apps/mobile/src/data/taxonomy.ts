import { pickTranslation, type Locale } from '@ab/i18n';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/i18n';
import { isBackendConfigured } from '@/lib/env';
import { ConfigError } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';

export interface Category {
  id: string;
  slug: string;
  icon: string;
  color: string | null;
  name: string;
  description: string | null;
  /** "Ücretsiz", "Çocuklarla" gibi filtre tabanlı kategori */
  isVirtual: boolean;
  showOnHome: boolean;
}

export interface District {
  id: string;
  slug: string;
  name: string;
}

export interface Taxonomy {
  categories: Category[];
  districts: District[];
  categoryById: Map<string, Category>;
  categoryBySlug: Map<string, Category>;
  districtById: Map<string, District>;
}

export async function fetchTaxonomy(locale: Locale): Promise<Taxonomy> {
  if (!isBackendConfigured) throw new ConfigError();
  const [cats, dists] = await Promise.all([
    supabase
      .from('categories')
      .select(
        'id, slug, icon, color, virtual_filter, show_on_home, sort_order, category_translations(locale, name, description)',
      )
      .eq('is_active', true)
      .is('parent_id', null)
      .order('sort_order'),
    supabase
      .from('districts')
      .select('id, slug, sort_order, district_translations(locale, name)')
      .eq('is_active', true)
      .order('sort_order'),
  ]);
  if (cats.error) throw cats.error;
  if (dists.error) throw dists.error;

  const categories: Category[] = cats.data.map((c) => {
    const tr = pickTranslation(c.category_translations, locale);
    return {
      id: c.id,
      slug: c.slug,
      icon: c.icon,
      color: c.color,
      name: tr?.name ?? c.slug,
      description: tr?.description ?? null,
      isVirtual: c.virtual_filter != null,
      showOnHome: c.show_on_home,
    };
  });
  const districts: District[] = dists.data
    .map((d) => ({
      id: d.id,
      slug: d.slug,
      name: pickTranslation(d.district_translations, locale)?.name ?? d.slug,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, locale === 'tr' ? 'tr-TR' : 'en-US'));

  return {
    categories,
    districts,
    categoryById: new Map(categories.map((c) => [c.id, c])),
    categoryBySlug: new Map(categories.map((c) => [c.slug, c])),
    districtById: new Map(districts.map((d) => [d.id, d])),
  };
}

export function useTaxonomy() {
  const { locale } = useI18n();
  return useQuery({
    queryKey: ['taxonomy', locale],
    queryFn: () => fetchTaxonomy(locale),
    staleTime: 60 * 60 * 1000,
  });
}
