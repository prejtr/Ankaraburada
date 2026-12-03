import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { getTaxonomy } from '@/lib/taxonomy';
import { PlaceForm } from '../place-form';

export const metadata: Metadata = { title: 'Yeni mekan' };

export default async function NewPlacePage({ searchParams }: PageProps<'/places/new'>) {
  await requireStaff('places.manage');
  const sp = await searchParams;
  const name = typeof sp.name === 'string' ? sp.name.slice(0, 120) : '';
  const address = typeof sp.address === 'string' ? sp.address.slice(0, 300) : '';
  const tax = await getTaxonomy();
  return (
    <>
      <PageHeader
        title="Yeni mekan"
        description="Taslak olarak kaydedip bilgileri doğruladıktan sonra yayımlayın."
      />
      <PlaceForm
        initial={{
          status: 'draft',
          address,
          source_type: name ? 'user_suggestion' : 'editorial',
          translations: name ? { tr: { name } } : {},
        }}
        taxonomy={tax}
      />
    </>
  );
}
