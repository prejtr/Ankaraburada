import type { Metadata } from 'next';
import '../fonts';
import '../globals.css';
import { UI } from '@/lib/site';

export const metadata: Metadata = {
  title: { default: 'Ankara Burada', template: '%s · Ankara Burada' },
  description: UI.tr.tagline,
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3003'),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
