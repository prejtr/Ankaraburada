import 'server-only';
import type { Database } from '@ab/db-types';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseEnv } from '@/lib/env';

/** Kullanıcının çerezdeki oturumuyla çalışan sunucu istemcisi (RLS geçerli). */
export async function createClient() {
  const store = await cookies();
  return createServerClient<Database>(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Component içinden çağrıldığında çerez yazılamaz; proxy oturumu tazeler.
        }
      },
    },
  });
}
