import Link from 'next/link';
import { NAV } from '@/components/nav';
import { Card, PageHeader } from '@/components/ui';
import { can, requireStaff } from '@/lib/auth';
import { getCounts } from '@/lib/counts';

export default async function DashboardPage() {
  const staff = await requireStaff();
  const counts = await getCounts();
  const queues = NAV.flatMap((g) => g.items).filter(
    (i) => i.countKey && (!i.permission || can(staff, i.permission)),
  );
  const showPlaces = can(staff, 'places.manage');

  return (
    <>
      <PageHeader
        title={`Merhaba, ${staff.displayName}`}
        description="Bekleyen işler ve içerik durumu"
      />
      {queues.length > 0 ? (
        <section>
          <h2 className="mb-3 text-lg font-bold">Bekleyen işler</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {queues.map((q) => {
              const n = counts[q.countKey!] ?? 0;
              return (
                <Link key={q.href} href={q.href}>
                  <Card className={`transition hover:border-primary ${n > 0 ? '' : 'opacity-70'}`}>
                    <p className="text-sm text-muted">{q.label}</p>
                    <p className="mt-1 text-3xl font-bold">{n}</p>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
      {showPlaces ? (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold">İçerik</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="Yayındaki mekan"
              value={counts.places_published}
              href="/places?status=published"
            />
            <Stat
              label="Taslak / onay bekleyen"
              value={counts.places_draft}
              href="/places?status=draft"
            />
            <Stat
              label="Doğrulaması eskimiş (180 gün)"
              value={counts.places_unverified}
              hint="Bilgileri telefonla veya resmi kaynaktan teyit edin."
            />
            <Stat label="Yaklaşan etkinlik" value={counts.events_upcoming} href="/events" />
          </div>
          {counts.places_demo ? (
            <p className="mt-4 rounded-xl border border-accent bg-accent/10 px-4 py-3 text-sm">
              Veritabanında <strong>{counts.places_demo}</strong> demo mekan var. Demo içerik
              uygulamada &quot;Demo&quot; etiketiyle görünür ve canlı yayından önce silinmelidir.
            </p>
          ) : null}
        </section>
      ) : null}
    </>
  );
}

function Stat({
  label,
  value,
  href,
  hint,
}: {
  label: string;
  value?: number;
  href?: string;
  hint?: string;
}) {
  const body = (
    <Card className={href ? 'transition hover:border-primary' : ''}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value ?? 0}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
