import type { ReactNode } from 'react';
import { Brand } from './brand';
import { Notice } from './ui';
import { supabaseEnv } from '@/lib/env';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <Brand />
        <h1 className="mt-4 text-2xl font-bold">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
        {supabaseEnv.configured ? (
          children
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
