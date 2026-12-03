import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@ab/db-types';
import { env, isBackendConfigured } from './env';

// Web statik derlemesinde (sunucu tarafı) window yoktur; oturum yalnızca istemcide saklanır.
const canPersist = typeof window !== 'undefined' && isBackendConfigured;

export const supabase: SupabaseClient<Database> = createClient<Database>(
  // Yapılandırma yoksa istemci yine oluşturulur ama hiç çağrılmaz (ekranlar uyarı gösterir).
  isBackendConfigured ? env.supabaseUrl : 'http://localhost',
  isBackendConfigured ? env.supabaseKey : 'not-configured',
  {
    auth: {
      storage: canPersist ? AsyncStorage : undefined,
      persistSession: canPersist,
      autoRefreshToken: canPersist,
      detectSessionInUrl: false,
    },
  },
);

/** Herkese açık bucket'taki bir dosyanın adresi (ör. place-media) */
export function publicStorageUrl(bucket: string, path: string | null | undefined): string | null {
  if (!path || !isBackendConfigured) return null;
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `${env.supabaseUrl}/storage/v1/object/public/${bucket}/${encoded}`;
}
