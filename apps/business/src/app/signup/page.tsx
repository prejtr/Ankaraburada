import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { AuthShell } from '@/components/auth-shell';
import { Field, Input } from '@/components/ui';
import { signUp } from '../login/actions';

export const metadata: Metadata = { title: 'Hesap oluştur' };

export default function SignUpPage() {
  return (
    <AuthShell
      title="Hesap oluştur"
      subtitle="Önce kişisel hesabınızı açın, ardından işletmenizi ekleyin."
    >
      <div className="mt-6 flex flex-col gap-4">
        <ActionForm fn={signUp} submit="Hesap oluştur" pendingLabel="Oluşturuluyor…" hideOnSuccess>
          <Field label="Adınız soyadınız">
            <Input name="display_name" autoComplete="name" required minLength={2} maxLength={60} />
          </Field>
          <Field label="E-posta">
            <Input name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Şifre" hint="En az 8 karakter; harf ve rakam içermeli.">
            <Input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </Field>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="terms" required className="mt-1" />
            <span>
              Kullanım koşullarını okudum ve kabul ediyorum. (Taslak metin; yayından önce hukuki
              inceleme yapılacak.)
            </span>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="kvkk" required className="mt-1" />
            <span>KVKK aydınlatma metnini okudum.</span>
          </label>
        </ActionForm>
        <p className="text-sm">
          Hesabınız var mı?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Giriş yapın
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
