import type { Metadata } from 'next';
import { Brand } from '@/components/brand';
import { Notice } from '@/components/ui';
import { supabaseEnv } from '@/lib/env';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Giriş' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next } = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <Brand />
        <h1 className="mt-4 text-2xl font-bold">Yönetim Paneli</h1>
        <p className="mt-1 text-sm text-muted">
          Yalnızca yetkili personel içindir. Tüm işlemler kayıt altına alınır.
        </p>
        {supabaseEnv.configured ? (
          <LoginForm next={typeof next === 'string' ? next : '/'} />
        ) : (
          <div className="mt-6">
            <Notice tone="error">
              Sunucu bağlantısı yapılandırılmamış (NEXT_PUBLIC_SUPABASE_URL / PUBLISHABLE_KEY).
            </Notice>
          </div>
        )}
      </div>
    </main>
  );
}
