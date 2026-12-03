import { AuthShell } from '@/components/auth-shell';
import { signOut } from '../login/actions';

export default function SuspendedPage() {
  return (
    <AuthShell
      title="İşletme hesabı askıda"
      subtitle="Bu işletme hesabı ekibimiz tarafından askıya alındı. Ayrıntı için destek ekibiyle iletişime geçin."
    >
      <form action={signOut} className="mt-6">
        <button type="submit" className="text-sm text-primary hover:underline">
          Çıkış yap
        </button>
      </form>
    </AuthShell>
  );
}
