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
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
