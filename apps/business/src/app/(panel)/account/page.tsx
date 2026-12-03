import type { Metadata } from 'next';
import { ActionForm } from '@/components/action-form';
import { Card, Field, Input, PageHeader } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { changePassword } from './actions';

export const metadata: Metadata = { title: 'Hesabım' };

export default async function AccountPage() {
  const { user } = await requireBusiness();
  return (
    <>
      <PageHeader title="Hesabım" description={user.email} />
      <Card className="max-w-xl">
        <h2 className="mb-3 font-bold">Şifre değiştir</h2>
        <ActionForm fn={changePassword} submit="Şifreyi değiştir">
          <Field label="Yeni şifre" hint="En az 8 karakter; harf ve rakam içermeli.">
            <Input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </Field>
          <Field label="Yeni şifre (tekrar)">
            <Input
              name="password2"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </Field>
        </ActionForm>
        <p className="mt-6 text-sm text-muted">
          Profil, dil ve hesap silme Ankara Burada uygulamasındaki Profil sekmesindedir. İşletme
          sahibiyseniz hesabınızı silmeden önce sahipliği başka bir ekip üyesine devretmelisiniz.
        </p>
      </Card>
    </>
  );
}
