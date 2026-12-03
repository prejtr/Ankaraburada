import Link from 'next/link';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui';
import { signOut } from '../login/actions';

export default function NoAccessPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8">
        <Brand />
        <h1 className="mt-4 text-2xl font-bold">Yetkiniz yok</h1>
        <p className="mt-2 text-muted">
          Bu sayfayı görüntülemek için gerekli izne sahip değilsiniz. Yetki için bir yöneticiyle
          iletişime geçin.
        </p>
        <div className="mt-6 flex gap-2">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-xl border border-border px-4 text-sm font-semibold"
          >
            Panele dön
          </Link>
          <form action={signOut}>
            <Button variant="secondary" type="submit">
              Çıkış yap
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
