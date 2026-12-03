'use client';

import { startTransition, useActionState, type FormEvent } from 'react';
import type { ActionState } from '@/lib/errors';

/**
 * `useActionState` + form gönderimi, ama React 19'un form eylemi sonrası otomatik
 * sıfırlaması olmadan: doğrulama hatası dönünce kullanıcının girdikleri kaybolmaz.
 */
export function useFormAction(fn: (prev: ActionState, fd: FormData) => Promise<ActionState>) {
  const [state, dispatch, pending] = useActionState(fn, null);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  // `action` hidrasyon öncesi (JS yüklenmeden) gönderimler için yedek; hidrasyondan sonra onSubmit devralır.
  return { state, pending, onSubmit, action: dispatch };
}
