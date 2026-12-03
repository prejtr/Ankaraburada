import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Badge,
  EmptyState,
  Input,
  LinkButton,
  PageHeader,
  Pagination,
  Select,
  Table,
  Button,
} from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { fmtDate } from '@/lib/format';
import { CONTENT_STATUSES } from '@/lib/place-form';
import { createClient } from '@/lib/supabase/server';
import { getTaxonomy } from '@/lib/taxonomy';
import type { Database } from '@ab/db-types';

export const metadata: Metadata = { title: 'Mekanlar' };
const LIMIT = 50;
type Status = Database['public']['Enums']['content_status'];

export default async function PlacesPage({ searchParams }: PageProps<'/places'>) {
  await requireStaff('places.manage');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const status = typeof sp.status === 'string' && sp.status ? (sp.status as Status) : undefined;
  const offset = Math.max(0, Number(sp.offset) || 0);
  const supabase = await createClient();
  const [{ data, error }, tax] = await Promise.all([
    supabase.rpc('admin_list_places', {
      p_query: q || undefined,
      p_status: status,
      p_limit: LIMIT,
      p_offset: offset,
    }),
    getTaxonomy(),
  ]);
  const rows = data ?? [];
  const total = Number(rows[0]?.total_count ?? 0);
  const href = (o: number) =>
    `/places?${new URLSearchParams({ q, status: status ?? '', offset: String(o) })}`;

  return (
    <>
      <PageHeader
        title="Mekanlar"
        description="Mekan bilgileri, çeviriler, saatler ve yayın durumu"
        actions={<LinkButton href="/places/new">Yeni mekan</LinkButton>}
      />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Ad veya kısa ad ile ara"
          className="max-w-sm"
          aria-label="Ara"
        />
        <Select name="status" defaultValue={status ?? ''} className="max-w-48" aria-label="Durum">
          <option value="">Tüm durumlar</option>
          {CONTENT_STATUSES.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
          <option value="rejected">Reddedildi</option>
        </Select>
        <Button type="submit" variant="secondary">
          Filtrele
        </Button>
      </form>
      {error ? (
        <EmptyState title="Liste yüklenemedi" message={errorMessage(error)} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Mekan bulunamadı"
          message="Aramayı değiştirin veya yeni mekan ekleyin."
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Ad</th>
              <th>Kategori · İlçe</th>
              <th>Durum</th>
              <th>Son doğrulama</th>
              <th>Güncellendi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`/places/${r.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {r.name}
                  </Link>
                  <div className="text-xs text-muted">/{r.slug}</div>
                </td>
                <td className="text-muted">
                  {tax.categoryName.get(r.primary_category_id) ?? '—'} ·{' '}
                  {tax.districtName.get(r.district_id) ?? '—'}
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={r.status} />
                    {r.is_demo ? <Badge tone="demo">Demo</Badge> : null}
                    {r.business_id ? <Badge tone="draft">İşletmeli</Badge> : null}
                  </div>
                </td>
                <td className="text-muted">{fmtDate(r.last_verified_at)}</td>
                <td className="text-muted">{fmtDate(r.updated_at)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination total={total} limit={LIMIT} offset={offset} hrefFor={href} />
    </>
  );
}
