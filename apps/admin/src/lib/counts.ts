import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export type DashboardCounts = Record<string, number>;

export const getCounts = cache(async (): Promise<DashboardCounts> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc('admin_dashboard_counts');
  return (data as DashboardCounts | null) ?? {};
});
