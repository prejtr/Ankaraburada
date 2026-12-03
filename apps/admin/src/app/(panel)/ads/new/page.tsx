import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { getPromoOptions } from '@/lib/promo-options';
import { getTaxonomy } from '@/lib/taxonomy';
import { AdForm } from '../ad-form';

export const metadata: Metadata = { title: 'Yeni reklam' };

export default async function NewAdPage() {
  await requireStaff('ads.manage');
  const [tax, opts] = await Promise.all([getTaxonomy(), getPromoOptions()]);
  return (
    <>
      <PageHeader title="Yeni reklam" />
      <AdForm
        initial={{}}
        places={opts.places}
        events={opts.events}
        businesses={opts.businesses}
        categories={tax.categories}
        districts={tax.districts}
      />
    </>
  );
}
