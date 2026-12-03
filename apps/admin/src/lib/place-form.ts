import { z } from 'zod';

/** Panel formlarının ortak ayrıştırıcıları (sunucu eyleminde çalışır, test edilebilir). */

export const WEEKDAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;
export const SOURCE_TYPES = [
  ['editorial', 'Editöryal (ekibimiz)'],
  ['official_website', 'Resmi web sitesi'],
  ['business', 'İşletme beyanı'],
  ['user_suggestion', 'Kullanıcı önerisi'],
  ['open_data', 'Açık veri'],
] as const;
export const VERIFY_METHODS = [
  ['phone_call', 'Telefonla arandı'],
  ['site_visit', 'Yerinde ziyaret'],
  ['official_source', 'Resmi kaynaktan teyit'],
  ['business_confirmed', 'İşletme onayladı'],
] as const;
export const CONTENT_STATUSES = [
  ['draft', 'Taslak'],
  ['pending', 'Onay bekliyor'],
  ['published', 'Yayında'],
  ['archived', 'Arşivde'],
] as const;

const time = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const uuid = z.uuid({ message: 'Seçim geçersiz' });

export type ParseResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

export interface HoursRow {
  weekday: number;
  opens: string;
  closes: string;
}

/** Haftalık saat tablosu: her gün için en fazla iki aralık (ör. öğle arası). */
export function parseHours(fd: FormData): ParseResult<HoursRow[]> {
  const rows: HoursRow[] = [];
  const errors: string[] = [];
  for (let d = 1; d <= 7; d++) {
    if (fd.get(`h${d}_closed`)) continue;
    for (const slot of [1, 2]) {
      const opens = str(fd, `h${d}_o${slot}`);
      const closes = str(fd, `h${d}_c${slot}`);
      if (!opens && !closes) continue;
      if (!time.test(opens) || !time.test(closes) || opens === '24:00') {
        errors.push(`${WEEKDAYS[d - 1]}: saatler SS:DD biçiminde olmalı`);
        continue;
      }
      if (opens === closes) {
        errors.push(`${WEEKDAYS[d - 1]}: açılış ve kapanış aynı olamaz`);
        continue;
      }
      rows.push({ weekday: d, opens, closes });
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, value: rows };
}

export interface PlacePayload {
  id: string | null;
  slug: string;
  status: string;
  primary_category_id: string;
  district_id: string;
  lat: number;
  lng: number;
  address: string;
  postal_code: string;
  phone: string;
  website: string;
  email: string;
  instagram: string;
  is_free: boolean;
  source_type: string;
  source_url: string;
  translations: Record<
    'tr' | 'en',
    {
      name: string;
      short_description: string;
      description: string;
      directions_note: string;
      translation_status?: string;
    }
  >;
  extra_category_ids: string[];
  tag_ids: string[];
  amenity_ids: string[];
  hours: HoursRow[];
  verify?: { method: string; note: string };
}

/** "39.9334, 32.8597" gibi yapıştırılan koordinatları da kabul eder. */
export function parseCoordinates(
  latRaw: string,
  lngRaw: string,
): { lat: number; lng: number } | null {
  let lat = latRaw.replace(',', '.');
  let lng = lngRaw.replace(',', '.');
  const pair = latRaw.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (pair && !lngRaw) {
    lat = pair[1]!;
    lng = pair[2]!;
  }
  const a = Number(lat);
  const b = Number(lng);
  if (!lat || !lng || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { lat: a, lng: b };
}

export function parsePlaceForm(fd: FormData): ParseResult<PlacePayload> {
  const errors: string[] = [];
  const nameTr = str(fd, 'tr_name');
  if (nameTr.length < 2 || nameTr.length > 120) errors.push('Türkçe ad 2–120 karakter olmalı.');
  const enName = str(fd, 'en_name');
  if (enName && (enName.length < 2 || enName.length > 120))
    errors.push('İngilizce ad 2–120 karakter olmalı.');
  const slug = str(fd, 'slug');
  if (slug && !/^[a-z0-9-]+$/.test(slug))
    errors.push('Kısa ad (slug) yalnızca küçük harf, rakam ve tire içerebilir.');
  const category = str(fd, 'primary_category_id');
  const district = str(fd, 'district_id');
  if (!uuid.safeParse(category).success) errors.push('Ana kategori seçin.');
  if (!uuid.safeParse(district).success) errors.push('İlçe seçin.');
  const coords = parseCoordinates(str(fd, 'lat'), str(fd, 'lng'));
  if (!coords) errors.push('Enlem ve boylam girin (ör. 39.9334 ve 32.8597).');
  const address = str(fd, 'address');
  if (address.length < 5 || address.length > 300) errors.push('Adres 5–300 karakter olmalı.');
  const postal = str(fd, 'postal_code');
  if (postal && !/^\d{5}$/.test(postal)) errors.push('Posta kodu 5 haneli olmalı.');
  const website = str(fd, 'website');
  if (website && !/^https?:\/\/\S+$/i.test(website))
    errors.push('Web sitesi http:// veya https:// ile başlamalı.');
  const sourceUrl = str(fd, 'source_url');
  if (sourceUrl && !/^https?:\/\/\S+$/i.test(sourceUrl))
    errors.push('Kaynak bağlantısı http:// veya https:// ile başlamalı.');
  const email = str(fd, 'email');
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push('E-posta geçersiz.');
  const instagram = str(fd, 'instagram').replace(/^@/, '');
  if (instagram && !/^[A-Za-z0-9._]{1,30}$/.test(instagram))
    errors.push('Instagram kullanıcı adı geçersiz.');
  const phone = str(fd, 'phone');
  if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) errors.push('Telefon numarası geçersiz.');
  const status = str(fd, 'status') || 'draft';
  if (!CONTENT_STATUSES.some(([k]) => k === status)) errors.push('Durum geçersiz.');
  const sourceType = str(fd, 'source_type') || 'editorial';
  for (const loc of ['tr', 'en'] as const) {
    if (str(fd, `${loc}_short_description`).length > 200)
      errors.push(`${loc.toUpperCase()} kısa açıklama en fazla 200 karakter.`);
    if (str(fd, `${loc}_description`).length > 8000)
      errors.push(`${loc.toUpperCase()} açıklama en fazla 8000 karakter.`);
  }
  const hours = parseHours(fd);
  if (!hours.ok) errors.push(...hours.errors);

  const ids = (k: string) =>
    fd
      .getAll(k)
      .map(String)
      .filter((v) => uuid.safeParse(v).success);
  const verifyMethod = str(fd, 'verify_method');
  if (verifyMethod && !VERIFY_METHODS.some(([k]) => k === verifyMethod))
    errors.push('Doğrulama yöntemi geçersiz.');

  if (errors.length) return { ok: false, errors };
  const tr = (loc: 'tr' | 'en') => ({
    name: str(fd, `${loc}_name`),
    short_description: str(fd, `${loc}_short_description`),
    description: str(fd, `${loc}_description`),
    directions_note: str(fd, `${loc}_directions_note`),
    ...(loc === 'en' && fd.get('en_machine') ? { translation_status: 'machine' } : {}),
  });
  return {
    ok: true,
    value: {
      id: str(fd, 'id') || null,
      slug,
      status,
      primary_category_id: category,
      district_id: district,
      lat: coords!.lat,
      lng: coords!.lng,
      address,
      postal_code: postal,
      phone,
      website,
      email,
      instagram,
      is_free: fd.get('is_free') === 'on',
      source_type: sourceType,
      source_url: sourceUrl,
      translations: { tr: tr('tr'), en: tr('en') },
      extra_category_ids: ids('extra_category_ids'),
      tag_ids: ids('tag_ids'),
      amenity_ids: ids('amenity_ids'),
      hours: hours.ok ? hours.value : [],
      ...(verifyMethod ? { verify: { method: verifyMethod, note: str(fd, 'verify_note') } } : {}),
    },
  };
}

export interface EventPayload {
  id: string | null;
  slug: string;
  status: string;
  place_id: string;
  district_id: string;
  category_id: string;
  venue_name: string;
  starts_at: string;
  ends_at: string;
  is_free: boolean;
  price_from: string;
  ticket_url: string;
  organizer: string;
  source_type: string;
  source_url: string;
  translations: Record<'tr' | 'en', { title: string; summary: string; description: string }>;
}

/** datetime-local değeri ("2026-12-10T20:00") → İstanbul saatiyle ISO (Türkiye sabit UTC+3). */
export function istanbulIso(value: string) {
  return value ? `${value}:00+03:00` : '';
}

export function parseEventForm(fd: FormData): ParseResult<EventPayload> {
  const errors: string[] = [];
  const title = str(fd, 'tr_title');
  if (title.length < 2 || title.length > 160) errors.push('Türkçe başlık 2–160 karakter olmalı.');
  const enTitle = str(fd, 'en_title');
  if (enTitle && (enTitle.length < 2 || enTitle.length > 160))
    errors.push('İngilizce başlık 2–160 karakter olmalı.');
  const slug = str(fd, 'slug');
  if (slug && !/^[a-z0-9-]+$/.test(slug))
    errors.push('Kısa ad (slug) yalnızca küçük harf, rakam ve tire içerebilir.');
  const startsLocal = str(fd, 'starts_at');
  const endsLocal = str(fd, 'ends_at');
  const dt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  if (!dt.test(startsLocal)) errors.push('Başlangıç tarih ve saatini girin.');
  if (endsLocal && !dt.test(endsLocal)) errors.push('Bitiş tarihi geçersiz.');
  if (dt.test(startsLocal) && endsLocal && endsLocal < startsLocal)
    errors.push('Bitiş başlangıçtan önce olamaz.');
  const placeId = str(fd, 'place_id');
  const district = str(fd, 'district_id');
  if (!placeId && !district) errors.push('Bir mekan veya ilçe seçin.');
  const isFree = fd.get('is_free') === 'on';
  const price = str(fd, 'price_from').replace(',', '.');
  if (price && (!Number.isFinite(Number(price)) || Number(price) < 0))
    errors.push('Fiyat geçersiz.');
  const ticket = str(fd, 'ticket_url');
  if (ticket && !/^https?:\/\/\S+$/i.test(ticket))
    errors.push('Bilet bağlantısı http(s):// ile başlamalı.');
  const sourceUrl = str(fd, 'source_url');
  if (sourceUrl && !/^https?:\/\/\S+$/i.test(sourceUrl))
    errors.push('Kaynak bağlantısı http(s):// ile başlamalı.');
  const status = str(fd, 'status') || 'draft';
  if (!CONTENT_STATUSES.some(([k]) => k === status)) errors.push('Durum geçersiz.');
  if (errors.length) return { ok: false, errors };
  const t = (loc: 'tr' | 'en') => ({
    title: str(fd, `${loc}_title`),
    summary: str(fd, `${loc}_summary`),
    description: str(fd, `${loc}_description`),
  });
  return {
    ok: true,
    value: {
      id: str(fd, 'id') || null,
      slug,
      status,
      place_id: placeId,
      district_id: district,
      category_id: str(fd, 'category_id'),
      venue_name: str(fd, 'venue_name'),
      starts_at: istanbulIso(startsLocal),
      ends_at: istanbulIso(endsLocal),
      is_free: isFree,
      price_from: isFree ? '' : price,
      ticket_url: ticket,
      organizer: str(fd, 'organizer'),
      source_type: str(fd, 'source_type') || 'editorial',
      source_url: sourceUrl,
      translations: { tr: t('tr'), en: t('en') },
    },
  };
}
