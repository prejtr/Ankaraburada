import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Badge, Notice, PageHeader } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { toLocalInput } from '@/lib/format';
import { getPlaceOptions } from '@/lib/place-options';
import { createClient } from '@/lib/supabase/server';
import { getTaxonomy } from '@/lib/taxonomy';
import { EventForm, type EventEditorData } from '../event-form';

export const metadata: Metadata = { title: 'Etkinliği düzenle' };

export default async function EditEventPage({ params, searchParams }: PageProps<'/events/[id]'>) {
  await requireStaff('events.manage');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data }, tax, places] = await Promise.all([
    supabase.rpc('admin_event_editor', { p_id: id }),
    getTaxonomy(),
    getPlaceOptions(),
  ]);
  if (!data) notFound();
  const e = data as unknown as EventEditorData & { starts_at: string; ends_at: string | null };
  const initial: EventEditorData = {
    ...e,
    starts_local: toLocalInput(e.starts_at),
    ends_local: toLocalInput(e.ends_at),
  };
  return (
    <>
      <PageHeader
        title={e.translations?.tr?.title ?? e.slug ?? 'Etkinlik'}
        description={
          <span className="flex gap-2">
            <Badge tone={e.status ?? 'draft'} />
            {e.is_demo ? <Badge tone="demo">Demo içerik</Badge> : null}
          </span>
        }
      />
      {sp.saved ? (
        <div className="mb-6">
          <Notice tone="success">Kaydedildi.</Notice>
        </div>
      ) : null}
      <EventForm
        initial={initial}
        places={places}
        districts={tax.districts}
        categories={tax.categories}
      />
    </>
  );
}
