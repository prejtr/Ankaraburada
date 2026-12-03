import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  LinkButton,
  PageHeader,
  Pagination,
  Table,
} from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { fmtDateTime } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Etkinlikler' };
const LIMIT = 50;

export default async function EventsPage({ searchParams }: PageProps<'/events'>) {
  await requireStaff('events.manage');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const offset = Math.max(0, Number(sp.offset) || 0);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_list_events', {
    p_query: q || undefined,
    p_limit: LIMIT,
    p_offset: offset,
  });
  const rows = data ?? [];
  const total = Number(rows[0]?.total_count ?? 0);
  // eslint-disable-next-line react-hooks/purity -- sunucu bileşeni, istek anındaki zaman
  const now = Date.now();
  return (
    <>
      <PageHeader
        title="Etkinlikler"
        actions={<LinkButton href="/events/new">Yeni etkinlik</LinkButton>}
      />
      <form className="mb-4 flex gap-2" role="search">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Başlıkla ara"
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
        <EmptyState title="Etkinlik yok" />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Başlık</th>
              <th>Başlangıç</th>
              <th>Durum</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const past = new Date(r.ends_at ?? r.starts_at).getTime() < now;
              return (
                <tr key={r.id} className={past ? 'opacity-60' : ''}>
                  <td>
                    <Link
                      href={`/events/${r.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {r.title}
                    </Link>
                    <div className="text-xs text-muted">/{r.slug}</div>
                  </td>
                  <td className="text-muted">
                    {fmtDateTime(r.starts_at)}
                    {past ? ' · geçmiş' : ''}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <Badge tone={r.status} />
                      {r.is_demo ? <Badge tone="demo">Demo</Badge> : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <Pagination
        total={total}
        limit={LIMIT}
        offset={offset}
        hrefFor={(o) => `/events?${new URLSearchParams({ q, offset: String(o) })}`}
      />
    </>
  );
}
