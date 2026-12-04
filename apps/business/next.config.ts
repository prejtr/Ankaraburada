import { securityHeaders } from '@ab/config/next-security';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Panelin tüm sayfaları oturuma ve yetkiye bağlı, kişiye özeldir; önbelleğe alınacak
  // ortak içerik yoktur. Bu yüzden Cache Components kapalı, her istek dinamik çalışır.
  // Ortak paketler TypeScript kaynağı olarak tüketilir.
  transpilePackages: [
    '@ab/design-tokens',
    '@ab/i18n',
    '@ab/utils',
    '@ab/validation',
    '@ab/db-types',
  ],
  poweredByHeader: false,
  // Fotoğraf ve belge yüklemeleri sunucu eylemiyle gelir (dosya başına en fazla 10 MB).
  experimental: { serverActions: { bodySizeLimit: '12mb' } },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
          dev: process.env.NODE_ENV !== 'production',
        }),
      },
    ];
  },
};

export default nextConfig;
