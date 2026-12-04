'use server';

import { headers } from 'next/headers';
import { safeRedirectPath } from '@ab/utils';
import { redirect } from 'next/navigation';
import { errorMessage, type ActionState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

/** Bağlantılardaki site adresi: yapılandırılmışsa sabit adres, değilse isteğin kökeni. */
async function siteOrigin() {
  return process.env.NEXT_PUBLIC_SITE_URL || ((await headers()).get('origin') ?? '');
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { ok: false, message: 'E-posta ve şifre girin.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: errorMessage(error) };
  redirect(safeRedirectPath(formData.get('next')));
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const name = String(formData.get('display_name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (name.length < 2 || name.length > 60)
    return { ok: false, message: 'Adınız 2–60 karakter olmalı.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return { ok: false, message: 'Geçerli bir e-posta girin.' };
  if (password.length < 8 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password) || !/\d/.test(password))
    return { ok: false, message: 'Şifre en az 8 karakter olmalı, harf ve rakam içermeli.' };
  if (formData.get('terms') !== 'on' || formData.get('kvkk') !== 'on')
    return { ok: false, message: 'Devam etmek için koşulları ve aydınlatma metnini onaylayın.' };

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
      // handle_new_user tetikleyicisi profil ve onay zaman damgalarını yazar.
      data: { display_name: name, locale: 'tr', terms_accepted: true, kvkk_notice_accepted: true },
    },
  });
  if (error) return { ok: false, message: errorMessage(error) };
  if (!data.session)
    return {
      ok: true,
      message: 'Hesabınız oluşturuldu. E-postanıza gelen bağlantıyla doğrulayın.',
    };
  redirect('/onboarding');
}

export async function requestReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get('email') ?? '').trim();
  if (!email) return { ok: false, message: 'E-posta girin.' };
  const supabase = await createClient();
  const origin = await siteOrigin();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/account/password`,
  });
  // Hesabın var olup olmadığını açığa çıkarmamak için her durumda aynı ileti.
  return { ok: true, message: 'Bu e-postayla bir hesap varsa sıfırlama bağlantısı gönderildi.' };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
