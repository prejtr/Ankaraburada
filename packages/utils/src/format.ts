export type FormatLocale = 'tr' | 'en';

const intl = (locale: FormatLocale) => (locale === 'tr' ? 'tr-TR' : 'en-GB');

/** 850 → "850 m", 1234 → "1,2 km" (tr) / "1.2 km" (en), 25400 → "25 km" */
export function formatDistance(meters: number, locale: FormatLocale): string {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  const km = meters / 1000;
  const digits = km < 10 ? 1 : 0;
  return `${new Intl.NumberFormat(intl(locale), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(km)} km`;
}

/** 4.25 → "4,3" (tr) / "4.3" (en); puan yoksa boş */
export function formatRating(avg: number, count: number, locale: FormatLocale): string {
  if (!count) return '';
  return new Intl.NumberFormat(intl(locale), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(avg);
}

/** 1234 → "1.234" (tr) / "1,234" (en); 12500 → "12,5 B" / "12.5K" */
export function formatCount(n: number, locale: FormatLocale): string {
  if (n < 10000) return new Intl.NumberFormat(intl(locale)).format(n);
  const k = new Intl.NumberFormat(intl(locale), { maximumFractionDigits: 1 }).format(n / 1000);
  return locale === 'tr' ? `${k} B` : `${k}K`;
}

/** Fiyat: 0 → "Ücretsiz"/"Free", 150 → "₺150" */
export function formatPrice(amount: number | null, locale: FormatLocale, currency = 'TRY'): string {
  if (amount === null) return '';
  if (amount === 0) return locale === 'tr' ? 'Ücretsiz' : 'Free';
  return new Intl.NumberFormat(intl(locale), {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}
