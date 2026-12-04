/**
 * Giriş sonrası `next` gibi kullanıcıdan gelen yönlendirme hedefini yalnızca aynı sitedeki
 * bir yola izin verecek biçimde süzer (açık yönlendirme koruması).
 *
 * Tarayıcılar `\` karakterini `/` sayar: `/\evil.com` → `//evil.com` → başka site. Bu yüzden
 * ters eğik çizgi, kontrol karakterleri ve ağ yolu (`//`) reddedilir; sonuç ayrıca URL
 * ayrıştırıcısıyla aynı köken içinde kaldığı doğrulanır.
 */
export function safeRedirectPath(value: unknown, fallback = '/'): string {
  if (typeof value !== 'string') return fallback;
  const v = value.trim();
  if (!v.startsWith('/') || v.startsWith('//')) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(v) || v.length > 2048) return fallback;
  try {
    const base = 'https://ankaraburada.invalid';
    const u = new URL(v, base);
    if (u.origin !== base) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}
