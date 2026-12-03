import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PromoStats } from '@/components/promo-stats';
import { Badge, Notice, PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { toLocalInput } from '@/lib/format';
import { getPromoOptions } from '@/lib/promo-options';
import { createClient } from '@/lib/supabase/server';
import { getTaxonomy } from '@/lib/taxonomy';
import { SponsorForm, type SponsorEditorData } from '../../sponsor-form';

export const metadata: Metadata = { title: 'Sponsorluğu düzenle' };

export default async function EditSponsorshipPage({
  params,
  searchParams,
}: PageProps<'/ads/sponsorships/[id]'>) {
  await requireStaff('ads.manage');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data }, tax, opts] = await Promise.all([
    supabase.rpc('admin_promotion_editor', { p_kind: 'sponsored_place', p_id: id }),
    getTaxonomy(),
    getPromoOptions(),
  ]);
  if (!data) notFound();
  const s = data as unknown as SponsorEditorData & { starts_at: string; ends_at: string };
  const name = opts.places.find((p) => p.slug === s.place_slug)?.name ?? s.place_slug;
  return (
    <>
      <PageHeader title={name ?? 'Sponsorluk'} description={<Badge tone={s.status ?? 'draft'} />} />
      {sp.saved ? (
        <div className="mb-6">
          <Notice tone="success">Kaydedildi.</Notice>
        </div>
      ) : null}
      <div className="mb-6">
        <PromoStats kind="sponsored_place" id={id} />
      </div>
      <SponsorForm
        initial={{
          ...s,
          starts_local: toLocalInput(s.starts_at),
          ends_local: toLocalInput(s.ends_at),
        }}
        places={opts.places}
        categories={tax.categories}
        districts={tax.districts}
      />
    </>
  );
}
