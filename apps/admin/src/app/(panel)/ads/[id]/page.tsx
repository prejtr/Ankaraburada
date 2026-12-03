import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PromoStats } from '@/components/promo-stats';
import { Badge, Notice, PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { toLocalInput } from '@/lib/format';
import { getPromoOptions } from '@/lib/promo-options';
import { publicUrl } from '@/lib/storage';
import { createClient } from '@/lib/supabase/server';
import { getTaxonomy } from '@/lib/taxonomy';
import { AdForm, type AdEditorData } from '../ad-form';

export const metadata: Metadata = { title: 'Reklamı düzenle' };

export default async function EditAdPage({ params, searchParams }: PageProps<'/ads/[id]'>) {
  await requireStaff('ads.manage');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data }, tax, opts] = await Promise.all([
    supabase.rpc('admin_promotion_editor', { p_kind: 'advertisement', p_id: id }),
    getTaxonomy(),
    getPromoOptions(),
  ]);
  if (!data) notFound();
  const a = data as unknown as AdEditorData & { starts_at: string; ends_at: string };
  return (
    <>
      <PageHeader
        title={a.translations?.tr?.title ?? 'Reklam'}
        description={<Badge tone={a.status ?? 'draft'} />}
      />
      {sp.saved ? (
        <div className="mb-6">
          <Notice tone="success">Kaydedildi.</Notice>
        </div>
      ) : null}
      <div className="mb-6">
        <PromoStats kind="advertisement" id={id} />
      </div>
      <AdForm
        initial={{
          ...a,
          image_url: a.image_path ? publicUrl(supabase, 'place-media', a.image_path) : null,
          starts_local: toLocalInput(a.starts_at),
          ends_local: toLocalInput(a.ends_at),
        }}
        places={opts.places}
        events={opts.events}
        businesses={opts.businesses}
        categories={tax.categories}
        districts={tax.districts}
      />
    </>
  );
}
