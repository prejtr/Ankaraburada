import type { Metadata } from 'next';
import { ActionForm } from '@/components/action-form';
import { BusinessFields } from '@/components/business-fields';
import { Card, PageHeader } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { saveBusiness } from './actions';

export const metadata: Metadata = { title: 'İşletme bilgileri' };

export default async function SettingsPage() {
  const { business } = await requireBusiness('owner');
  const dash = await getDashboard(business.id);
  return (
    <>
      <PageHeader
        title="İşletme bilgileri"
        description="Fatura ve iletişim bilgileri. Uygulamada görünmez; mekan iletişim bilgileri Mekanlarım sayfasındadır."
      />
      <Card className="max-w-3xl">
        <ActionForm fn={saveBusiness} submit="Kaydet">
          <BusinessFields initial={dash?.business} />
        </ActionForm>
      </Card>
    </>
  );
}
