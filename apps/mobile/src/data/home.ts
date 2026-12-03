import { useQuery } from '@tanstack/react-query';
import type { Locale } from '@ab/i18n';
import { useI18n } from '@/i18n';
import { isBackendConfigured } from '@/lib/env';
import { ConfigError } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import { homeFeedSchema, type HomeSection } from './schemas';

export async function fetchHomeFeed(locale: Locale): Promise<HomeSection[]> {
  if (!isBackendConfigured) throw new ConfigError();
  const { data, error } = await supabase.rpc('get_home_feed', { p_locale: locale });
  if (error) throw error;
  return homeFeedSchema.parse(data);
}

export function useHomeFeed() {
  const { locale } = useI18n();
  return useQuery({ queryKey: ['home', locale], queryFn: () => fetchHomeFeed(locale) });
}
