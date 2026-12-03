const TR_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  I: 'i',
  İ: 'i',
  i: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
  â: 'a',
  Â: 'a',
  î: 'i',
  Î: 'i',
  û: 'u',
  Û: 'u',
};

/**
 * Arama için normalize eder: Türkçe karakterleri ASCII'ye çevirir, küçültür, boşlukları sadeleştirir.
 * "Kızılay", "KIZILAY", "kizilay" → "kizilay". (DB tarafındaki `ab_normalize` ile aynı mantık.)
 */
export function normalizeForSearch(input: string): string {
  return input
    .replace(/[çÇğĞıIİiöÖşŞüÜâÂîÎûÛ]/g, (ch) => TR_MAP[ch] ?? ch)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** URL dostu kısa ad: "Gençlik Parkı" → "genclik-parki" */
export function slugify(input: string): string {
  return normalizeForSearch(input)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Türkçe kurallarına göre büyük harf ("istanbul" → "İSTANBUL"). */
export function toUpperTr(input: string): string {
  return input.toLocaleUpperCase('tr-TR');
}
