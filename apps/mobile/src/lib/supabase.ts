import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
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
      // OAuth ve şifre sıfırlama bağlantıları için PKCE (kod tarayıcıdan uygulamaya döner)
      flowType: 'pkce',
    },
  },
);

/** Herkese açık bucket'taki bir dosyanın adresi (ör. place-media) */
export function publicStorageUrl(bucket: string, path: string | null | undefined): string | null {
  if (!path || !isBackendConfigured) return null;
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `${env.supabaseUrl}/storage/v1/object/public/${bucket}/${encoded}`;
}

// Mobilde uygulama ön plandayken oturum yenilenir, arka plandayken durur (Supabase önerisi).
if (canPersist && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
