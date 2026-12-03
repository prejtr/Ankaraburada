import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Button, Card, Input, Notice, PageHeader, Table } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { trOf } from '@/lib/names';
import { createClient } from '@/lib/supabase/server';
import { createList, saveSections } from './actions';

export const metadata: Metadata = { title: 'Ana sayfa düzeni' };

const KIND: Record<string, [string, string]> = {
  search: ['Arama kutusu', 'Sabit'],
  categories: ['Kategoriler', 'Öğe sayısı: gösterilecek kategori'],
  featured: ['Öne çıkanlar', 'Bir küratör listesine bağlanır'],
  today: ['Bugün ne yapılır', 'Liste bağlıysa listeden, değilse şu an açık mekanlardan'],
  weekend: ['Hafta sonu önerileri', 'Bir küratör listesine bağlanır'],
  upcoming_events: ['Yaklaşan etkinlikler', '30 gün içindeki yayındaki etkinlikler'],
  popular: ['Popüler', 'Puan ve favori sayısına göre'],
  newly_added: ['Yeni eklenenler', 'Yayım tarihine göre'],
  sponsored: ['Sponsorlu', 'Aktif sponsorluklardan; "Sponsorlu" etiketiyle'],
  curated_list: ['Küratör listesi', 'Bir küratör listesine bağlanır'],
  ad_slot: ['Reklam alanı', 'Aşama 9’da etkinleşir'],
};
const LISTABLE = new Set(['featured', 'today', 'weekend', 'curated_list']);

export default async function HomeSectionsPage({ searchParams }: PageProps<'/home-sections'>) {
  await requireStaff('curation.manage');
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: sections }, { data: lists }] = await Promise.all([
    supabase.from('home_sections').select('*').order('sort_order'),
    supabase
      .from('curated_lists')
      .select(
        'id, slug, status, is_demo, visible_from, visible_until, curated_list_translations(title, locale), curated_list_items(count)',
      )
      .order('created_at', { ascending: false }),
  ]);
  const listTitle = (l: NonNullable<typeof lists>[number]) =>
    trOf(
      l.curated_list_translations.map((t) => ({ name: t.title, locale: t.locale })),
      l.slug,
    );

  return (
    <>
      <PageHeader
        title="Ana sayfa düzeni"
        description="Uygulamanın Keşfet sekmesindeki bölümler. Boş kalan bölümler uygulamada gösterilmez."
      />
      <div className="mb-4 flex flex-col gap-3">
        {typeof sp.done === 'string' ? <Notice tone="success">{sp.done}</Notice> : null}
        {typeof sp.error === 'string' ? <Notice tone="error">{sp.error}</Notice> : null}
      </div>
      <form action={saveSections}>
        <Table>
          <thead>
            <tr>
              <th>Sıra</th>
              <th>Bölüm</th>
              <th>Açık</th>
              <th>Öğe sayısı</th>
              <th>Bağlı liste</th>
            </tr>
          </thead>
          <tbody>
            {(sections ?? []).map((s) => (
              <tr key={s.key}>
                <td className="w-24">
                  <input type="hidden" name="key" value={s.key} />
                  <Input
                    name={`${s.key}.order`}
                    type="number"
                    defaultValue={s.sort_order}
                    aria-label={`${s.key} sırası`}
                  />
                </td>
                <td>
                  <p className="font-semibold">{KIND[s.kind]?.[0] ?? s.kind}</p>
                  <p className="text-xs text-muted">{KIND[s.kind]?.[1]}</p>
                </td>
                <td>
                  <input
                    type="checkbox"
                    name={`${s.key}.enabled`}
                    defaultChecked={s.is_enabled}
                    className="size-4"
                    aria-label={`${s.key} açık`}
                  />
                </td>
                <td className="w-28">
                  <Input
                    name={`${s.key}.limit`}
                    type="number"
                    min={1}
                    max={30}
                    defaultValue={s.item_limit}
                    aria-label={`${s.key} öğe sayısı`}
                  />
                </td>
                <td>
                  {LISTABLE.has(s.kind) ? (
                    <select
                      name={`${s.key}.list`}
                      defaultValue={s.curated_list_id ?? ''}
                      className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm"
                      aria-label={`${s.key} listesi`}
                    >
                      <option value="">
                        {s.kind === 'today' ? 'Otomatik (şu an açık)' : 'Liste yok'}
                      </option>
                      {(lists ?? []).map((l) => (
                        <option key={l.id} value={l.id}>
                          {listTitle(l)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="mt-4 flex justify-end">
          <Button type="submit">Düzeni kaydet</Button>
        </div>
      </form>

      <section className="mt-10">
        <h2 className="mb-3 text-xl font-bold">Küratör listeleri</h2>
        <Card>
          <form action={createList} className="flex flex-wrap gap-2">
            <Input
              name="title"
              placeholder="Yeni liste başlığı (ör. Çocuklarla gidilecek 10 yer)"
              className="max-w-md"
              aria-label="Liste başlığı"
              required
            />
            <Button type="submit" variant="secondary">
              Liste oluştur
            </Button>
          </form>
          <ul className="mt-4 divide-y divide-border">
            {(lists ?? []).map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link
                  href={`/home-sections/lists/${l.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {listTitle(l)}
                </Link>
                <span className="flex items-center gap-2 text-sm text-muted">
                  {(l.curated_list_items as unknown as { count: number }[])[0]?.count ?? 0} öğe
                  <Badge tone={l.status} />
                  {l.is_demo ? <Badge tone="demo">Demo</Badge> : null}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </>
  );
}
