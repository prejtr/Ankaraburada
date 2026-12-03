import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusTabs } from '@/components/moderation';
import { Badge, EmptyState, LinkButton, Notice, PageHeader, Table } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { fmtDateTime } from '@/lib/format';
import { ctr, PLACEMENTS, SPONSOR_SCOPES } from '@/lib/promo-form';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Reklam ve sponsorluk' };

const label = (list: readonly (readonly [string, string])[], k: string) =>
  list.find(([key]) => key === k)?.[1] ?? k;

interface PromoRow {
  id: string;
  status: string;
  starts_at: string;
  ends_at: string;
  impressions: number;
  clicks: number;
  title?: string;
  advertiser_name?: string;
  placement_key?: string;
  place_name?: string;
  scope?: string;
  priority?: number;
}

export default async function AdsPage({ searchParams }: PageProps<'/ads'>) {
  await requireStaff('ads.manage');
  const sp = await searchParams;
  const tab = sp.tab === 'sponsored' ? 'sponsored' : 'ads';
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_list_promotions', {
    p_kind: tab === 'ads' ? 'advertisement' : 'sponsored_place',
  });
  const rows = (data ?? []) as unknown as PromoRow[];
  const base = tab === 'ads' ? '/ads' : '/ads/sponsorships';

  return (
    <>
      <PageHeader
        title="Reklam ve sponsorluk"
        description="Doğrudan satılan reklamlar ve sponsorlu mekanlar. Ödeme entegrasyonu henüz yok; satış ve faturalama panel dışında yürütülür."
        actions={
          <LinkButton href={`${base}/new`}>
            {tab === 'ads' ? 'Yeni reklam' : 'Yeni sponsorluk'}
          </LinkButton>
        }
      />
      <StatusTabs
        base="/ads"
        param="tab"
        current={tab}
        items={[
          ['ads', 'Reklamlar'],
          ['sponsored', 'Sponsorlu mekanlar'],
        ]}
      />
      {typeof sp.error === 'string' ? <Notice tone="error">{sp.error}</Notice> : null}
      {error ? (
        <EmptyState title="Liste yüklenemedi" message={errorMessage(error)} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={tab === 'ads' ? 'Reklam yok' : 'Sponsorlu mekan yok'}
          message="Uygulamada reklam alanları boşken hiçbir şey gösterilmez."
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>{tab === 'ads' ? 'Reklam' : 'Mekan'}</th>
              <th>{tab === 'ads' ? 'Yerleşim' : 'Alan'}</th>
              <th>Tarih</th>
              <th className="text-right">Gösterim</th>
              <th className="text-right">Tıklama</th>
              <th className="text-right">Oran</th>
              <th>Durum</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`${base}/${r.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {tab === 'ads' ? r.title || '(başlıksız)' : r.place_name}
                  </Link>
                  {tab === 'ads' ? (
                    <div className="text-xs text-muted">{r.advertiser_name}</div>
                  ) : null}
                </td>
                <td className="text-muted">
                  {tab === 'ads'
                    ? label(PLACEMENTS, r.placement_key ?? '')
                    : label(SPONSOR_SCOPES, r.scope ?? '')}
                </td>
                <td className="text-xs text-muted">
                  {fmtDateTime(r.starts_at)}
                  <br />
                  {fmtDateTime(r.ends_at)}
                </td>
                <td className="text-right tabular-nums">{r.impressions.toLocaleString('tr-TR')}</td>
                <td className="text-right tabular-nums">{r.clicks.toLocaleString('tr-TR')}</td>
                <td className="text-right tabular-nums">{ctr(r.impressions, r.clicks)}</td>
                <td>
                  <Badge tone={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
