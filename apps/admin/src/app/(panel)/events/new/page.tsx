import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { getPlaceOptions } from '@/lib/place-options';
import { getTaxonomy } from '@/lib/taxonomy';
import { EventForm } from '../event-form';

export const metadata: Metadata = { title: 'Yeni etkinlik' };

export default async function NewEventPage() {
  await requireStaff('events.manage');
  const [tax, places] = await Promise.all([getTaxonomy(), getPlaceOptions()]);
  return (
    <>
      <PageHeader title="Yeni etkinlik" />
      <EventForm
        initial={{}}
        places={places}
        districts={tax.districts}
        categories={tax.categories}
      />
    </>
  );
}
