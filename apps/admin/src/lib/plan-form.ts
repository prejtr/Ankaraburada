import type { ParseResult } from './place-form';

export const INTERVALS = [
  ['month', 'Aylık'],
  ['year', 'Yıllık'],
] as const;

export const FEATURE_LABELS = {
  max_photos: 'Mekan başına fotoğraf',
  campaigns_per_month: 'Aylık kampanya',
  analytics: 'Ayrıntılı istatistikler',
  review_replies: 'Yorumlara yanıt',
  priority_listing: 'Öne çıkan listeleme',
} as const;

export interface PlanPayload {
  id?: string;
  code: string;
  price: number;
  billing_interval: 'month' | 'year';
  is_active: boolean;
  is_public: boolean;
  sort_order: number;
  features: {
    max_photos: number;
    campaigns_per_month: number;
    analytics: boolean;
    review_replies: boolean;
    priority_listing: boolean;
  };
  translations: {
    tr: { name: string; description: string };
    en: { name: string; description: string };
  };
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const intIn = (v: string, min: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

/** "1.499,90" ya da "1499.90" biçimindeki fiyatı sayıya çevirir. */
export function parsePrice(v: string): number | null {
  const t = v.replace(/\s|₺|TL/gi, '');
  if (!t) return null;
  const normalized = /,\d{1,2}$/.test(t)
    ? t.replace(/\./g, '').replace(',', '.')
    : t.replace(/,/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 && n <= 1_000_000 ? Math.round(n * 100) / 100 : null;
}

export function parsePlanForm(fd: FormData): ParseResult<PlanPayload> {
  const errors: string[] = [];
  const code = str(fd, 'code').toLowerCase();
  if (!/^[a-z0-9_]{2,40}$/.test(code))
    errors.push('Kod 2–40 karakter; küçük harf, rakam ve alt çizgi olmalı.');
  const price = parsePrice(str(fd, 'price'));
  if (price === null) errors.push('Geçerli bir fiyat girin.');
  const interval = str(fd, 'billing_interval');
  if (interval !== 'month' && interval !== 'year') errors.push('Dönem seçin.');
  const trName = str(fd, 'tr_name');
  if (!trName) errors.push('Türkçe ad zorunlu.');
  const photos = intIn(str(fd, 'max_photos'), 0, 200);
  if (photos === null) errors.push('Fotoğraf sayısı 0–200 olmalı.');
  const campaigns = intIn(str(fd, 'campaigns_per_month'), 0, 100);
  if (campaigns === null) errors.push('Aylık kampanya 0–100 olmalı.');
  const sort = intIn(str(fd, 'sort_order') || '0', 0, 999) ?? 0;
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      ...(str(fd, 'id') ? { id: str(fd, 'id') } : {}),
      code,
      price: price!,
      billing_interval: interval as 'month' | 'year',
      is_active: fd.get('is_active') === 'on',
      is_public: fd.get('is_public') === 'on',
      sort_order: sort,
      features: {
        max_photos: photos!,
        campaigns_per_month: campaigns!,
        analytics: fd.get('analytics') === 'on',
        review_replies: fd.get('review_replies') === 'on',
        priority_listing: fd.get('priority_listing') === 'on',
      },
      translations: {
        tr: { name: trName, description: str(fd, 'tr_description') },
        en: { name: str(fd, 'en_name'), description: str(fd, 'en_description') },
      },
    },
  };
}
