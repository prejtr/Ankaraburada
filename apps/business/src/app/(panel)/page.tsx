import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, LinkButton, Notice, PageHeader } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { fmtDate } from '@/lib/format';
import { PLAN_NAMES } from '@/lib/plans';

export const metadata: Metadata = { title: 'Özet' };

export default async function DashboardPage({ searchParams }: PageProps<'/'>) {
  const { business } = await requireBusiness();
  const { error } = await searchParams;
  const dash = await getDashboard(business.id);
  if (!dash) return <Notice tone="error">Özet yüklenemedi.</Notice>;
  const c = dash.counts;

  const todo = [
    { n: c.unreplied_reviews, label: 'yanıt bekleyen yorum', href: '/reviews?filter=unreplied' },
    { n: c.pending_edit_requests, label: 'onay bekleyen düzenleme talebi', href: '/places' },
    { n: c.pending_photos, label: 'onay bekleyen fotoğraf', href: '/places' },
    { n: c.campaigns_pending, label: 'onay bekleyen kampanya', href: '/campaigns' },
    { n: c.pending_claims, label: 'sonuçlanmamış sahiplik başvurusu', href: '/claims' },
  ].filter((t) => t.n > 0);

  return (
    <>
      <PageHeader title={dash.business.display_name} description="İşletmenizin genel durumu" />
      {typeof error === 'string' ? (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}

      {dash.places.length === 0 ? (
        <Card className="mb-6">
          <h2 className="text-lg font-bold">Henüz bağlı mekanınız yok</h2>
          <p className="mt-1 text-sm text-muted">
            Mekanınızı bulun ve sahiplik başvurusu yapın. Ekibimiz başvuruyu belge veya telefonla
            doğruladıktan sonra mekan bu panele eklenir.
          </p>
          {business.role === 'owner' ? (
            <LinkButton href="/claims" className="mt-4">
              Sahiplik başvurusu yap
            </LinkButton>
          ) : (
            <p className="mt-3 text-sm">Başvuruyu işletme sahibi yapabilir.</p>
          )}
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <h2 className="mb-3 font-bold">Yapılacaklar</h2>
            {todo.length === 0 ? (
              <p className="text-sm text-muted">Bekleyen işiniz yok.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {todo.map((t) => (
                  <li key={t.href + t.label}>
                    <Link href={t.href} className="flex items-center gap-3 hover:underline">
                      <span className="inline-flex min-w-8 justify-center rounded-full bg-accent/30 px-2 py-0.5 text-sm font-bold">
                        {t.n}
                      </span>
                      {t.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {dash.places.length > 0 ? (
            <Card>
              <h2 className="mb-3 font-bold">Mekanlarım</h2>
              <ul className="divide-y divide-border">
                {dash.places.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link href={`/places/${p.id}`} className="font-semibold hover:underline">
                        {p.name}
                      </Link>
                      <p className="text-sm text-muted">
                        ★ {Number(p.rating_avg).toFixed(1)} ({p.rating_count} yorum) ·{' '}
                        {p.favorite_count} favori · Son doğrulama {fmtDate(p.last_verified_at)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {p.is_demo ? <Badge tone="demo">Demo</Badge> : null}
                      {p.pending_edit ? <Badge tone="pending">Talep onayda</Badge> : null}
                      <Badge tone={p.status} />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <h2 className="font-bold">Paket</h2>
            <p className="mt-2 text-2xl font-bold">
              {dash.subscription?.plan_name ?? PLAN_NAMES.free}
            </p>
            {dash.subscription ? (
              <p className="text-sm text-muted">
                Dönem sonu: {fmtDate(dash.subscription.current_period_end)}
              </p>
            ) : (
              <p className="text-sm text-muted">Ücretli paketler yakında.</p>
            )}
            {business.role !== 'editor' ? (
              <Link href="/plan" className="mt-3 inline-block text-sm text-primary hover:underline">
                Paket ayrıntıları
              </Link>
            ) : null}
          </Card>
          <Card>
            <h2 className="font-bold">Kampanyalar</h2>
            <p className="mt-2 text-sm">
              {c.campaigns_active} aktif · {c.campaigns_pending} onay bekliyor
            </p>
          </Card>
          {!dash.business.verified_at ? (
            <Notice tone="info">
              İşletme hesabınız henüz doğrulanmadı. Sahiplik başvurunuz onaylandığında doğrulanmış
              sayılır.
            </Notice>
          ) : null}
        </div>
      </div>
    </>
  );
}
