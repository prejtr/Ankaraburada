import { Brand } from '@/components/brand';
import { NAV } from '@/components/nav';
import { SidebarLinks } from '@/components/sidebar';
import { Button } from '@/components/ui';
import { can, requireStaff } from '@/lib/auth';
import { getCounts } from '@/lib/counts';
import { signOut } from '../login/actions';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Yönetici',
  moderator: 'Moderatör',
  business: 'İşletme',
  user: 'Kullanıcı',
};

export default async function PanelLayout({ children }: LayoutProps<'/'>) {
  const staff = await requireStaff();
  const counts = await getCounts();
  const groups = NAV.map((g) => ({
    title: g.title,
    items: g.items.filter((i) => !i.permission || can(staff, i.permission)),
  })).filter((g) => g.items.length > 0);
  const role = staff.isAdmin
    ? 'admin'
    : staff.roles.includes('moderator')
      ? 'moderator'
      : staff.roles[0];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-border bg-surface p-4 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0">
        <Brand />
        <SidebarLinks groups={groups} counts={counts} />
        <div className="mt-auto border-t border-border pt-4 text-sm">
          <p className="truncate font-semibold">{staff.displayName}</p>
          <p className="truncate text-xs text-muted">
            {staff.email} · {ROLE_LABELS[role ?? ''] ?? role}
          </p>
          <form action={signOut} className="mt-3">
            <Button variant="secondary" type="submit" className="w-full">
              Çıkış yap
            </Button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
