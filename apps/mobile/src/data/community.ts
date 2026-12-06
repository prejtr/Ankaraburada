import type { Locale } from '@ab/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/auth-provider';
import { supabase } from '@/lib/supabase';

export interface MyReview {
  id: string;
  rating: number;
  body: string;
  status: 'published' | 'pending' | 'hidden' | 'removed';
}

export const REVIEW_MIN = 10;
export const REVIEW_MAX = 2000;

export function validateReview(
  rating: number,
  body: string,
): 'ratingRequired' | 'bodyLength' | null {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'ratingRequired';
  const len = body.trim().length;
  if (len < REVIEW_MIN || len > REVIEW_MAX) return 'bodyLength';
  return null;
}

export function useMyReview(placeId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['me', 'review', user?.id, placeId],
    enabled: !!user && !!placeId,
    queryFn: async (): Promise<MyReview | null> => {
      const { data, error } = await supabase
        .from('reviews')
        .select('id, rating, body, status')
        .eq('place_id', placeId!)
        .eq('user_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as MyReview | null;
    },
  });
}

export function useSaveReview(placeId: string) {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      existingId?: string;
      rating: number;
      body: string;
      locale: Locale;
    }) => {
      const body = input.body.trim();
      const query = input.existingId
        ? supabase
            .from('reviews')
            .update({ rating: input.rating, body, locale: input.locale })
            .eq('id', input.existingId)
        : supabase.from('reviews').insert({
            place_id: placeId,
            user_id: user!.id,
            rating: input.rating,
            body,
            locale: input.locale,
          });
      const { data, error } = await query.select('id, rating, body, status').single();
      if (error) throw error;
      return data as MyReview;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['me', 'review'] });
      void client.invalidateQueries({ queryKey: ['place'] });
    },
  });
}

export function useDeleteReview() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('reviews').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['me', 'review'] });
      void client.invalidateQueries({ queryKey: ['place'] });
    },
  });
}

export const REPORT_REASONS = [
  'wrong_info',
  'closed_permanently',
  'spam',
  'offensive',
  'copyright',
  'other',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Şikayet gönderir. Aynı hedef için açık şikayet varsa 'duplicate' döner. */
export async function sendReport(input: {
  reporterId: string;
  targetType: 'place' | 'review' | 'event';
  targetId: string;
  reason: ReportReason;
  details?: string;
}): Promise<'sent' | 'duplicate'> {
  const { error } = await supabase.from('reports').insert({
    reporter_id: input.reporterId,
    target_type: input.targetType,
    target_id: input.targetId,
    reason: input.reason,
    details: input.details?.trim() || null,
  });
  if (error?.code === '23505') return 'duplicate';
  if (error) throw error;
  return 'sent';
}

/** Yorum sahibini engeller; engellenen kişinin yorumları artık gösterilmez. */
export function useBlockReviewAuthor() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (reviewId: string) => {
      const { error } = await supabase.rpc('block_review_author', { p_review_id: reviewId });
      if (error) throw error;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['place'] });
      void client.invalidateQueries({ queryKey: ['me', 'blocks'] });
    },
  });
}

export interface BlockedUser {
  userId: string;
  displayName: string;
  createdAt: string;
}

export function useMyBlocks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['me', 'blocks', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<BlockedUser[]> => {
      const { data, error } = await supabase.rpc('get_my_blocks');
      if (error) throw error;
      return (data ?? []).map((r) => ({
        userId: r.user_id,
        displayName: r.display_name,
        createdAt: r.created_at,
      }));
    },
  });
}

export function useUnblockUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc('unblock_user', { p_user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['place'] });
      void client.invalidateQueries({ queryKey: ['me', 'blocks'] });
    },
  });
}
