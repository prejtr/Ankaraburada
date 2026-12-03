import type { Metadata } from 'next';
import { Badge, Button, EmptyState, PageHeader, Pagination, Select, Table } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime, modActionLabel } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'İşlem kayıtları' };
const LIMIT = 50;
const ACTION_TONE: Record<string, string> = {
  INSERT: 'published',
  UPDATE: 'pending',
  DELETE: 'rejected',
};

/** Değişen alanları kısa bir özet olarak gösterir. */
function diff(oldData: unknown, newData: unknown) {
  const o = (oldData ?? {}) as Record<string, unknown>;
  const n = (newData ?? {}) as Record<string, unknown>;
  const keys = Object.keys({ ...o, ...n }).filter(
    (k) =>
      !['updated_at', 'search_text'].includes(k) && JSON.stringify(o[k]) !== JSON.stringify(n[k]),
  );
  return keys.slice(0, 8).join(', ') + (keys.length > 8 ? ` +${keys.length - 8}` : '');
}

export default async function AuditPage({ searchParams }: PageProps<'/audit'>) {
  await requireStaff('roles.manage');
  const sp = await searchParams;
  const tab = sp.tab === 'moderation' ? 'moderation' : 'audit';
  const table = typeof sp.table === 'string' ? sp.table : '';
  const offset = Math.max(0, Number(sp.offset) || 0);
  const supabase = await createClient();

  const tabs = (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {(
        [
          ['audit', 'Veri değişiklikleri'],
          ['moderation', 'Moderasyon kararları'],
        ] as const
      ).map(([k, l]) => (
        <a
          key={k}
          href={`/audit?tab=${k}`}
          className={`rounded-full border px-3 py-1 text-sm ${tab === k ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface'}`}
        >
          {l}
        </a>
      ))}
    </div>
  );

  if (tab === 'moderation') {
    const { data, count } = await supabase
      .from('moderation_logs')
      .select('id, action, target_type, target_id, reason, created_at, profiles(display_name)', {
        count: 'exact',
      })
      .order('created_at', { ascending: false })
      .range(offset, offset + LIMIT - 1);
    const rows = data ?? [];
    return (
      <>
        <PageHeader title="İşlem kayıtları" description="Kayıtlar değiştirilemez ve silinemez." />
        {tabs}
        {rows.length === 0 ? (
          <EmptyState title="Kayıt yok" />
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Zaman</th>
                <th>Kişi</th>
                <th>İşlem</th>
                <th>Hedef</th>
                <th>Not</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap text-muted">{fmtDateTime(r.created_at)}</td>
                  <td>{r.profiles?.display_name ?? 'Sistem / silinmiş'}</td>
                  <td title={r.action}>{modActionLabel(r.action)}</td>
                  <td className="font-mono text-xs">
                    {r.target_type}:{r.target_id.slice(0, 8)}
                  </td>
                  <td className="text-muted">{r.reason ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination
          total={count ?? 0}
          limit={LIMIT}
          offset={offset}
          hrefFor={(o) => `/audit?tab=moderation&offset=${o}`}
        />
      </>
    );
  }

  let query = supabase
    .from('audit_logs')
    .select(
      'id, table_name, record_id, action, old_data, new_data, created_at, profiles(display_name)',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + LIMIT - 1);
  if (table) query = query.eq('table_name', table);
  const { data, count } = await query;
  const rows = data ?? [];
  const TABLES = [
    'places',
    'place_translations',
    'events',
    'user_roles',
    'user_bans',
    'business_claims',
    'campaigns',
    'sponsored_places',
    'advertisements',
  ];

  return (
    <>
      <PageHeader
        title="İşlem kayıtları"
        description="Yönetimsel tüm yazma işlemleri otomatik kaydedilir. Kayıtlar değiştirilemez ve silinemez."
      />
      {tabs}
      <form className="mb-4 flex gap-2">
        <input type="hidden" name="tab" value="audit" />
        <Select name="table" defaultValue={table} className="max-w-64" aria-label="Tablo">
          <option value="">Tüm tablolar</option>
          {TABLES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          Filtrele
        </Button>
      </form>
      {rows.length === 0 ? (
        <EmptyState title="Kayıt yok" />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Zaman</th>
              <th>Kişi</th>
              <th>İşlem</th>
              <th>Tablo / kayıt</th>
              <th>Değişen alanlar</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap text-muted">{fmtDateTime(r.created_at)}</td>
                <td>{r.profiles?.display_name ?? 'Sistem / silinmiş'}</td>
                <td>
                  <Badge tone={ACTION_TONE[r.action] ?? 'draft'}>{r.action}</Badge>
                </td>
                <td className="font-mono text-xs">
                  {r.table_name}
                  {r.record_id ? `:${r.record_id.slice(0, 8)}` : ''}
                </td>
                <td className="text-xs text-muted">
                  {r.action === 'UPDATE' ? diff(r.old_data, r.new_data) : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination
        total={count ?? 0}
        limit={LIMIT}
        offset={offset}
        hrefFor={(o) => `/audit?${new URLSearchParams({ tab: 'audit', table, offset: String(o) })}`}
      />
    </>
  );
}
