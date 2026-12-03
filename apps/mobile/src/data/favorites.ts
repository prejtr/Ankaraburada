import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, usePathname } from 'expo-router';
import { z } from 'zod';
import { useAuth } from '@/auth/auth-provider';
import { useI18n } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { placeCardRowSchema } from './schemas';

const KEY = ['me', 'favorites'] as const;

/** Girişli kullanıcının favori mekan kimlikleri (kalp durumları için) */
export function useFavoriteIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'ids', user?.id],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('favorites')
        .select('place_id')
        .eq('user_id', user!.id);
      if (error) throw error;
      return new Set(data.map((r) => r.place_id));
    },
  });
}

/**
 * Kalp düğmesi için: `isFavorite(id)` ve `toggle(id)`.
 * Girişsiz kullanıcı giriş ekranına yönlendirilir, sonra geri döner.
 */
export function useFavoriteToggle() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const client = useQueryClient();
  const ids = useFavoriteIds();
  const idsKey = [...KEY, 'ids', user?.id];

  const mutation = useMutation({
    mutationFn: async ({ placeId, add }: { placeId: string; add: boolean }) => {
      const { error } = add
        ? await supabase.from('favorites').insert({ user_id: user!.id, place_id: placeId })
        : await supabase.from('favorites').delete().eq('user_id', user!.id).eq('place_id', placeId);
      // Çift dokunuşta "zaten var" hatası sorun değil.
      if (error && error.code !== '23505') throw error;
    },
    onMutate: async ({ placeId, add }) => {
      await client.cancelQueries({ queryKey: idsKey });
      const previous = client.getQueryData<Set<string>>(idsKey);
      const next = new Set(previous);
      if (add) next.add(placeId);
      else next.delete(placeId);
      client.setQueryData(idsKey, next);
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) client.setQueryData(idsKey, ctx.previous);
    },
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });

  const isFavorite = (placeId: string) => !!ids.data?.has(placeId);
  const toggle = (placeId: string) => {
    if (!user) {
      router.push({ pathname: '/auth/sign-in', params: { next: pathname } });
      return;
    }
    mutation.mutate({ placeId, add: !isFavorite(placeId) });
  };
  return { isFavorite, toggle };
}

const favoriteRowSchema = placeCardRowSchema.extend({ favorited_at: z.string() });

export function useMyFavorites() {
  const { user } = useAuth();
  const { locale } = useI18n();
  return useQuery({
    queryKey: [...KEY, 'list', user?.id, locale],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_my_favorites', { p_locale: locale });
      if (error) throw error;
      return z.array(favoriteRowSchema).parse(data ?? []);
    },
  });
}
