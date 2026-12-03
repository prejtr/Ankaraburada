import type { Metadata } from 'next';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LinkButton,
  Notice,
  PageHeader,
  Table,
} from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { fmtDate } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Sahiplik başvurusu' };

const METHOD: Record<string, string> = {
  document: 'Belge',
  phone_callback: 'Telefonla geri arama',
  email_domain: 'Kurumsal e-posta',
  site_visit: 'Yerinde ziyaret',
};

export default async function ClaimsPage({ searchParams }: PageProps<'/claims'>) {
  const { business } = await requireBusiness('owner');
  const { q, sent, welcome } = await searchParams;
  const query = typeof q === 'string' ? q.trim() : '';
  const db = await createClient();

  const [{ data: results }, { data: claims }] = await Promise.all([
    query.length >= 2
      ? db.rpc('business_search_places', { p_business: business.id, p_query: query, p_limit: 20 })
      : Promise.resolve({ data: null }),
    db
      .from('business_claims')
      .select(
        'id, status, created_at, reviewed_at, review_note, verification_method, places(slug, place_translations(name, locale))',
      )
      .eq('business_id', business.id)
      .order('created_at', { ascending: false }),
  ]);

  return (
    <>
      <PageHeader
        title="Sahiplik başvurusu"
        description="Mekanınızı bulun ve sahibi olduğunuzu doğrulayın. Onaydan sonra mekanın bilgilerini bu panelden yönetirsiniz."
      />
      {welcome ? (
        <div className="mb-4">
          <Notice tone="success">İşletme hesabınız açıldı. Şimdi mekanınızı bulun.</Notice>
        </div>
      ) : null}
      {sent ? (
        <div className="mb-4">
          <Notice tone="success">
            Başvurunuz alındı. Ekibimiz belgelerinizi inceleyip gerekirse sizi arayacak; sonuç
            bildirim olarak gelir.
          </Notice>
        </div>
      ) : null}

      <Card className="mb-6">
        <form className="flex flex-wrap gap-2" role="search">
          <Input
            name="q"
            defaultValue={query}
            placeholder="Mekan adı veya adresi"
            className="max-w-md"
            aria-label="Mekan ara"
          />
          <Button type="submit">Ara</Button>
        </form>
        {query.length >= 2 ? (
          results && results.length > 0 ? (
            <ul className="mt-4 divide-y divide-border">
              {results.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-sm text-muted">
                      {r.district} · {r.address}
                    </p>
                  </div>
                  {r.my_claim_status === 'pending' ? (
                    <Badge tone="pending">Başvurunuz inceleniyor</Badge>
                  ) : r.is_claimed ? (
                    <span className="text-sm text-muted">Başka bir işletmeye bağlı</span>
                  ) : (
                    <LinkButton href={`/claims/new?place=${r.id}`} variant="secondary">
                      Bu mekan benim
                    </LinkButton>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="Sonuç bulunamadı"
                message="Mekanınız uygulamada yoksa Ankara Burada uygulamasındaki “Mekan öner” ile ekleyebilirsiniz; eklendikten sonra burada başvurabilirsiniz."
              />
            </div>
          )
        ) : null}
      </Card>

      <h2 className="mb-3 text-lg font-bold">Başvurularım</h2>
      {!claims || claims.length === 0 ? (
        <EmptyState title="Henüz başvuru yok" />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Mekan</th>
              <th>Tarih</th>
              <th>Durum</th>
              <th>Sonuç notu</th>
            </tr>
          </thead>
          <tbody>
            {claims.map((c) => {
              const tr = c.places?.place_translations?.find((t) => t.locale === 'tr');
              return (
                <tr key={c.id}>
                  <td className="font-semibold">{tr?.name ?? c.places?.slug}</td>
                  <td className="whitespace-nowrap text-muted">{fmtDate(c.created_at)}</td>
                  <td>
                    <Badge tone={c.status} />
                    {c.verification_method ? (
                      <span className="ml-2 text-xs text-muted">
                        {METHOD[c.verification_method]}
                      </span>
                    ) : null}
                  </td>
                  <td className="text-muted">{c.review_note ?? ''}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
