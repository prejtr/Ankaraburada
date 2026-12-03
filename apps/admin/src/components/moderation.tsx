import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button, Card, EmptyState, Notice, PageHeader } from '@/components/ui';

/** Moderasyon sayfalarının ortak çerçevesi: başlık, sonuç bildirimi, sekme ve liste. */
export function QueuePage({
  title,
  description,
  sp,
  tabs,
  empty,
  children,
}: {
  title: string;
  description?: string;
  sp: Record<string, string | string[] | undefined>;
  tabs?: ReactNode;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="mb-4 flex flex-col gap-3">
        {typeof sp.done === 'string' ? <Notice tone="success">{sp.done}</Notice> : null}
        {typeof sp.error === 'string' ? <Notice tone="error">{sp.error}</Notice> : null}
      </div>
      {tabs}
      {empty ? (
        <EmptyState title="Bekleyen kayıt yok" message="Kuyruk temiz." />
      ) : (
        <div className="flex flex-col gap-4">{children}</div>
      )}
    </>
  );
}

export function StatusTabs({
  base,
  current,
  items,
  param = 'status',
}: {
  base: string;
  current: string;
  param?: string;
  items: [string, string][];
}) {
  return (
    <nav className="mb-4 flex flex-wrap gap-2" aria-label="Durum">
      {items.map(([k, l]) => (
        <Link
          key={k}
          href={`${base}?${param}=${k}`}
          aria-current={current === k ? 'page' : undefined}
          className={`rounded-full border px-3 py-1 text-sm ${current === k ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface'}`}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}

/** Kart + karar formu. Not alanı moderasyon kaydına ve kullanıcı bildirimine gider. */
export function DecisionCard({
  action,
  id,
  children,
  decisions,
  extra,
  notePlaceholder = 'Not (isteğe bağlı; kayda geçer)',
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  children: ReactNode;
  decisions?: { value: string; label: string; variant?: 'primary' | 'secondary' | 'danger' }[];
  extra?: ReactNode;
  notePlaceholder?: string;
}) {
  return (
    <Card>
      <div className="flex flex-col gap-3">{children}</div>
      {decisions && decisions.length > 0 ? (
        <form
          action={action}
          className="mt-4 flex flex-col gap-2 border-t border-border pt-4 md:flex-row md:items-center"
        >
          <input type="hidden" name="id" value={id} />
          {extra}
          <input
            name="note"
            maxLength={500}
            placeholder={notePlaceholder}
            aria-label="Not"
            className="min-h-10 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            {decisions.map((d) => (
              <Button
                key={d.value}
                type="submit"
                name="decision"
                value={d.value}
                variant={d.variant ?? 'secondary'}
              >
                {d.label}
              </Button>
            ))}
          </div>
        </form>
      ) : null}
    </Card>
  );
}
