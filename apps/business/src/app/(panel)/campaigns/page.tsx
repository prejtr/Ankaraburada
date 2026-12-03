import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Button, EmptyState, LinkButton, Notice, PageHeader, Table } from '@/components/ui';
import { atLeast, requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { fmtDateTime } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { changeCampaignStatus } from './actions';

export const metadata: Metadata = { title: 'Kampanyalar' };

export default async function CampaignsPage({ searchParams }: PageProps<'/campaigns'>) {
  const { business } = await requireBusiness();
  const sp = await searchParams;
  const db = await createClient();
  const [{ data }, dash] = await Promise.all([
    db
      .from('campaigns')
      .select(
        'id, status, starts_at, ends_at, created_at, campaign_translations(title, locale), places(slug, place_translations(name, locale))',
      )
      .eq('business_id', business.id)
      .order('created_at', { ascending: false }),
    getDashboard(business.id),
  ]);
  const quota = dash?.features.campaigns_per_month ?? 0;
  const hasPlaces = (dash?.places.length ?? 0) > 0;

  return (
    <>
      <PageHeader
        title="Kampanyalar"
        description="İndirim, etkinlik veya duyurularınızı mekan sayfanızda gösterin. Her kampanya yayından önce incelenir."
        actions={
          quota > 0 && hasPlaces ? (
            <LinkButton href="/campaigns/new">Yeni kampanya</LinkButton>
          ) : null
        }
      />
      {sp.saved ? (
        <div className="mb-4">
          <Notice tone="success">Kampanya kaydedildi ve onaya gönderildi.</Notice>
        </div>
      ) : null}
      {sp.updated ? (
        <div className="mb-4">
          <Notice tone="success">Kampanya durumu güncellendi.</Notice>
        </div>
      ) : null}
      {typeof sp.error === 'string' ? (
        <div className="mb-4">
          <Notice tone="error">{sp.error}</Notice>
        </div>
      ) : null}
      {quota === 0 ? (
        <div className="mb-4">
          <Notice tone="info">
            Paketiniz kampanya içermiyor. Kampanya hakkı olan ücretli paketler yakında sunulacak.
          </Notice>
        </div>
      ) : (
        <p className="mb-4 text-sm text-muted">Paketinizde ayda {quota} kampanya hakkı var.</p>
      )}

      {!data || data.length === 0 ? (
        <EmptyState title="Henüz kampanya yok" />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Kampanya</th>
              <th>Mekan</th>
              <th>Tarihler</th>
              <th>Durum</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((c) => {
              const title = c.campaign_translations.find((t) => t.locale === 'tr')?.title ?? '—';
              const place =
                c.places?.place_translations.find((t) => t.locale === 'tr')?.name ??
                c.places?.slug ??
                '';
              const expired = isPast(c.ends_at);
              const editable = !['ended', 'rejected'].includes(c.status) && !expired;
              return (
                <tr key={c.id}>
                  <td className="font-semibold">
                    {editable ? (
                      <Link href={`/campaigns/${c.id}`} className="hover:underline">
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                  </td>
                  <td>{place}</td>
                  <td className="whitespace-nowrap text-sm text-muted">
                    {fmtDateTime(c.starts_at)} – {fmtDateTime(c.ends_at)}
                  </td>
                  <td>
                    <Badge tone={expired && c.status === 'active' ? 'ended' : c.status} />
                  </td>
                  <td>
                    <div className="flex gap-2">
                      {c.status === 'active' && !expired ? (
                        <StatusButton id={c.id} op="pause" label="Duraklat" />
                      ) : null}
                      {c.status === 'paused' ? (
                        <StatusButton id={c.id} op="resume" label="Devam ettir" />
                      ) : null}
                      {atLeast(business.role, 'manager') &&
                      ['active', 'paused', 'pending'].includes(c.status) &&
                      !expired ? (
                        <StatusButton id={c.id} op="end" label="Bitir" />
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}

/** Sunucuda istek anına göre hesaplanır (sayfa her istekte dinamik çalışır). */
function isPast(iso: string) {
  return new Date(iso).getTime() < Date.now();
}

function StatusButton({ id, op, label }: { id: string; op: string; label: string }) {
  return (
    <form action={changeCampaignStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <Button type="submit" variant="secondary" className="min-h-8 px-3">
        {label}
      </Button>
    </form>
  );
}
