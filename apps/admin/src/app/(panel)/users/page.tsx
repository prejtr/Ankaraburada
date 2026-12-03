import type { Metadata } from 'next';
import { Badge, Button, EmptyState, Input, Notice, PageHeader, Pagination } from '@/components/ui';
import { can, requireStaff } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { fmtDate } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { banUser, setRole, unbanUser } from './actions';

export const metadata: Metadata = { title: 'Kullanıcılar' };
const LIMIT = 30;
const ROLE: Record<string, string> = {
  admin: 'Yönetici',
  moderator: 'Moderatör',
  business: 'İşletme',
  user: 'Kullanıcı',
};

export default async function UsersPage({ searchParams }: PageProps<'/users'>) {
  const staff = await requireStaff('users.ban');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const offset = Math.max(0, Number(sp.offset) || 0);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_list_users', {
    p_query: q || undefined,
    p_limit: LIMIT,
    p_offset: offset,
  });
  const rows = data ?? [];
  const total = Number(rows[0]?.total_count ?? 0);
  const manageRoles = can(staff, 'roles.manage');

  return (
    <>
      <PageHeader
        title="Kullanıcılar"
        description="Yasaklama moderasyon kaydına geçer. Moderatörler yalnızca sıradan kullanıcıları yasaklayabilir; rol yönetimi yalnızca yöneticidedir."
      />
      <div className="mb-4 flex flex-col gap-3">
        {typeof sp.done === 'string' ? <Notice tone="success">{sp.done}</Notice> : null}
        {typeof sp.error === 'string' ? <Notice tone="error">{sp.error}</Notice> : null}
      </div>
      <form className="mb-4 flex gap-2" role="search">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Ad veya e-posta"
          className="max-w-sm"
          aria-label="Ara"
        />
        <Button type="submit" variant="secondary">
          Ara
        </Button>
      </form>
      {error ? (
        <EmptyState title="Liste yüklenemedi" message={errorMessage(error)} />
      ) : rows.length === 0 ? (
        <EmptyState title="Kullanıcı bulunamadı" />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((u) => {
            const self = u.id === staff.userId;
            return (
              <li key={u.id} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {u.display_name}{' '}
                      {self ? <span className="text-xs text-muted">(siz)</span> : null}
                    </p>
                    <p className="text-sm text-muted">
                      {u.email} · üyelik {fmtDate(u.created_at)} · son giriş{' '}
                      {fmtDate(u.last_sign_in_at)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {u.roles.map((r) => (
                        <Badge
                          key={r}
                          tone={
                            r === 'admin' ? 'rejected' : r === 'moderator' ? 'pending' : 'draft'
                          }
                        >
                          {ROLE[r] ?? r}
                        </Badge>
                      ))}
                      {u.is_banned ? (
                        <Badge tone="removed">
                          Yasaklı
                          {u.banned_until
                            ? ` · ${fmtDate(u.banned_until)} tarihine kadar`
                            : ' · süresiz'}
                        </Badge>
                      ) : null}
                    </div>
                    {u.is_banned && u.ban_reason ? (
                      <p className="mt-1 text-sm text-muted">Neden: {u.ban_reason}</p>
                    ) : null}
                  </div>
                  {manageRoles && !self ? (
                    <div className="flex flex-wrap gap-2">
                      {(['moderator', 'admin'] as const).map((role) => {
                        const has = u.roles.includes(role);
                        return (
                          <form key={role} action={setRole}>
                            <input type="hidden" name="id" value={u.id} />
                            <input type="hidden" name="q" value={q} />
                            <input type="hidden" name="role" value={role} />
                            <input type="hidden" name="enabled" value={String(!has)} />
                            <Button type="submit" variant={has ? 'secondary' : 'ghost'}>
                              {has ? `${ROLE[role]} rolünü kaldır` : `${ROLE[role]} yap`}
                            </Button>
                          </form>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
                {!self ? (
                  u.is_banned ? (
                    <form
                      action={unbanUser}
                      className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3"
                    >
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="q" value={q} />
                      <Input
                        name="reason"
                        placeholder="Not (isteğe bağlı)"
                        className="max-w-sm"
                        aria-label="Not"
                      />
                      <Button type="submit" variant="secondary">
                        Yasağı kaldır
                      </Button>
                    </form>
                  ) : (
                    <form
                      action={banUser}
                      className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3"
                    >
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="q" value={q} />
                      <Input
                        name="reason"
                        placeholder="Yasaklama nedeni (zorunlu)"
                        className="max-w-sm"
                        aria-label="Neden"
                        required
                        minLength={3}
                      />
                      <select
                        name="days"
                        aria-label="Süre"
                        className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm"
                        defaultValue="7"
                      >
                        <option value="1">1 gün</option>
                        <option value="7">7 gün</option>
                        <option value="30">30 gün</option>
                        <option value="0">Süresiz</option>
                      </select>
                      <Button type="submit" variant="danger">
                        Yasakla
                      </Button>
                    </form>
                  )
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination
        total={total}
        limit={LIMIT}
        offset={offset}
        hrefFor={(o) => `/users?${new URLSearchParams({ q, offset: String(o) })}`}
      />
    </>
  );
}
