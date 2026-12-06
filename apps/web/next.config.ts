import type { NextConfig } from 'next';

/**
 * Herkese açık tanıtım ve yasal sayfalar. Tamamen statik dışa aktarılır (`out/`):
 * sunucu, veritabanı veya çerez yoktur; her statik barındırıcıda çalışır.
 * Güvenlik başlıkları barındırıcıda tanımlanır (vercel.json).
 */
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  transpilePackages: ['@ab/legal'],
};

export default nextConfig;
