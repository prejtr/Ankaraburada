import type { Metadata } from 'next';
import Link from 'next/link';
import { DecisionCard, QueuePage, StatusTabs } from '@/components/moderation';
import { Badge } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime } from '@/lib/format';
import { trOf } from '@/lib/names';
import { createClient } from '@/lib/supabase/server';
import { moderateReview } from '../actions';

export const metadata: Metadata = { title: 'Yorum moderasyonu' };
const TABS: [string, string][] = [
  ['pending', 'İncelemede'],
  ['published', 'Yayında'],
  ['hidden', 'Gizlenen'],
  ['removed', 'Kaldırılan'],
];
const REASONS: Record<string, string> = {
  'auto:link': 'Otomatik: bağlantı/iletişim bilgisi içeriyor',
  'auto:blocked_term': 'Otomatik: yasaklı ifade içeriyor',
};

export default async function ReviewsQueue({ searchParams }: PageProps<'/moderation/reviews'>) {
  await requireStaff('reviews.moderate');
  const sp = await searchParams;
  const status = TABS.some(([k]) => k === sp.status) ? (sp.status as 'pending') : 'pending';
  const supabase = await createClient();
  const { data } = await supabase
    .from('reviews')
    .select(
      'id, rating, body, status, moderation_reason, created_at, profiles(display_name), places(id, slug, place_translations(name, locale))',
    )
    .eq('status', status)
    .order('created_at', { ascending: status === 'pending' })
    .limit(50);
  const rows = data ?? [];
  return (
    <QueuePage
      title="Yorumlar"
      description="Bağlantı veya yasaklı ifade içeren yorumlar otomatik olarak incelemeye düşer. Diğerleri anında yayımlanır; şikayetle buraya gelebilir."
      sp={sp}
      tabs={<StatusTabs base="/moderation/reviews" current={status} items={TABS} />}
      empty={rows.length === 0}
    >
      {rows.map((r) => (
        <DecisionCard
          key={r.id}
          id={r.id}
          action={moderateReview}
          decisions={[
            ...(r.status !== 'published'
              ? [{ value: 'published', label: 'Yayımla', variant: 'primary' as const }]
              : []),
            ...(r.status !== 'hidden' ? [{ value: 'hidden', label: 'Gizle' }] : []),
            ...(r.status !== 'removed'
              ? [{ value: 'removed', label: 'Kaldır', variant: 'danger' as const }]
              : []),
          ]}
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">
              {r.profiles?.display_name ?? 'Silinmiş kullanıcı'}
            </span>
            <span aria-label={`${r.rating} yıldız`}>
              {'★'.repeat(r.rating)}
              {'☆'.repeat(5 - r.rating)}
            </span>
            <span className="text-muted">· {fmtDateTime(r.created_at)} ·</span>
            {r.places ? (
              <Link href={`/places/${r.places.id}`} className="text-primary hover:underline">
                {trOf(r.places.place_translations, r.places.slug)}
              </Link>
            ) : null}
            <Badge tone={r.status} />
          </div>
          <p className="whitespace-pre-wrap">{r.body}</p>
          {r.moderation_reason ? (
            <p className="text-sm text-muted">
              Neden: {REASONS[r.moderation_reason] ?? r.moderation_reason}
            </p>
          ) : null}
        </DecisionCard>
      ))}
    </QueuePage>
  );
}
