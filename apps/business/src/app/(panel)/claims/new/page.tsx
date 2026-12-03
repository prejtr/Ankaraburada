import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/action-form';
import { Card, Field, Input, PageHeader, Textarea } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { createClient } from '@/lib/supabase/server';
import { submitClaim } from '../actions';

export const metadata: Metadata = { title: 'Başvuru formu' };

export default async function NewClaimPage({ searchParams }: PageProps<'/claims/new'>) {
  const { business } = await requireBusiness('owner');
  const { place } = await searchParams;
  if (typeof place !== 'string') notFound();
  const db = await createClient();
  const { data: p } = await db
    .from('places')
    .select('id, address, business_id, place_translations(name, locale)')
    .eq('id', place)
    .maybeSingle();
  if (!p) notFound();
  const name = p.place_translations.find((t) => t.locale === 'tr')?.name ?? 'Mekan';

  return (
    <>
      <PageHeader title={`Sahiplik başvurusu: ${name}`} description={p.address} />
      <Card className="max-w-2xl">
        <ActionForm fn={submitClaim} submit="Başvuruyu gönder" pendingLabel="Gönderiliyor…">
          <input type="hidden" name="place_id" value={p.id} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Yetkili adı soyadı *">
              <Input name="contact_name" required minLength={2} maxLength={120} />
            </Field>
            <Field label="Telefon *" hint="Doğrulama için sizi bu numaradan arayabiliriz.">
              <Input name="contact_phone" type="tel" required />
            </Field>
            <Field label="İşletmedeki göreviniz">
              <Input name="role_at_business" maxLength={80} placeholder="ör. Kurucu, müdür" />
            </Field>
          </div>
          <Field
            label="Belgeler"
            hint="Vergi levhası, ruhsat, faaliyet belgesi vb. PDF, JPG veya PNG; en fazla 5 dosya, her biri 10 MB. Belgeler yalnızca doğrulama ekibine açıktır."
          >
            <Input
              name="evidence"
              type="file"
              multiple
              accept="application/pdf,image/jpeg,image/png"
            />
          </Field>
          <Field label="Not">
            <Textarea name="note" rows={3} maxLength={1000} />
          </Field>
          <p className="text-xs text-muted">
            İşletme: {business.display_name}. Yanlış beyan hesabın kapatılmasına yol açar.
          </p>
        </ActionForm>
      </Card>
    </>
  );
}
