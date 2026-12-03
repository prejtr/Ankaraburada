import type { Permission } from '@/lib/auth';

export interface NavItem {
  href: string;
  label: string;
  permission?: Permission;
  countKey?: string;
}

export const NAV: { title: string; items: NavItem[] }[] = [
  { title: 'Genel', items: [{ href: '/', label: 'Özet' }] },
  {
    title: 'İçerik',
    items: [
      { href: '/places', label: 'Mekanlar', permission: 'places.manage' },
      { href: '/events', label: 'Etkinlikler', permission: 'events.manage' },
      { href: '/home-sections', label: 'Ana sayfa düzeni', permission: 'curation.manage' },
    ],
  },
  {
    title: 'Moderasyon',
    items: [
      {
        href: '/moderation/reviews',
        label: 'Yorumlar',
        permission: 'reviews.moderate',
        countKey: 'pending_reviews',
      },
      {
        href: '/moderation/reports',
        label: 'Şikayetler',
        permission: 'reports.handle',
        countKey: 'open_reports',
      },
      {
        href: '/moderation/photos',
        label: 'Fotoğraflar',
        permission: 'photos.moderate',
        countKey: 'pending_photos',
      },
      {
        href: '/moderation/suggestions',
        label: 'Mekan önerileri',
        permission: 'suggestions.review',
        countKey: 'pending_suggestions',
      },
      {
        href: '/moderation/claims',
        label: 'Sahiplik başvuruları',
        permission: 'claims.review',
        countKey: 'pending_claims',
      },
      {
        href: '/moderation/edit-requests',
        label: 'Düzenleme talepleri',
        permission: 'edit_requests.review',
        countKey: 'pending_edit_requests',
      },
      {
        href: '/moderation/campaigns',
        label: 'Kampanyalar',
        permission: 'campaigns.moderate',
        countKey: 'pending_campaigns',
      },
    ],
  },
  {
    title: 'Gelir',
    items: [
      { href: '/ads', label: 'Reklam ve sponsorluk', permission: 'ads.manage' },
      {
        href: '/billing/requests',
        label: 'Paket talepleri',
        permission: 'billing.manage',
        countKey: 'pending_plan_requests',
      },
      { href: '/billing/subscriptions', label: 'Abonelikler', permission: 'billing.manage' },
      {
        href: '/billing/payments',
        label: 'Ödemeler',
        permission: 'billing.manage',
        countKey: 'pending_payments',
      },
      { href: '/billing/plans', label: 'Paketler', permission: 'billing.manage' },
    ],
  },
  {
    title: 'Yönetim',
    items: [
      { href: '/users', label: 'Kullanıcılar', permission: 'users.ban' },
      { href: '/audit', label: 'İşlem kayıtları', permission: 'roles.manage' },
    ],
  },
];
