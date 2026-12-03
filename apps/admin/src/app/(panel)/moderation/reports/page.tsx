import type { Metadata } from 'next';
import Link from 'next/link';
import { DecisionCard, QueuePage, StatusTabs } from '@/components/moderation';
import { Badge } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime } from '@/lib/format';
import { trOf } from '@/lib/names';
import { createClient } from '@/lib/supabase/server';
import { handleReport } from '../actions';

export const metadata: Metadata = { title: 'Şikayetler' };
const TABS: [string, string][] = [
  ['open', 'Açık'],
  ['in_review', 'İnceleniyor'],
  ['resolved', 'Çözülen'],
  ['dismissed', 'Reddedilen'],
];
const REASONS: Record<string, string> = {
  wrong_info: 'Bilgiler yanlış',
  closed_permanently: 'Kalıcı olarak kapandı',
  spam: 'Spam / reklam',
  offensive: 'Uygunsuz içerik',
  copyright: 'Telif hakkı',
  other: 'Diğer',
};
const TARGETS: Record<string, string> = {
  place: 'Mekan',
  review: 'Yorum',
  photo: 'Fotoğraf',
  event: 'Etkinlik',
  profile: 'Profil',
  review_reply: 'İşletme yanıtı',
};

export default async function ReportsQueue({ searchParams }: PageProps<'/moderation/reports'>) {
  await requireStaff('reports.handle');
  const sp = await searchParams;
  const status = TABS.some(([k]) => k === sp.status) ? (sp.status as 'open') : 'open';
  const supabase = await createClient();
  const { data } = await supabase
    .from('reports')
    .select(
      'id, target_type, target_id, reason, details, status, created_at, resolution_note, reporter:profiles!reports_reporter_id_fkey(display_name)',
    )
    .eq('status', status)
    .order('created_at', { ascending: true })
    .limit(50);
  const rows = data ?? [];

  // Hedef özetleri (mekan adı, yorum metni)
  const placeIds = rows.filter((r) => r.target_type === 'place').map((r) => r.target_id);
  const reviewIds = rows.filter((r) => r.target_type === 'review').map((r) => r.target_id);
  const [places, reviews] = await Promise.all([
    placeIds.length
      ? supabase
          .from('places')
          .select('id, slug, place_translations(name, locale)')
          .in('id', placeIds)
      : Promise.resolve({
          data: [] as {
            id: string;
            slug: string;
            place_translations: { name: string; locale: string }[];
          }[],
        }),
    reviewIds.length
      ? supabase.from('reviews').select('id, body, place_id').in('id', reviewIds)
      : Promise.resolve({ data: [] as { id: string; body: string; place_id: string }[] }),
  ]);
  const placeMap = new Map((places.data ?? []).map((p) => [p.id, p]));
  const reviewMap = new Map((reviews.data ?? []).map((r) => [r.id, r]));

  return (
    <QueuePage
      title="Şikayetler"
      description='Kullanıcıların "Bilgi hatalı mı?" ve içerik bildirimleri'
      sp={sp}
      tabs={<StatusTabs base="/moderation/reports" current={status} items={TABS} />}
      empty={rows.length === 0}
    >
      {rows.map((r) => {
        const place = placeMap.get(r.target_id);
        const review = reviewMap.get(r.target_id);
        const open = r.status === 'open' || r.status === 'in_review';
        return (
          <DecisionCard
            key={r.id}
            id={r.id}
            action={handleReport}
            notePlaceholder="Çözüm notu (ör. saatler güncellendi)"
            decisions={
              open
                ? [
                    ...(r.status === 'open'
                      ? [{ value: 'in_review', label: 'İncelemeye al' }]
                      : []),
                    { value: 'resolved', label: 'Çözüldü', variant: 'primary' as const },
                    { value: 'dismissed', label: 'Reddet' },
                  ]
                : []
            }
          >
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone={r.status} />
              <span className="font-semibold">{REASONS[r.reason] ?? r.reason}</span>
              <span className="text-muted">
                · {TARGETS[r.target_type] ?? r.target_type} ·{' '}
                {r.reporter?.display_name ?? 'Silinmiş kullanıcı'} · {fmtDateTime(r.created_at)}
              </span>
            </div>
            {place ? (
              <Link href={`/places/${place.id}`} className="text-primary hover:underline">
                {trOf(place.place_translations, place.slug)} — mekanı düzenle
              </Link>
            ) : null}
            {review ? (
              <blockquote className="border-l-4 border-border pl-3 text-sm whitespace-pre-wrap">
                {review.body}
              </blockquote>
            ) : null}
            {r.details ? (
              <p className="whitespace-pre-wrap">{r.details}</p>
            ) : (
              <p className="text-sm text-muted">Ayrıntı yazılmamış.</p>
            )}
            {r.resolution_note ? (
              <p className="text-sm text-muted">Çözüm notu: {r.resolution_note}</p>
            ) : null}
          </DecisionCard>
        );
      })}
    </QueuePage>
  );
}
