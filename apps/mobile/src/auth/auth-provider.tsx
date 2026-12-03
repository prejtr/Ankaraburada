import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isBackendConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';

interface AuthValue {
  session: Session | null;
  user: User | null;
  /** İlk oturum okuması bitti mi */
  ready: boolean;
}

const AuthContext = createContext<AuthValue>({ session: null, user: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!isBackendConfigured);

  useEffect(() => {
    if (!isBackendConfigured) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setReady(true);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        // Kullanıcıya özel veriler (favoriler, profil, kendi yorumları) yeniden yüklensin.
        void client.invalidateQueries({ queryKey: ['me'] });
        if (event === 'SIGNED_OUT') client.removeQueries({ queryKey: ['me'] });
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client]);

  const value = useMemo(() => ({ session, user: session?.user ?? null, ready }), [session, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
