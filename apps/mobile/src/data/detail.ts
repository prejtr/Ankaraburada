import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { Locale } from '@ab/i18n';
import { useI18n } from '@/i18n';
import { isBackendConfigured } from '@/lib/env';
import { ConfigError } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import {
  eventDetailSchema,
  placeDetailSchema,
  type EventDetail,
  type PlaceDetail,
} from './detail-schemas';
import { eventCardRowSchema, type EventCardRow } from './schemas';

/** null = bulunamadı / yayımda değil */
export async function fetchPlaceDetail(slug: string, locale: Locale): Promise<PlaceDetail | null> {
  if (!isBackendConfigured) throw new ConfigError();
  const { data, error } = await supabase.rpc('get_place_detail', {
    p_slug: slug,
    p_locale: locale,
  });
  if (error) throw error;
  return data == null ? null : placeDetailSchema.parse(data);
}

export function usePlaceDetail(slug: string | undefined) {
  const { locale } = useI18n();
  return useQuery({
    queryKey: ['place', locale, slug],
    queryFn: () => fetchPlaceDetail(slug!, locale),
    enabled: !!slug,
  });
}

export async function fetchEventDetail(slug: string, locale: Locale): Promise<EventDetail | null> {
  if (!isBackendConfigured) throw new ConfigError();
  const { data, error } = await supabase.rpc('get_event_detail', {
    p_slug: slug,
    p_locale: locale,
  });
  if (error) throw error;
  return data == null ? null : eventDetailSchema.parse(data);
}

export function useEventDetail(slug: string | undefined) {
  const { locale } = useI18n();
  return useQuery({
    queryKey: ['event', locale, slug],
    queryFn: () => fetchEventDetail(slug!, locale),
    enabled: !!slug,
  });
}

export interface EventFilters {
  freeOnly?: boolean;
  /** Bu tarihten önce başlayanlar (ör. "bu hafta") */
  until?: string;
}

const EVENT_PAGE = 20;

export function useUpcomingEvents(filters: EventFilters) {
  const { locale } = useI18n();
  return useInfiniteQuery({
    queryKey: ['events', locale, filters],
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<EventCardRow[]> => {
      if (!isBackendConfigured) throw new ConfigError();
      const { data, error } = await supabase.rpc('get_upcoming_events', {
        p_locale: locale,
        p_free_only: filters.freeOnly ?? false,
        p_until: filters.until,
        p_limit: EVENT_PAGE,
        p_offset: pageParam,
      });
      if (error) throw error;
      return eventCardRowSchema.array().parse(data);
    },
    getNextPageParam: (last, pages) =>
      last.length < EVENT_PAGE ? undefined : pages.length * EVENT_PAGE,
  });
}
