import type { Metadata } from 'next';
import { DecisionCard, QueuePage } from '@/components/moderation';
import { LinkButton } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime } from '@/lib/format';
import { trOf } from '@/lib/names';
import { createClient } from '@/lib/supabase/server';
import { reviewSuggestion } from '../actions';

export const metadata: Metadata = { title: 'Mekan önerileri' };

export default async function SuggestionsQueue({
  searchParams,
}: PageProps<'/moderation/suggestions'>) {
  await requireStaff('suggestions.review');
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from('place_suggestions')
    .select(
      'id, name, address, note, created_at, business_id, submitter:profiles!place_suggestions_submitted_by_fkey(display_name), categories(slug, category_translations(name, locale)), districts(slug, district_translations(name, locale))',
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(50);
  const rows = data ?? [];
  return (
    <QueuePage
      title="Mekan önerileri"
      description="Kullanıcıların ve işletmelerin önerdiği yeni mekanlar. Önce mekanı oluşturup bilgileri doğrulayın, sonra öneriyi onaylayın."
      sp={sp}
      empty={rows.length === 0}
    >
      {rows.map((r) => (
        <DecisionCard
          key={r.id}
          id={r.id}
          action={reviewSuggestion}
          decisions={[
            { value: 'approved', label: 'Onayla (eklendi)', variant: 'primary' },
            { value: 'rejected', label: 'Reddet', variant: 'danger' },
          ]}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-lg font-semibold">{r.name}</p>
              <p className="text-sm text-muted">
                {r.categories
                  ? trOf(r.categories.category_translations, r.categories.slug)
                  : 'Kategori yok'}{' '}
                ·{' '}
                {r.districts
                  ? trOf(r.districts.district_translations, r.districts.slug)
                  : 'İlçe yok'}{' '}
                · {r.business_id ? 'İşletme başvurusu' : 'Kullanıcı önerisi'} ·{' '}
                {r.submitter?.display_name ?? '—'} · {fmtDateTime(r.created_at)}
              </p>
            </div>
            <LinkButton
              variant="secondary"
              href={`/places/new?${new URLSearchParams({ name: r.name, address: r.address ?? '' })}`}
            >
              Bu öneriden mekan oluştur
            </LinkButton>
          </div>
          {r.address ? <p className="text-sm">Adres: {r.address}</p> : null}
          {r.note ? <p className="whitespace-pre-wrap">{r.note}</p> : null}
        </DecisionCard>
      ))}
    </QueuePage>
  );
}
