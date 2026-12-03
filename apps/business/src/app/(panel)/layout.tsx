import { Brand } from '@/components/brand';
import { NAV } from '@/components/nav';
import { SidebarLinks } from '@/components/sidebar';
import { Button, Select } from '@/components/ui';
import { atLeast, getMyBusinesses, requireBusiness, ROLE_LABELS } from '@/lib/business';
import { switchBusiness } from '@/lib/business-actions';
import { getDashboard } from '@/lib/dashboard';
import { signOut } from '../login/actions';

export default async function PanelLayout({ children }: LayoutProps<'/'>) {
  const { user, business } = await requireBusiness();
  const [all, dash] = await Promise.all([getMyBusinesses(), getDashboard(business.id)]);
  const groups = NAV.map((g) => ({
    title: g.title,
    items: g.items.filter((i) => atLeast(business.role, i.min)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-border bg-surface p-4 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0">
        <Brand />
        <div>
          {all.length > 1 ? (
            <form action={switchBusiness} className="flex gap-2">
              <Select name="business_id" defaultValue={business.id} aria-label="İşletme seç">
                {all.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.display_name}
                  </option>
                ))}
              </Select>
              <Button type="submit" variant="secondary">
                Geç
              </Button>
            </form>
          ) : (
            <p className="truncate font-semibold">{business.display_name}</p>
          )}
          <p className="mt-1 text-xs text-muted">
            {ROLE_LABELS[business.role]}
            {business.verified_at ? ' · Doğrulanmış işletme' : ''}
          </p>
        </div>
        <SidebarLinks groups={groups} counts={dash?.counts ?? {}} />
        <div className="mt-auto border-t border-border pt-4 text-sm">
          <p className="truncate text-xs text-muted">{user.email}</p>
          <a href="/onboarding" className="mt-2 block text-xs text-primary hover:underline">
            + Yeni işletme hesabı
          </a>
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
