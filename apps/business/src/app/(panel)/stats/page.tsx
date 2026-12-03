import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, Notice, PageHeader, Table } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'İstatistikler' };

const METRICS = [
  ['views', 'Görüntülenme'],
  ['favorites', 'Favoriye ekleme'],
  ['direction_clicks', 'Yol tarifi'],
  ['phone_clicks', 'Arama'],
  ['website_clicks', 'Web sitesi'],
] as const;

interface PromoRow {
  id: string;
  title?: string;
  place_name?: string;
  status: string;
  starts_at: string;
  ends_at: string;
  impressions: number;
  clicks: number;
}

const ctr = (i: number, c: number) =>
  i ? `%${((c / i) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}` : '—';

export default async function StatsPage({ searchParams }: PageProps<'/stats'>) {
  const { business } = await requireBusiness('manager');
  const sp = await searchParams;
  const days = sp.days === '7' ? 7 : sp.days === '90' ? 90 : 30;
  const dash = await getDashboard(business.id);
  const places = dash?.places ?? [];
  const totals = {
    ratingCount: places.reduce((n, p) => n + p.rating_count, 0),
    favorites: places.reduce((n, p) => n + p.favorite_count, 0),
  };

  let rows: {
    day: string;
    views: number;
    favorites: number;
    direction_clicks: number;
    phone_clicks: number;
    website_clicks: number;
  }[] = [];
  let locked = false;
  if (dash?.features.analytics) {
    const db = await createClient();
    const { data } = await db.rpc('business_stats', { p_business: business.id, p_days: days });
    rows = data ?? [];
  } else locked = true;
  const promoRes = await (
    await createClient()
  ).rpc('business_promotions', {
    p_business: business.id,
  });
  const promos = (promoRes.data ?? { advertisements: [], sponsorships: [] }) as unknown as {
    advertisements: PromoRow[];
    sponsorships: PromoRow[];
  };
  const promoRows = [
    ...promos.sponsorships.map((r) => ({ ...r, kind: 'Sponsorlu mekan', name: r.place_name })),
    ...promos.advertisements.map((r) => ({ ...r, kind: 'Reklam', name: r.title })),
  ];
  const sum = (k: (typeof METRICS)[number][0]) => rows.reduce((n, r) => n + Number(r[k]), 0);
  const max = Math.max(1, ...rows.map((r) => Number(r.views)));

  return (
    <>
      <PageHeader title="İstatistikler" description="Mekanlarınızın uygulamadaki ilgisi" />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-muted">Mekan</p>
          <p className="text-3xl font-bold">{places.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Toplam yorum</p>
          <p className="text-3xl font-bold">{totals.ratingCount}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Favorilerde</p>
          <p className="text-3xl font-bold">{totals.favorites}</p>
        </Card>
      </div>

      {promoRows.length > 0 ? (
        <div className="mb-6">
          <h2 className="mb-3 text-lg font-bold">Reklam ve sponsorluk sonuçları</h2>
          <Table>
            <thead>
              <tr>
                <th>Tür</th>
                <th>Ad</th>
                <th>Tarih</th>
                <th className="text-right">Gösterim</th>
                <th className="text-right">Tıklama</th>
                <th className="text-right">Oran</th>
                <th>Durum</th>
              </tr>
            </thead>
            <tbody>
              {promoRows.map((r) => (
                <tr key={r.id}>
                  <td className="text-muted">{r.kind}</td>
                  <td className="font-semibold">{r.name}</td>
                  <td className="text-xs text-muted">
                    {fmtDate(r.starts_at)} – {fmtDate(r.ends_at)}
                  </td>
                  <td className="text-right tabular-nums">{r.impressions}</td>
                  <td className="text-right tabular-nums">{r.clicks}</td>
                  <td className="text-right tabular-nums">{ctr(r.impressions, r.clicks)}</td>
                  <td>
                    <Badge tone={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      ) : null}

      {locked ? (
        <Notice tone="info">
          Günlük görüntülenme, yol tarifi ve arama tıklamaları ayrıntılı istatistik içeren
          paketlerde sunulacak.
        </Notice>
      ) : (
        <>
          <div className="mb-4 flex gap-2">
            {[7, 30, 90].map((d) => (
              <Link
                key={d}
                href={`/stats?days=${d}`}
                aria-current={d === days ? 'page' : undefined}
                className={`rounded-full px-3 py-1 text-sm ${d === days ? 'bg-primary text-primary-foreground' : 'border border-border'}`}
              >
                Son {d} gün
              </Link>
            ))}
          </div>
          <Notice tone="info">
            Görüntülenmeler aynı cihazdan 30 dakikada bir, tıklamalar dakikada bir sayılır. Kişisel
            veri tutulmaz; değerler yaklaşıktır.
          </Notice>
          <div className="my-4 grid gap-4 sm:grid-cols-5">
            {METRICS.map(([k, label]) => (
              <Card key={k}>
                <p className="text-sm text-muted">{label}</p>
                <p className="text-2xl font-bold">{sum(k)}</p>
              </Card>
            ))}
          </div>
          <Card>
            <h2 className="mb-3 font-bold">Günlük görüntülenme</h2>
            <div
              className="flex h-32 items-end gap-px"
              role="img"
              aria-label="Günlük görüntülenme grafiği"
            >
              {rows.map((r) => (
                <div
                  key={r.day}
                  title={`${r.day}: ${r.views}`}
                  className="flex-1 rounded-t bg-primary/70"
                  style={{ height: `${(Number(r.views) / max) * 100}%`, minHeight: 1 }}
                />
              ))}
            </div>
          </Card>
          <div className="mt-4">
            <Table>
              <thead>
                <tr>
                  <th>Gün</th>
                  {METRICS.map(([k, label]) => (
                    <th key={k}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((r) => (
                  <tr key={r.day}>
                    <td className="whitespace-nowrap">{r.day}</td>
                    {METRICS.map(([k]) => (
                      <td key={k}>{r[k]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );
}
