import type { Metadata } from 'next';
import { SupportPage } from '@/components/site';
import { UI } from '@/lib/site';

export const metadata: Metadata = { title: UI.tr.supportTitle, description: UI.tr.supportIntro };

export default function Page() {
  return <SupportPage locale="tr" />;
}
