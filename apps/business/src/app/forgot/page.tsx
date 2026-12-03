import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { AuthShell } from '@/components/auth-shell';
import { Field, Input } from '@/components/ui';
import { requestReset } from '../login/actions';

export const metadata: Metadata = { title: 'Şifre sıfırlama' };

export default function ForgotPage() {
  return (
    <AuthShell
      title="Şifre sıfırlama"
      subtitle="E-postanıza bir sıfırlama bağlantısı göndereceğiz."
    >
      <div className="mt-6 flex flex-col gap-4">
        <ActionForm
          fn={requestReset}
          submit="Bağlantı gönder"
          pendingLabel="Gönderiliyor…"
          hideOnSuccess
        >
          <Field label="E-posta">
            <Input name="email" type="email" autoComplete="email" required />
          </Field>
        </ActionForm>
        <Link href="/login" className="text-sm text-primary hover:underline">
          Girişe dön
        </Link>
      </div>
    </AuthShell>
  );
}
