import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CampaignForm } from '@/components/campaign-form';
import { Badge, PageHeader } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { businessPlaceOptions } from '@/lib/campaigns';
import { toLocalInput } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Kampanya' };

export default async function CampaignPage({ params }: PageProps<'/campaigns/[id]'>) {
  const { business } = await requireBusiness();
  const { id } = await params;
  const db = await createClient();
  const { data: c } = await db
    .from('campaigns')
    .select('id, place_id, status, starts_at, ends_at, campaign_translations(locale, title, body)')
    .eq('id', id)
    .eq('business_id', business.id)
    .maybeSingle();
  if (!c) notFound();
  const t = (loc: string) => c.campaign_translations.find((x) => x.locale === loc);
  const places = await businessPlaceOptions(business.id);
  return (
    <>
      <PageHeader title={t('tr')?.title ?? 'Kampanya'} description={<Badge tone={c.status} />} />
      <CampaignForm
        places={places}
        initial={{
          id: c.id,
          place_id: c.place_id,
          starts_at: toLocalInput(c.starts_at),
          ends_at: toLocalInput(c.ends_at),
          tr: t('tr'),
          en: t('en'),
        }}
      />
    </>
  );
}
