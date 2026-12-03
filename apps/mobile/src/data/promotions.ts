import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import type { Locale } from '@ab/i18n';
import { useI18n } from '@/i18n';
import { isBackendConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { adRowSchema, placeCardRowSchema, type AdRow, type PlaceCardRow } from './schemas';

export interface PromoContext {
  scope: 'category' | 'district' | 'search';
  categoryId?: string;
  districtId?: string;
}

export interface Promotions {
  sponsored: PlaceCardRow[];
  topAd: AdRow | null;
  inlineAds: AdRow[];
  inlineEvery: number | null;
}

const placementSchema = z.array(
  z.object({ key: z.string(), format: z.string(), inline_every: z.number().nullable() }),
);

export async function fetchPromotions(ctx: PromoContext, locale: Locale): Promise<Promotions> {
  const cat = ctx.categoryId ?? undefined;
  const dist = ctx.districtId ?? undefined;
  const [sp, top, inline, placements] = await Promise.all([
    supabase.rpc('get_sponsored_cards', {
      p_scope: ctx.scope,
      p_category: cat,
      p_district: dist,
      p_locale: locale,
      p_limit: 2,
    }),
    ctx.scope === 'category'
      ? supabase.rpc('get_ads_json', {
          p_placement: 'category_top',
          p_category: cat,
          p_district: dist,
          p_locale: locale,
          p_limit: 1,
        })
      : Promise.resolve({ data: [], error: null }),
    supabase.rpc('get_ads_json', {
      p_placement: 'list_inline',
      p_category: cat,
      p_district: dist,
      p_locale: locale,
      p_limit: 3,
    }),
    supabase.rpc('get_ad_placements'),
  ]);
  for (const r of [sp, top, inline, placements]) if (r.error) throw r.error;
  const inlineEvery =
    placementSchema.parse(placements.data).find((p) => p.key === 'list_inline')?.inline_every ??
    null;
  return {
    sponsored: z.array(placeCardRowSchema).parse(sp.data),
    topAd: z.array(adRowSchema).parse(top.data)[0] ?? null,
    inlineAds: z.array(adRowSchema).parse(inline.data),
    inlineEvery,
  };
}

/** Reklam/sponsorluk sorgusu. Hata olursa liste reklamsız devam eder. */
export function usePromotions(ctx: PromoContext | undefined) {
  const { locale } = useI18n();
  return useQuery({
    queryKey: ['promotions', ctx, locale],
    queryFn: () => fetchPromotions(ctx!, locale),
    enabled: !!ctx && isBackendConfigured,
    staleTime: 60_000,
    retry: false,
  });
}

export type ListRow =
  | { type: 'place'; key: string; row: PlaceCardRow; sponsored: boolean }
  | { type: 'ad'; key: string; ad: AdRow };

/**
 * Organik sonuçlara sponsorlu mekanları (en üstte, tekrar etmeden) ve liste içi reklamları
 * (her N kartta bir, veritabanındaki ayara göre) yerleştirir.
 */
export function mergePromotions(rows: PlaceCardRow[], promo: Promotions | undefined): ListRow[] {
  if (!promo || rows.length === 0)
    return rows.map((row) => ({ type: 'place', key: row.id, row, sponsored: false }));
  const sponsoredIds = new Set(promo.sponsored.map((s) => s.id));
  const out: ListRow[] = promo.sponsored.map((row) => ({
    type: 'place',
    key: `sp-${row.id}`,
    row,
    sponsored: true,
  }));
  let adIndex = 0;
  let organic = 0;
  for (const row of rows) {
    if (sponsoredIds.has(row.id)) continue;
    out.push({ type: 'place', key: row.id, row, sponsored: false });
    organic++;
    if (
      promo.inlineEvery &&
      organic % promo.inlineEvery === 0 &&
      adIndex < promo.inlineAds.length
    ) {
      const ad = promo.inlineAds[adIndex++]!;
      out.push({ type: 'ad', key: `ad-${ad.ad_id}-${organic}`, ad });
    }
  }
  return out;
}
