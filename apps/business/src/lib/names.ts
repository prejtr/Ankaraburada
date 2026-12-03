type Tr = { name?: string; title?: string; locale: string }[] | null | undefined;

/** Gömülü çeviri dizisinden Türkçe adı seçer. */
export function trOf(rows: Tr, fallback = '—') {
  const r = rows?.find((x) => x.locale === 'tr') ?? rows?.[0];
  return r?.name ?? r?.title ?? fallback;
}
