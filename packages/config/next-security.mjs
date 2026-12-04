// Yönetim ve işletme panellerinin ortak güvenlik başlıkları (next.config `headers()`).
// Düz JS: next.config tarafından derlenmeden içe aktarılabilir.

/**
 * @param {{ supabaseUrl?: string, dev?: boolean }} opts
 * @returns {{ key: string, value: string }[]}
 */
export function securityHeaders({ supabaseUrl = '', dev = false } = {}) {
  let supabase = '';
  try {
    supabase = supabaseUrl ? new URL(supabaseUrl).origin : '';
  } catch {
    supabase = '';
  }
  const ws = supabase ? supabase.replace(/^http/, 'ws') : '';
  const csp = [
    "default-src 'self'",
    // Next.js hidrasyon betikleri satır içidir; geliştirmede hızlı yenileme eval kullanır.
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabase}`.trim(),
    "font-src 'self' data:",
    `connect-src 'self' ${supabase} ${ws}${dev ? ' ws: http://localhost:*' : ''}`.trim(),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
  return [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ];
}
