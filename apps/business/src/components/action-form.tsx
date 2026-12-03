'use client';

import type { ReactNode } from 'react';
import type { ActionState } from '@/lib/errors';
import { useFormAction } from '@/lib/use-form-action';
import { Button, Notice } from './ui';

/** Sunucu eylemli form: hata/başarı iletisini gösterir, hatada girdileri korur. */
export function ActionForm({
  fn,
  children,
  submit,
  pendingLabel = 'Kaydediliyor…',
  className = 'flex flex-col gap-4',
  hideOnSuccess = false,
}: {
  fn: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  submit: string;
  pendingLabel?: string;
  className?: string;
  hideOnSuccess?: boolean;
}) {
  const { state, pending, onSubmit, action } = useFormAction(fn);
  if (hideOnSuccess && state?.ok) return <Notice tone="success">{state.message}</Notice>;
  return (
    <form action={action} onSubmit={onSubmit} className={className}>
      {state ? <Notice tone={state.ok ? 'success' : 'error'}>{state.message}</Notice> : null}
      {children}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? pendingLabel : submit}
        </Button>
      </div>
    </form>
  );
}
