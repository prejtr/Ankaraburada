import { redirect } from 'next/navigation';

/** Şifre sıfırlama bağlantısı buraya döner; şifre formu Hesabım sayfasındadır. */
export default function PasswordRedirect() {
  redirect('/account?reset=1');
}
