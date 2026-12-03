import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, EmptyState, LinkButton, PageHeader, Table } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { fmtDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Mekanlarım' };

export default async function PlacesPage() {
  const { business } = await requireBusiness();
  const dash = await getDashboard(business.id);
  const places = dash?.places ?? [];
  return (
    <>
      <PageHeader
        title="Mekanlarım"
        description="İletişim ve saatleri hemen güncelleyebilirsiniz; ad, adres, konum ve açıklama değişiklikleri onaydan geçer."
        actions={
          business.role === 'owner' ? (
            <LinkButton href="/claims" variant="secondary">
              Mekan ekle (sahiplik başvurusu)
            </LinkButton>
          ) : null
        }
      />
      {places.length === 0 ? (
        <EmptyState
          title="Bağlı mekan yok"
          message="Sahiplik başvurunuz onaylandığında mekan burada görünür."
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Mekan</th>
              <th>Durum</th>
              <th>Puan</th>
              <th>Favori</th>
              <th>Son doğrulama</th>
            </tr>
          </thead>
          <tbody>
            {places.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/places/${p.id}`} className="font-semibold hover:underline">
                    {p.name}
                  </Link>
                  {p.pending_edit ? (
                    <span className="ml-2">
                      <Badge tone="pending">Talep onayda</Badge>
                    </span>
                  ) : null}
                </td>
                <td>
                  <Badge tone={p.status} /> {p.is_demo ? <Badge tone="demo">Demo</Badge> : null}
                </td>
                <td>
                  ★ {Number(p.rating_avg).toFixed(1)}{' '}
                  <span className="text-muted">({p.rating_count})</span>
                </td>
                <td>{p.favorite_count}</td>
                <td className="text-muted">{fmtDate(p.last_verified_at)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
