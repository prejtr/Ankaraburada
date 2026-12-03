const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

if (/^sb_secret_|service_role/.test(key)) {
  // Panel kullanıcının oturumuyla çalışır; gizli anahtar RLS'i atlatır ve sızdırılmamalıdır.
  throw new Error(
    'Gizli Supabase anahtarı yapılandırılmış. Yalnızca publishable anahtar kullanın.',
  );
}

export const supabaseEnv = { url, key, configured: url.length > 0 && key.length > 0 };
