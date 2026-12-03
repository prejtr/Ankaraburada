/** İşletme paneli form ayrıştırıcıları (sunucu eylemlerinde çalışır, saf ve test edilebilir). */

export const WEEKDAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;

const time = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;
const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

export type ParseResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

export interface HoursRow {
  weekday: number;
  opens: string;
  closes: string;
}

/** Haftalık saat tablosu: her gün için en fazla iki aralık. */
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

export interface FreePayload {
  id: string;
  phone: string;
  website: string;
  email: string;
  instagram: string;
  is_free: boolean;
  hours: HoursRow[];
  amenity_ids: string[];
}

/** Onay gerektirmeyen alanlar: iletişim, ücretsiz giriş, saatler, olanaklar. */
export function parseFreeForm(fd: FormData): ParseResult<FreePayload> {
  const errors: string[] = [];
  const id = str(fd, 'id');
  if (!uuidRe.test(id)) errors.push('Mekan geçersiz.');
  const phone = str(fd, 'phone');
  if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) errors.push('Telefon numarası geçersiz.');
  let website = str(fd, 'website');
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  if (website && !/^https?:\/\/[^\s.]+\.\S+$/i.test(website))
    errors.push('Web sitesi adresi geçersiz.');
  const email = str(fd, 'email');
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push('E-posta geçersiz.');
  const instagram = str(fd, 'instagram')
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/\/$/, '');
  if (instagram && !/^[A-Za-z0-9._]{1,30}$/.test(instagram))
    errors.push('Instagram kullanıcı adı geçersiz.');
  const hours = parseHours(fd);
  if (!hours.ok) errors.push(...hours.errors);
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      id,
      phone,
      website,
      email,
      instagram,
      is_free: fd.get('is_free') === 'on',
      hours: hours.ok ? hours.value : [],
      amenity_ids: fd
        .getAll('amenity_ids')
        .map(String)
        .filter((v) => uuidRe.test(v)),
    },
  };
}

export interface EditRequestChanges {
  address?: string;
  postal_code?: string;
  primary_category_id?: string;
  district_id?: string;
  location?: { lat: number; lng: number };
  translations?: Partial<
    Record<'tr' | 'en', { name?: string; short_description?: string; description?: string }>
  >;
}

/**
 * Onay gerektiren alanlar. Formdaki tüm değerler gönderilir; veritabanı yalnızca
 * gerçekten değişenleri talebe yazar (business_request_edit).
 */
export function parseEditForm(
  fd: FormData,
): ParseResult<{ id: string; changes: EditRequestChanges }> {
  const errors: string[] = [];
  const id = str(fd, 'id');
  if (!uuidRe.test(id)) errors.push('Mekan geçersiz.');
  const trName = str(fd, 'tr_name');
  if (trName.length < 2 || trName.length > 120) errors.push('Türkçe ad 2–120 karakter olmalı.');
  const enName = str(fd, 'en_name');
  if (enName && (enName.length < 2 || enName.length > 120))
    errors.push('İngilizce ad 2–120 karakter olmalı.');
  for (const loc of ['tr', 'en'] as const) {
    if (str(fd, `${loc}_short_description`).length > 200)
      errors.push(`${loc.toUpperCase()} kısa açıklama en fazla 200 karakter.`);
    if (str(fd, `${loc}_description`).length > 8000)
      errors.push(`${loc.toUpperCase()} açıklama en fazla 8000 karakter.`);
  }
  const address = str(fd, 'address');
  if (address.length < 5 || address.length > 300) errors.push('Adres 5–300 karakter olmalı.');
  const postal = str(fd, 'postal_code');
  if (postal && !/^\d{5}$/.test(postal)) errors.push('Posta kodu 5 haneli olmalı.');
  const category = str(fd, 'primary_category_id');
  const district = str(fd, 'district_id');
  if (!uuidRe.test(category)) errors.push('Kategori seçin.');
  if (!uuidRe.test(district)) errors.push('İlçe seçin.');
  const coords = parseCoordinates(str(fd, 'lat'), str(fd, 'lng'));
  if (!coords) errors.push('Enlem ve boylam girin.');
  if (errors.length) return { ok: false, errors };

  const translations: EditRequestChanges['translations'] = {
    tr: {
      name: trName,
      short_description: str(fd, 'tr_short_description'),
      description: str(fd, 'tr_description'),
    },
  };
  // İngilizce ad boşsa İngilizce metinlere dokunulmaz (çeviriyi ekibimiz tamamlayabilir).
  if (enName)
    translations.en = {
      name: enName,
      short_description: str(fd, 'en_short_description'),
      description: str(fd, 'en_description'),
    };
  return {
    ok: true,
    value: {
      id,
      changes: {
        address,
        postal_code: postal,
        primary_category_id: category,
        district_id: district,
        location: coords!,
        translations,
      },
    },
  };
}

export interface CampaignPayload {
  id: string | null;
  business_id: string;
  place_id: string;
  starts_at: string;
  ends_at: string;
  translations: Partial<Record<'tr' | 'en', { title: string; body: string }>>;
}

/** datetime-local değeri → İstanbul saatiyle ISO (Türkiye sabit UTC+3). */
export const istanbulIso = (value: string) => (value ? `${value}:00+03:00` : '');

export function parseCampaignForm(fd: FormData, businessId: string): ParseResult<CampaignPayload> {
  const errors: string[] = [];
  const placeId = str(fd, 'place_id');
  if (!uuidRe.test(placeId)) errors.push('Mekan seçin.');
  const title = str(fd, 'tr_title');
  if (title.length < 2 || title.length > 100) errors.push('Türkçe başlık 2–100 karakter olmalı.');
  const enTitle = str(fd, 'en_title');
  if (enTitle && (enTitle.length < 2 || enTitle.length > 100))
    errors.push('İngilizce başlık 2–100 karakter olmalı.');
  for (const loc of ['tr', 'en'] as const)
    if (str(fd, `${loc}_body`).length > 1000)
      errors.push(`${loc.toUpperCase()} açıklama en fazla 1000 karakter.`);
  const dt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  const starts = str(fd, 'starts_at');
  const ends = str(fd, 'ends_at');
  if (!dt.test(starts)) errors.push('Başlangıç tarihini girin.');
  if (!dt.test(ends)) errors.push('Bitiş tarihini girin.');
  if (dt.test(starts) && dt.test(ends) && ends <= starts)
    errors.push('Bitiş başlangıçtan sonra olmalı.');
  if (errors.length) return { ok: false, errors };
  const translations: CampaignPayload['translations'] = { tr: { title, body: str(fd, 'tr_body') } };
  // Boş İngilizce başlık, varsa mevcut İngilizce metni siler (veritabanı tarafında).
  translations.en = { title: enTitle, body: str(fd, 'en_body') };
  return {
    ok: true,
    value: {
      id: str(fd, 'id') || null,
      business_id: businessId,
      place_id: placeId,
      starts_at: istanbulIso(starts),
      ends_at: istanbulIso(ends),
      translations,
    },
  };
}
