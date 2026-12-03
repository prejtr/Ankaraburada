import type { Metadata } from 'next';
import Link from 'next/link';
import { DecisionCard, QueuePage } from '@/components/moderation';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime } from '@/lib/format';
import { trOf } from '@/lib/names';
import { createClient } from '@/lib/supabase/server';
import { getTaxonomy } from '@/lib/taxonomy';
import { reviewEditRequest } from '../actions';

export const metadata: Metadata = { title: 'Düzenleme talepleri' };
const FIELD: Record<string, string> = {
  address: 'Adres',
  postal_code: 'Posta kodu',
  location: 'Konum',
  primary_category_id: 'Ana kategori',
  district_id: 'İlçe',
  name: 'Ad',
  short_description: 'Kısa açıklama',
  description: 'Açıklama',
};

type Changes = Record<string, unknown> & { translations?: Record<string, Record<string, string>> };

export default async function EditRequestsQueue({
  searchParams,
}: PageProps<'/moderation/edit-requests'>) {
  await requireStaff('edit_requests.review');
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data }, tax] = await Promise.all([
    supabase
      .from('place_edit_requests')
      .select(
        'id, changes, created_at, business_accounts(display_name), places(id, slug, address, place_translations(name, short_description, description, locale))',
      )
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(30),
    getTaxonomy(),
  ]);
  const rows = data ?? [];
  const show = (key: string, value: unknown) => {
    if (key === 'primary_category_id') return tax.categoryName.get(String(value)) ?? String(value);
    if (key === 'district_id') return tax.districtName.get(String(value)) ?? String(value);
    if (key === 'location' && value && typeof value === 'object') {
      const v = value as { lat: number; lng: number };
      return `${v.lat}, ${v.lng}`;
    }
    return String(value ?? '');
  };

  return (
    <QueuePage
      title="Düzenleme talepleri"
      description="İşletmelerin onay gerektiren değişiklikleri (ad, adres, konum, kategori, açıklama)."
      sp={sp}
      empty={rows.length === 0}
    >
      {rows.map((r) => {
        const changes = (r.changes ?? {}) as Changes;
        const current = (loc: string, k: string) =>
          (
            r.places?.place_translations.find((t) => t.locale === loc) as
              Record<string, string | null> | undefined
          )?.[k] ?? '—';
        return (
          <DecisionCard
            key={r.id}
            id={r.id}
            action={reviewEditRequest}
            decisions={[
              { value: 'approve', label: 'Onayla ve uygula', variant: 'primary' },
              { value: 'reject', label: 'Reddet', variant: 'danger' },
            ]}
          >
            <p className="text-sm text-muted">
              {r.places ? (
                <Link
                  href={`/places/${r.places.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {trOf(r.places.place_translations, r.places.slug)}
                </Link>
              ) : null}{' '}
              · {r.business_accounts?.display_name} · {fmtDateTime(r.created_at)}
            </p>
            <table className="w-full text-sm [&_td]:py-1.5 [&_td]:pr-4 [&_td]:align-top">
              <thead className="text-left text-muted">
                <tr>
                  <th className="pb-1">Alan</th>
                  <th className="pb-1">Şu anki</th>
                  <th className="pb-1">İstenen</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(changes)
                  .filter(([k]) => k !== 'translations')
                  .map(([k, v]) => (
                    <tr key={k}>
                      <td className="font-semibold">{FIELD[k] ?? k}</td>
                      <td className="text-muted">{k === 'address' ? r.places?.address : '—'}</td>
                      <td>{show(k, v)}</td>
                    </tr>
                  ))}
                {Object.entries(changes.translations ?? {}).flatMap(([loc, fields]) =>
                  Object.entries(fields).map(([k, v]) => (
                    <tr key={`${loc}.${k}`}>
                      <td className="font-semibold">
                        {FIELD[k] ?? k} ({loc.toUpperCase()})
                      </td>
                      <td className="whitespace-pre-wrap text-muted">{current(loc, k)}</td>
                      <td className="whitespace-pre-wrap">{v}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </DecisionCard>
        );
      })}
    </QueuePage>
  );
}
