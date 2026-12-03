import Link from 'next/link';

const TABS = [
  ['/billing/requests', 'Paket talepleri'],
  ['/billing/subscriptions', 'Abonelikler'],
  ['/billing/payments', 'Ödemeler'],
  ['/billing/plans', 'Paketler'],
] as const;

export function BillingTabs({ current }: { current: string }) {
  return (
    <nav className="mb-4 flex flex-wrap gap-2" aria-label="Faturalama">
      {TABS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? 'page' : undefined}
          className={`rounded-full border px-3 py-1 text-sm ${current === href ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface'}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function ManualPaymentNotice() {
  return (
    <p className="mb-4 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
      Online ödeme henüz yok. Ödemeler havale/EFT ile panel dışında alınır; burada elle “ödendi”
      olarak işaretlenir. Fatura e-Arşiv/e-Fatura sisteminizde kesilir, numarası buraya girilir.
    </p>
  );
}
