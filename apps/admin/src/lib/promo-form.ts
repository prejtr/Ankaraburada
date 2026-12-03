import { fromIstanbulLocal } from './format';
import type { ParseResult } from './place-form';

export const PLACEMENTS = [
  ['home_hero', 'Ana sayfa üst büyük alan'],
  ['home_feed', 'Ana sayfa bölümler arası'],
  ['category_top', 'Kategori listesi üstü'],
  ['list_inline', 'Liste içi'],
  ['event_list', 'Etkinlik listesi içi'],
] as const;

export const PROMO_STATUSES = [
  ['draft', 'Taslak'],
  ['active', 'Aktif'],
  ['paused', 'Duraklatıldı'],
  ['ended', 'Bitti'],
] as const;

export const SPONSOR_SCOPES = [
  ['home', 'Ana sayfa'],
  ['category', 'Kategori'],
  ['district', 'İlçe'],
  ['search', 'Arama sonuçları'],
] as const;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const oneOf = <T extends readonly (readonly [string, string])[]>(list: T, v: string) =>
  list.some(([k]) => k === v);

function parseDates(fd: FormData, errors: string[]) {
  const starts = str(fd, 'starts_at');
  const ends = str(fd, 'ends_at');
  if (!starts || !ends) errors.push('Başlangıç ve bitiş zorunlu.');
  else if (ends <= starts) errors.push('Bitiş başlangıçtan sonra olmalı.');
  return { starts_at: fromIstanbulLocal(starts), ends_at: fromIstanbulLocal(ends) };
}

function optInt(
  fd: FormData,
  k: string,
  label: string,
  min: number,
  max: number,
  errors: string[],
) {
  const v = str(fd, k);
  if (!v) return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    errors.push(`${label} ${min}–${max} arasında tam sayı olmalı.`);
    return null;
  }
  return n;
}

export interface AdPayload {
  id?: string;
  placement_key: string;
  advertiser_name: string;
  business_id: string | null;
  target_category_id: string | null;
  target_district_id: string | null;
  target_locale: string | null;
  image_path: string;
  link_type: 'place' | 'event' | 'url';
  place_slug: string | null;
  event_slug: string | null;
  url: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
  weight: number;
  daily_impression_cap: number | null;
  translations: {
    tr: { title: string; cta_label: string };
    en: { title: string; cta_label: string };
  };
}

/** Görsel yolu (yeni yüklenen ya da mevcut) ayrıca verilir. */
export function parseAdForm(fd: FormData, imagePath: string): ParseResult<AdPayload> {
  const errors: string[] = [];
  const placement = str(fd, 'placement_key');
  if (!oneOf(PLACEMENTS, placement)) errors.push('Yerleşim seçin.');
  const advertiser = str(fd, 'advertiser_name');
  if (advertiser.length < 2 || advertiser.length > 120)
    errors.push('Reklamveren adı 2–120 karakter olmalı.');
  const trTitle = str(fd, 'tr_title');
  if (!trTitle) errors.push('Türkçe başlık zorunlu.');
  if (trTitle.length > 80 || str(fd, 'en_title').length > 80)
    errors.push('Başlık en fazla 80 karakter.');
  if (!imagePath) errors.push('Görsel zorunlu.');
  const link = str(fd, 'link_type') as AdPayload['link_type'];
  if (!['place', 'event', 'url'].includes(link)) errors.push('Bağlantı türü seçin.');
  const place = str(fd, 'place_slug');
  const event = str(fd, 'event_slug');
  const url = str(fd, 'url');
  if (link === 'place' && !place) errors.push('Hedef mekanı seçin.');
  if (link === 'event' && !event) errors.push('Hedef etkinliği seçin.');
  if (link === 'url' && !/^https:\/\/[^\s]+\.[^\s]+/i.test(url))
    errors.push('Bağlantı https:// ile başlamalı.');
  const status = str(fd, 'status');
  if (!oneOf(PROMO_STATUSES, status)) errors.push('Durum seçin.');
  const dates = parseDates(fd, errors);
  const weight = optInt(fd, 'weight', 'Ağırlık', 1, 100, errors) ?? 1;
  const cap = optInt(fd, 'daily_impression_cap', 'Günlük gösterim sınırı', 1, 10_000_000, errors);
  const locale = str(fd, 'target_locale');
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      ...(str(fd, 'id') ? { id: str(fd, 'id') } : {}),
      placement_key: placement,
      advertiser_name: advertiser,
      business_id: str(fd, 'business_id') || null,
      target_category_id: str(fd, 'target_category_id') || null,
      target_district_id: str(fd, 'target_district_id') || null,
      target_locale: locale === 'tr' || locale === 'en' ? locale : null,
      image_path: imagePath,
      link_type: link,
      place_slug: link === 'place' ? place : null,
      event_slug: link === 'event' ? event : null,
      url: link === 'url' ? url : null,
      ...dates,
      status,
      weight,
      daily_impression_cap: cap,
      translations: {
        tr: { title: trTitle, cta_label: str(fd, 'tr_cta') },
        en: { title: str(fd, 'en_title'), cta_label: str(fd, 'en_cta') },
      },
    },
  };
}

export interface SponsorPayload {
  id?: string;
  place_slug: string;
  scope: string;
  category_id: string | null;
  district_id: string | null;
  starts_at: string;
  ends_at: string;
  priority: number;
  status: string;
  daily_impression_cap: number | null;
}

export function parseSponsorForm(fd: FormData): ParseResult<SponsorPayload> {
  const errors: string[] = [];
  const place = str(fd, 'place_slug');
  if (!place) errors.push('Mekan seçin.');
  const scope = str(fd, 'scope');
  if (!oneOf(SPONSOR_SCOPES, scope)) errors.push('Gösterim alanı seçin.');
  const category = str(fd, 'category_id');
  const district = str(fd, 'district_id');
  if (scope === 'category' && !category) errors.push('Kategori seçin.');
  if (scope === 'district' && !district) errors.push('İlçe seçin.');
  const status = str(fd, 'status');
  if (!oneOf(PROMO_STATUSES, status)) errors.push('Durum seçin.');
  const dates = parseDates(fd, errors);
  const priority = optInt(fd, 'priority', 'Öncelik', 0, 100, errors) ?? 0;
  const cap = optInt(fd, 'daily_impression_cap', 'Günlük gösterim sınırı', 1, 10_000_000, errors);
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      ...(str(fd, 'id') ? { id: str(fd, 'id') } : {}),
      place_slug: place,
      scope,
      category_id: scope === 'category' ? category : null,
      district_id: scope === 'district' ? district : null,
      ...dates,
      priority,
      status,
      daily_impression_cap: cap,
    },
  };
}

/** Tıklama oranı (gösterim yoksa —) */
export function ctr(impressions: number, clicks: number) {
  if (!impressions) return '—';
  return `%${((clicks / impressions) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;
}
