import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { getPromoOptions } from '@/lib/promo-options';
import { getTaxonomy } from '@/lib/taxonomy';
import { SponsorForm } from '../../sponsor-form';

export const metadata: Metadata = { title: 'Yeni sponsorluk' };

export default async function NewSponsorshipPage() {
  await requireStaff('ads.manage');
  const [tax, opts] = await Promise.all([getTaxonomy(), getPromoOptions()]);
  return (
    <>
      <PageHeader title="Yeni sponsorlu mekan" />
      <SponsorForm
        initial={{}}
        places={opts.places}
        categories={tax.categories}
        districts={tax.districts}
      />
    </>
  );
}
