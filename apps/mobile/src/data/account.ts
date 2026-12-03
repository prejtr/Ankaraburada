import type { Locale } from '@ab/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/auth-provider';
import { supabase } from '@/lib/supabase';

export interface MyProfile {
  id: string;
  displayName: string;
  avatarPath: string | null;
  createdAt: string;
  locale: Locale;
}

export function useMyProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['me', 'profile', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<MyProfile> => {
      const [profile, settings] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, display_name, avatar_path, created_at')
          .eq('id', user!.id)
          .single(),
        supabase.from('user_settings').select('locale').eq('user_id', user!.id).maybeSingle(),
      ]);
      if (profile.error) throw profile.error;
      return {
        id: profile.data.id,
        displayName: profile.data.display_name,
        avatarPath: profile.data.avatar_path,
        createdAt: profile.data.created_at,
        locale: settings.data?.locale === 'en' ? 'en' : 'tr',
      };
    },
  });
}

export function useUpdateDisplayName() {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (displayName: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName.trim() })
        .eq('id', user!.id);
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['me', 'profile'] }),
  });
}

/** Girişliyse dil tercihini sunucuya da yazar (bildirim/e-posta dili için). */
export async function saveLocalePreference(userId: string | undefined, locale: Locale) {
  if (!userId) return;
  await supabase.from('user_settings').update({ locale }).eq('user_id', userId);
}

export async function deleteMyAccount(reason?: string) {
  const { error } = await supabase.rpc('delete_my_account', {
    p_reason: reason?.trim() || undefined,
  });
  if (error) throw error;
  // Sunucuda kullanıcı silindi; yerel oturumu da temizle.
  await supabase.auth.signOut({ scope: 'local' });
}
