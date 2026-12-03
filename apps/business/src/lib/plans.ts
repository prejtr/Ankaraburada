import type { PlanFeatures } from './dashboard';

export const PLAN_NAMES: Record<string, string> = { free: 'Ücretsiz' };

/** Paket özelliklerinin okunur listesi (paket sayfası ve özet). */
export function featureList(f: PlanFeatures): { label: string; value: string; on: boolean }[] {
  return [
    {
      label: 'Mekan başına fotoğraf',
      value: String(f.max_photos ?? 0),
      on: (f.max_photos ?? 0) > 0,
    },
    {
      label: 'Aylık kampanya',
      value: (f.campaigns_per_month ?? 0) > 0 ? String(f.campaigns_per_month) : 'Yok',
      on: (f.campaigns_per_month ?? 0) > 0,
    },
    { label: 'Yorumlara yanıt', value: f.review_replies ? 'Var' : 'Yok', on: !!f.review_replies },
    { label: 'Ayrıntılı istatistikler', value: f.analytics ? 'Var' : 'Yok', on: !!f.analytics },
    {
      label: 'Öne çıkan listeleme',
      value: f.priority_listing ? 'Var' : 'Yok',
      on: !!f.priority_listing,
    },
  ];
}
