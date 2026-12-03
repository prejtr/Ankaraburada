import type { Metadata } from 'next';
// Fontlar kendi sunucumuzdan servis edilir (Google'a istek yapılmaz — KVKK/gizlilik).
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Ankara Burada · Yönetim Paneli',
    template: '%s · Ankara Burada Yönetim Paneli',
  },
  description: 'Mekanlar, içerik, moderasyon, reklam ve ödemelerin yönetimi.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
