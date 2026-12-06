import type { Metadata } from 'next';
import { SupportPage } from '@/components/site';
import { UI } from '@/lib/site';

export const metadata: Metadata = { title: UI.en.supportTitle, description: UI.en.supportIntro };

export default function Page() {
  return <SupportPage locale="en" />;
}
