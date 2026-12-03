import type { Metadata } from 'next';
import { CampaignForm } from '@/components/campaign-form';
import { Notice, PageHeader } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { businessPlaceOptions } from '@/lib/campaigns';

export const metadata: Metadata = { title: 'Yeni kampanya' };

export default async function NewCampaignPage() {
  const { business } = await requireBusiness();
  const places = await businessPlaceOptions(business.id);
  return (
    <>
      <PageHeader title="Yeni kampanya" />
      {places.length === 0 ? (
        <Notice tone="info">Kampanya için önce bağlı bir mekanınız olmalı.</Notice>
      ) : (
        <CampaignForm places={places} />
      )}
    </>
  );
}
