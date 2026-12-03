import type { MemberRole } from '@/lib/business';

export interface NavItem {
  href: string;
  label: string;
  min: MemberRole;
  countKey?: string;
}

export const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: 'İşletme',
    items: [
      { href: '/', label: 'Özet', min: 'editor' },
      { href: '/places', label: 'Mekanlarım', min: 'editor', countKey: 'pending_edit_requests' },
      { href: '/claims', label: 'Sahiplik başvurusu', min: 'owner', countKey: 'pending_claims' },
    ],
  },
  {
    title: 'Müşteriler',
    items: [
      { href: '/reviews', label: 'Yorumlar', min: 'editor', countKey: 'unreplied_reviews' },
      { href: '/campaigns', label: 'Kampanyalar', min: 'editor' },
      { href: '/stats', label: 'İstatistikler', min: 'manager' },
    ],
  },
  {
    title: 'Hesap',
    items: [
      { href: '/team', label: 'Ekip', min: 'editor' },
      { href: '/plan', label: 'Paket', min: 'manager' },
      { href: '/settings', label: 'İşletme bilgileri', min: 'owner' },
      { href: '/account', label: 'Hesabım', min: 'editor' },
    ],
  },
];
