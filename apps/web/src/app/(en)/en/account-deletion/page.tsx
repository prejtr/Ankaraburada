import { getLegalDoc } from '@ab/legal';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/site';

const doc = getLegalDoc('deletion', 'en');

export const metadata: Metadata = { title: doc.title, description: doc.summary };

export default function Page() {
  return <LegalPage locale="en" doc="deletion" />;
}
