import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { STATUS_LABELS } from '@/lib/format';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold">{title}</h1>
        {description ? <p className="mt-1 text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>{children}</div>
  );
}

const buttonStyles = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90',
  secondary: 'border border-border bg-surface hover:bg-background',
  danger: 'border border-danger text-danger hover:bg-danger hover:text-white',
  ghost: 'text-primary hover:underline',
} as const;

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: keyof typeof buttonStyles }) {
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

export function LinkButton({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof buttonStyles }) {
  return (
    <Link
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

const badgeTones: Record<string, string> = {
  published: 'bg-success/15 text-success',
  approved: 'bg-success/15 text-success',
  resolved: 'bg-success/15 text-success',
  active: 'bg-success/15 text-success',
  pending: 'bg-accent/20 text-foreground',
  open: 'bg-accent/20 text-foreground',
  in_review: 'bg-accent/20 text-foreground',
  draft: 'bg-border text-muted',
  paused: 'bg-border text-muted',
  archived: 'bg-border text-muted',
  ended: 'bg-border text-muted',
  cancelled: 'bg-border text-muted',
  rejected: 'bg-danger/15 text-danger',
  removed: 'bg-danger/15 text-danger',
  hidden: 'bg-danger/15 text-danger',
  dismissed: 'bg-border text-muted',
  trialing: 'bg-success/15 text-success',
  succeeded: 'bg-success/15 text-success',
  issued: 'bg-success/15 text-success',
  past_due: 'bg-accent/20 text-foreground',
  canceled: 'bg-border text-muted',
  expired: 'bg-border text-muted',
  refunded: 'bg-border text-muted',
  failed: 'bg-danger/15 text-danger',
  demo: 'bg-[#4f618d]/15 text-[#4f618d] dark:text-[#abb6cf]',
};

export function Badge({ tone, children }: { tone: string; children?: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[tone] ?? 'bg-border text-muted'}`}
    >
      {children ?? STATUS_LABELS[tone] ?? tone}
    </span>
  );
}

export function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${className}`}>
      <span className="font-semibold">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  'min-h-10 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30';

export function Input(props: ComponentProps<'input'>) {
  return <input {...props} className={`${inputClass} ${props.className ?? ''}`} />;
}

export function Textarea(props: ComponentProps<'textarea'>) {
  return <textarea rows={4} {...props} className={`${inputClass} ${props.className ?? ''}`} />;
}

export function Select(props: ComponentProps<'select'>) {
  return <select {...props} className={`${inputClass} ${props.className ?? ''}`} />;
}

export function EmptyState({ title, message }: { title: string; message?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-10 text-center">
      <p className="font-semibold">{title}</p>
      {message ? <p className="mt-1 text-sm text-muted">{message}</p> : null}
    </div>
  );
}

export function Notice({
  tone,
  children,
}: {
  tone: 'error' | 'success' | 'info';
  children: ReactNode;
}) {
  const cls =
    tone === 'error'
      ? 'border-danger text-danger'
      : tone === 'success'
        ? 'border-success text-success'
        : 'border-border text-muted';
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border bg-surface px-4 py-3 text-sm ${cls}`}
    >
      {children}
    </div>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 [&_th]:font-semibold [&_th]:text-muted [&_tr]:border-b [&_tr]:border-border [&_tbody_tr:last-child]:border-0">
        {children}
      </table>
    </div>
  );
}

export function Pagination({
  total,
  limit,
  offset,
  hrefFor,
}: {
  total: number;
  limit: number;
  offset: number;
  hrefFor: (offset: number) => string;
}) {
  if (total <= limit) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted">
      <span>
        {offset + 1}–{Math.min(offset + limit, total)} / {total}
      </span>
      <div className="flex gap-2">
        {offset > 0 ? (
          <LinkButton variant="secondary" href={hrefFor(Math.max(0, offset - limit))}>
            Önceki
          </LinkButton>
        ) : null}
        {offset + limit < total ? (
          <LinkButton variant="secondary" href={hrefFor(offset + limit)}>
            Sonraki
          </LinkButton>
        ) : null}
      </div>
    </div>
  );
}
