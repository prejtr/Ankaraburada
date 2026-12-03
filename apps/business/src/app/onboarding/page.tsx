import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/action-form';
import { AuthShell } from '@/components/auth-shell';
import { BusinessFields } from '@/components/business-fields';
import { getMyBusinesses, getUser } from '@/lib/business';
import { createBusiness } from '@/lib/business-actions';
import { signOut } from '../login/actions';

export const metadata: Metadata = { title: 'İşletme hesabı aç' };

export default async function OnboardingPage() {
  if (!(await getUser())) redirect('/login');
  const existing = await getMyBusinesses();
  return (
    <AuthShell
      title="İşletme hesabı açın"
      subtitle="Hesabı açtıktan sonra mekanınızı bulup sahiplik başvurusu yapacaksınız. Başvuru ekibimizce doğrulanır."
    >
      <div className="mt-6 flex flex-col gap-4">
        <ActionForm fn={createBusiness} submit="İşletme hesabı aç" pendingLabel="Açılıyor…">
          <BusinessFields />
          <p className="text-xs text-muted">
            Fatura bilgileri ücretli paketler için gereklidir; şimdilik boş bırakabilirsiniz.
          </p>
        </ActionForm>
        <div className="flex justify-between text-sm">
          {existing.length > 0 ? (
            <Link href="/" className="text-primary hover:underline">
              Panele dön
            </Link>
          ) : (
            <span />
          )}
          <form action={signOut}>
            <button type="submit" className="text-muted hover:underline">
              Çıkış yap
            </button>
          </form>
        </div>
      </div>
    </AuthShell>
  );
}
