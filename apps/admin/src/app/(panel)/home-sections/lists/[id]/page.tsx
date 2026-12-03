import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Notice,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { toLocalInput } from '@/lib/format';
import { trOf } from '@/lib/names';
import { CONTENT_STATUSES } from '@/lib/place-form';
import { getPlaceOptions } from '@/lib/place-options';
import { createClient } from '@/lib/supabase/server';
import { addListItem, removeListItem, saveList } from '../../actions';

export const metadata: Metadata = { title: 'Küratör listesi' };

export default async function ListPage({
  params,
  searchParams,
}: PageProps<'/home-sections/lists/[id]'>) {
  await requireStaff('curation.manage');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: list }, places, { data: events }] = await Promise.all([
    supabase
      .from('curated_lists')
      .select(
        'id, slug, status, is_demo, visible_from, visible_until, curated_list_translations(title, description, locale), curated_list_items(id, sort_order, place_id, event_id, places(slug, status, place_translations(name, locale)), events(slug, status, event_translations(title, locale)))',
      )
      .eq('id', id)
      .maybeSingle(),
    getPlaceOptions(),
    supabase.rpc('admin_list_events', { p_limit: 100 }),
  ]);
  if (!list) notFound();
  const tr = (loc: string) => list.curated_list_translations.find((t) => t.locale === loc);
  const items = [...list.curated_list_items].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <>
      <PageHeader
        title={tr('tr')?.title ?? list.slug}
        description={
          <span className="flex gap-2">
            <Badge tone={list.status} />
            {list.is_demo ? <Badge tone="demo">Demo</Badge> : null}
            <Link href="/home-sections" className="text-primary hover:underline">
              ← Ana sayfa düzeni
            </Link>
          </span>
        }
      />
      <div className="mb-4 flex flex-col gap-3">
        {typeof sp.done === 'string' ? <Notice tone="success">{sp.done}</Notice> : null}
        {typeof sp.error === 'string' ? <Notice tone="error">{sp.error}</Notice> : null}
      </div>
      <form action={saveList} className="flex flex-col gap-6">
        <input type="hidden" name="id" value={list.id} />
        <Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Başlık (Türkçe) *">
              <Input
                name="tr_title"
                defaultValue={tr('tr')?.title ?? ''}
                required
                maxLength={120}
              />
            </Field>
            <Field label="Başlık (İngilizce)">
              <Input name="en_title" defaultValue={tr('en')?.title ?? ''} maxLength={120} />
            </Field>
            <Field label="Açıklama (Türkçe)">
              <Textarea
                name="tr_description"
                defaultValue={tr('tr')?.description ?? ''}
                rows={2}
                maxLength={1000}
              />
            </Field>
            <Field label="Açıklama (İngilizce)">
              <Textarea
                name="en_description"
                defaultValue={tr('en')?.description ?? ''}
                rows={2}
                maxLength={1000}
              />
            </Field>
            <Field label="Durum">
              <Select name="status" defaultValue={list.status}>
                {CONTENT_STATUSES.map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Görünür başlangıç">
                <Input
                  name="visible_from"
                  type="datetime-local"
                  defaultValue={toLocalInput(list.visible_from)}
                />
              </Field>
              <Field label="Görünür bitiş">
                <Input
                  name="visible_until"
                  type="datetime-local"
                  defaultValue={toLocalInput(list.visible_until)}
                />
              </Field>
            </div>
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-bold">Öğeler</h2>
          {items.length === 0 ? (
            <p className="text-sm text-muted">Listede öğe yok. Aşağıdan ekleyin.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {items.map((it) => {
                const name = it.places
                  ? trOf(it.places.place_translations, it.places.slug)
                  : it.events
                    ? trOf(it.events.event_translations, it.events.slug)
                    : '—';
                const status = it.places?.status ?? it.events?.status;
                return (
                  <li key={it.id} className="flex items-center gap-3">
                    <input type="hidden" name="item" value={it.id} />
                    <Input
                      name={`order.${it.id}`}
                      type="number"
                      defaultValue={it.sort_order}
                      className="w-20"
                      aria-label={`${name} sırası`}
                    />
                    <span className="flex-1">
                      {name}{' '}
                      <span className="text-xs text-muted">{it.places ? 'mekan' : 'etkinlik'}</span>
                    </span>
                    {status && status !== 'published' ? (
                      <Badge tone={status}>Yayında değil — uygulamada görünmez</Badge>
                    ) : null}
                    <Button
                      type="submit"
                      formAction={removeListItem}
                      name="item_id"
                      value={it.id}
                      variant="ghost"
                    >
                      Çıkar
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <div className="flex justify-end">
          <Button type="submit">Listeyi kaydet</Button>
        </div>
      </form>
      <Card className="mt-6">
        <h2 className="mb-3 text-lg font-bold">Öğe ekle</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <form action={addListItem} className="flex gap-2">
            <input type="hidden" name="id" value={list.id} />
            <Select name="place_id" required aria-label="Mekan">
              <option value="">Mekan seçin</option>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="secondary">
              Ekle
            </Button>
          </form>
          <form action={addListItem} className="flex gap-2">
            <input type="hidden" name="id" value={list.id} />
            <Select name="event_id" required aria-label="Etkinlik">
              <option value="">Etkinlik seçin</option>
              {(events ?? []).map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="secondary">
              Ekle
            </Button>
          </form>
        </div>
      </Card>
    </>
  );
}
