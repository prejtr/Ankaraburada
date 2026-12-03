'use client';

import { useFormAction } from '@/lib/use-form-action';
import { Button, Field, Input, Notice } from '@/components/ui';
import { signIn } from './actions';

export function LoginForm({ next }: { next: string }) {
  const { state, pending, onSubmit, action } = useFormAction(signIn);
  return (
    <form action={action} onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
      {state && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
      <input type="hidden" name="next" value={next} />
      <Field label="E-posta">
        <Input name="email" type="email" autoComplete="username" required />
      </Field>
      <Field label="Şifre">
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? 'Giriş yapılıyor…' : 'Giriş yap'}
      </Button>
    </form>
  );
}
