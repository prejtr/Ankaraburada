export default function HomePage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={32} height={32} />
          <p className="font-display text-xl font-bold">
            Ankara <span className="font-sans text-lg font-bold text-primary">burada</span>
          </p>
        </div>
        <h1 className="mt-4 text-2xl font-bold">İşletme Paneli</h1>
        <p className="mt-3 text-muted">
          İşletmenizin mekanlarını, kampanyalarını ve istatistiklerini yönetin.
        </p>
        <p className="mt-6 inline-block rounded-full border border-border px-3 py-1 text-sm text-muted">
          Geliştirme aşamasında · Aşama 8
        </p>
      </div>
    </main>
  );
}
