import type { Locale } from '@ab/i18n';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

/** Uygulamaya dönüş adresi (ankaraburada://auth/callback; Expo Go'da exp://…) */
export const authRedirectUrl = () => Linking.createURL('auth/callback');

export const emailSchemaRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Şifre politikası Supabase ayarıyla aynı: en az 8 karakter, harf ve rakam. */
export function isStrongEnough(password: string) {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export async function signInWithEmail(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function signUpWithEmail(input: {
  email: string;
  password: string;
  displayName: string;
  locale: Locale;
}) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: authRedirectUrl(),
      // handle_new_user tetikleyicisi bunları profil/ayarlara yazar (onay zamanı sunucuda atılır).
      data: {
        display_name: input.displayName.trim(),
        locale: input.locale,
        terms_accepted: true,
        kvkk_notice_accepted: true,
      },
    },
  });
  if (error) throw error;
  /** E-posta doğrulaması açıksa oturum gelmez */
  return { needsConfirmation: !data.session };
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${authRedirectUrl()}?type=recovery`,
  });
  if (error) throw error;
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function signOut() {
  await supabase.auth.signOut();
}

/** Uygulamaya dönen bağlantıdaki PKCE kodunu oturuma çevirir. */
export async function completeAuthFromUrl(url: string): Promise<boolean> {
  const { queryParams } = Linking.parse(url);
  const code = typeof queryParams?.code === 'string' ? queryParams.code : null;
  if (!code) return false;
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
  return true;
}

export type OAuthProvider = 'google' | 'apple';

/**
 * Google / Apple ile giriş (tarayıcı akışı). Sağlayıcılar Supabase panelinde ve
 * EXPO_PUBLIC_AUTH_PROVIDERS ile açılmadıkça düğmeler gösterilmez.
 */
export async function signInWithProvider(provider: OAuthProvider): Promise<boolean> {
  const redirectTo = authRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: Platform.OS !== 'web' },
  });
  if (error) throw error;
  if (Platform.OS === 'web') return true; // web'de sayfa yönlenir
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return false;
  return completeAuthFromUrl(result.url);
}

export const enabledOAuthProviders: OAuthProvider[] = (process.env.EXPO_PUBLIC_AUTH_PROVIDERS ?? '')
  .split(',')
  .map((p) => p.trim())
  .filter((p): p is OAuthProvider => p === 'google' || p === 'apple');
