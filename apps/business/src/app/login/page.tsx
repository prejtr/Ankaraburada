import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { AuthShell } from '@/components/auth-shell';
import { Field, Input, Notice } from '@/components/ui';
import { signIn } from './actions';

export const metadata: Metadata = { title: 'Giriş' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next, error } = await searchParams;
  return (
    <AuthShell
      title="İşletme Paneli"
      subtitle="Mekanınızın bilgilerini, yorumlarını ve kampanyalarını yönetin."
    >
      <div className="mt-6 flex flex-col gap-4">
        {error === 'link' ? (
          <Notice tone="error">Bağlantı geçersiz veya süresi dolmuş.</Notice>
        ) : null}
        <ActionForm fn={signIn} submit="Giriş yap" pendingLabel="Giriş yapılıyor…">
          <input type="hidden" name="next" value={typeof next === 'string' ? next : '/'} />
          <Field label="E-posta">
            <Input name="email" type="email" autoComplete="username" required />
          </Field>
          <Field label="Şifre">
            <Input name="password" type="password" autoComplete="current-password" required />
          </Field>
        </ActionForm>
        <div className="flex justify-between text-sm">
          <Link href="/forgot" className="text-primary hover:underline">
            Şifremi unuttum
          </Link>
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            Hesap oluştur
          </Link>
        </div>
        <p className="text-xs text-muted">
          Ankara Burada uygulamasındaki hesabınızla da giriş yapabilirsiniz.
        </p>
      </div>
    </AuthShell>
  );
}
