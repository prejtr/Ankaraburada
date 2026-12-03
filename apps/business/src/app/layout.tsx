import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Ankara Burada · İşletme Paneli',
    template: '%s · Ankara Burada İşletme Paneli',
  },
  description: 'İşletmenizin mekanlarını, kampanyalarını ve istatistiklerini yönetin.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
