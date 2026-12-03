import tr from './locales/tr.json';
import en from './locales/en.json';

/**
 * Desteklenen diller. Yeni dil eklemek için:
 *  1) locales/<kod>.json dosyasını ekleyin (tr.json ile aynı anahtarlar),
 *  2) aşağıdaki listeye ve `resources` nesnesine ekleyin,
 *  3) veritabanındaki `locales` tablosuna satır ekleyin.
 */
export const SUPPORTED_LOCALES = ['tr', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'tr';

export type Messages = typeof tr;

/** `satisfies` sayesinde en.json'da eksik anahtar varsa derleme hatası alınır. */
export const resources = { tr, en: en satisfies Messages } as const satisfies Record<
  Locale,
  Messages
>;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/**
 * Cihaz/tarayıcı dil etiketlerinden ("en-US", "tr-TR") desteklenen ilk dili seçer.
 * Hiçbiri desteklenmiyorsa varsayılan (tr) döner.
 */
export function resolveLocale(preferred: readonly (string | null | undefined)[]): Locale {
  for (const tag of preferred) {
    if (!tag) continue;
    const base = tag.toLowerCase().split(/[-_]/)[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

/**
 * İçerik çevirisi için geri düşme zinciri: istenen dil → tr.
 * `translations` dizisi veritabanındaki *_translations satırlarıdır.
 */
export function pickTranslation<T extends { locale: string }>(
  translations: readonly T[],
  locale: Locale,
): T | undefined {
  return (
    translations.find((t) => t.locale === locale) ??
    translations.find((t) => t.locale === DEFAULT_LOCALE) ??
    translations[0]
  );
}

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;
type Paths<T> = T extends string
  ? never
  : { [K in keyof T]: T[K] extends string ? K : Join<K, Paths<T[K]>> }[keyof T];

/** "home.featured" gibi tipli anahtar */
export type MessageKey = Paths<Messages>;

export type TranslateParams = Record<string, string | number>;

/**
 * Basit, bağımlılıksız çeviri fonksiyonu. `{ad}` biçimindeki yer tutucular
 * `params` ile doldurulur; eksik parametre olduğu gibi bırakılır.
 */
export function translate(locale: Locale, key: MessageKey, params?: TranslateParams): string {
  const parts = (key as string).split('.');
  let node: unknown = resources[locale];
  for (const p of parts) node = (node as Record<string, unknown> | undefined)?.[p];
  if (typeof node === 'string') return interpolate(node, params);
  if (locale !== DEFAULT_LOCALE) return translate(DEFAULT_LOCALE, key, params);
  return key as string;
}

function interpolate(text: string, params?: TranslateParams): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
