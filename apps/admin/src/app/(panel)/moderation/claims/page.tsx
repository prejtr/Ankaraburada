import type { Metadata } from 'next';
import Link from 'next/link';
import { DecisionCard, QueuePage } from '@/components/moderation';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime } from '@/lib/format';
import { trOf } from '@/lib/names';
import { signedUrls } from '@/lib/storage';
import { createClient } from '@/lib/supabase/server';
import { reviewClaim } from '../actions';

export const metadata: Metadata = { title: 'Sahiplik başvuruları' };
const METHODS: [string, string][] = [
  ['document', 'Belge (vergi levhası, ruhsat)'],
  ['phone_callback', 'Kayıtlı numaradan geri arama'],
  ['email_domain', 'Kurumsal e-posta alan adı'],
  ['site_visit', 'Yerinde ziyaret'],
];

export default async function ClaimsQueue({ searchParams }: PageProps<'/moderation/claims'>) {
  await requireStaff('claims.review');
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from('business_claims')
    .select(
      'id, contact_name, contact_phone, role_at_business, evidence_paths, note, created_at, business_accounts(display_name, legal_name, tax_number, email), places(id, slug, phone, website, place_translations(name, locale))',
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(30);
  const rows = data ?? [];
  const docs = await signedUrls(
    supabase,
    'business-docs',
    rows.flatMap((r) => r.evidence_paths),
  );

  return (
    <QueuePage
      title="Sahiplik başvuruları"
      description="Onaydan önce belgeyi inceleyin VE mekanın herkese açık numarasını (başvurudaki numarayı değil) arayarak teyit edin."
      sp={sp}
      empty={rows.length === 0}
    >
      {rows.map((r) => (
        <DecisionCard
          key={r.id}
          id={r.id}
          action={reviewClaim}
          extra={
            <select
              name="method"
              aria-label="Doğrulama yöntemi"
              className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm"
              defaultValue=""
            >
              <option value="">Doğrulama yöntemi (onay için zorunlu)</option>
              {METHODS.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          }
          decisions={[
            { value: 'approve', label: 'Onayla', variant: 'primary' },
            { value: 'reject', label: 'Reddet', variant: 'danger' },
          ]}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="text-sm">
              <p className="font-semibold">Mekan</p>
              {r.places ? (
                <>
                  <Link href={`/places/${r.places.id}`} className="text-primary hover:underline">
                    {trOf(r.places.place_translations, r.places.slug)}
                  </Link>
                  <p className="text-muted">Mekanın kayıtlı telefonu: {r.places.phone ?? 'yok'}</p>
                  {r.places.website ? <p className="text-muted">Web: {r.places.website}</p> : null}
                </>
              ) : null}
            </div>
            <div className="text-sm">
              <p className="font-semibold">Başvuran</p>
              <p>
                {r.contact_name} {r.role_at_business ? `(${r.role_at_business})` : ''} ·{' '}
                {r.contact_phone}
              </p>
              <p className="text-muted">
                İşletme: {r.business_accounts?.display_name}
                {r.business_accounts?.legal_name ? ` · ${r.business_accounts.legal_name}` : ''}
                {r.business_accounts?.tax_number ? ` · VKN ${r.business_accounts.tax_number}` : ''}
              </p>
              <p className="text-muted">{fmtDateTime(r.created_at)}</p>
            </div>
          </div>
          {r.note ? <p className="whitespace-pre-wrap text-sm">{r.note}</p> : null}
          <div className="flex flex-wrap gap-2 text-sm">
            {r.evidence_paths.length === 0 ? (
              <span className="text-muted">Belge yüklenmemiş.</span>
            ) : (
              r.evidence_paths.map((p, i) =>
                docs.get(p) ? (
                  <a
                    key={p}
                    href={docs.get(p)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    Belge {i + 1} ↗
                  </a>
                ) : (
                  <span key={p} className="text-muted">
                    Belge {i + 1} (açılamadı)
                  </span>
                ),
              )
            )}
          </div>
        </DecisionCard>
      ))}
    </QueuePage>
  );
}
