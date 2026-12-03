import type { Metadata } from 'next';
import Link from 'next/link';
import { DecisionCard, QueuePage } from '@/components/moderation';
import { requireStaff } from '@/lib/auth';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { trOf } from '@/lib/names';
import { createClient } from '@/lib/supabase/server';
import { moderateCampaign } from '../actions';

export const metadata: Metadata = { title: 'Kampanya onayları' };

export default async function CampaignsQueue({ searchParams }: PageProps<'/moderation/campaigns'>) {
  await requireStaff('campaigns.moderate');
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from('campaigns')
    .select(
      'id, starts_at, ends_at, created_at, campaign_translations(title, body, locale), business_accounts(display_name), places(id, slug, place_translations(name, locale))',
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(30);
  const rows = data ?? [];
  return (
    <QueuePage
      title="Kampanyalar"
      description="İşletmelerin indirim ve duyuruları. Yanıltıcı veya mevzuata aykırı ifadeleri reddedin."
      sp={sp}
      empty={rows.length === 0}
    >
      {rows.map((r) => (
        <DecisionCard
          key={r.id}
          id={r.id}
          action={moderateCampaign}
          decisions={[
            { value: 'approve', label: 'Onayla', variant: 'primary' },
            { value: 'reject', label: 'Reddet', variant: 'danger' },
          ]}
        >
          <p className="text-sm text-muted">
            {r.places ? (
              <Link
                href={`/places/${r.places.id}`}
                className="font-semibold text-primary hover:underline"
              >
                {trOf(r.places.place_translations, r.places.slug)}
              </Link>
            ) : null}{' '}
            · {r.business_accounts?.display_name} · {fmtDate(r.starts_at)} – {fmtDate(r.ends_at)} ·
            gönderim {fmtDateTime(r.created_at)}
          </p>
          {r.campaign_translations.map((t) => (
            <div key={t.locale}>
              <p className="font-semibold">
                {t.title} <span className="text-xs text-muted">({t.locale.toUpperCase()})</span>
              </p>
              {t.body ? <p className="whitespace-pre-wrap text-sm">{t.body}</p> : null}
            </div>
          ))}
        </DecisionCard>
      ))}
    </QueuePage>
  );
}
