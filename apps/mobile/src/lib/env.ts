/**
 * Mobil uygulamaya gömülen HERKESE AÇIK yapılandırma.
 * Burada yalnızca EXPO_PUBLIC_ önekli değerler bulunur; gizli anahtar (secret/service_role)
 * mobil pakete asla girmez — yetki kontrolü veritabanında RLS ile yapılır.
 */
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
};

export const isBackendConfigured = env.supabaseUrl.length > 0 && env.supabaseKey.length > 0;

/** Güvenlik ağı: yanlışlıkla gizli anahtar konulursa uygulama açılmasın. */
if (env.supabaseKey.startsWith('sb_secret_') || env.supabaseKey.includes('service_role')) {
  throw new Error('Gizli Supabase anahtarı mobil uygulamaya konulamaz. Publishable key kullanın.');
}
