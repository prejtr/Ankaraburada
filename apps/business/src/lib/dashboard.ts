import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { MemberRole } from '@/lib/business';

export interface PlanFeatures {
  max_photos?: number;
  campaigns_per_month?: number;
  analytics?: boolean;
  review_replies?: boolean;
  priority_listing?: boolean;
}

export interface DashboardPlace {
  id: string;
  slug: string;
  status: string;
  is_demo: boolean;
  name: string;
  rating_avg: number;
  rating_count: number;
  favorite_count: number;
  last_verified_at: string | null;
  pending_edit: boolean;
}

export interface Dashboard {
  business: {
    id: string;
    display_name: string;
    legal_name: string | null;
    tax_number: string | null;
    tax_office: string | null;
    email: string | null;
    phone: string | null;
    status: string;
    verified_at: string | null;
  };
  role: MemberRole;
  features: PlanFeatures;
  subscription: {
    plan_code: string;
    plan_name: string;
    status: string;
    current_period_end: string;
    cancel_at_period_end: boolean;
  } | null;
  places: DashboardPlace[];
  counts: Record<
    | 'pending_claims'
    | 'pending_edit_requests'
    | 'campaigns_pending'
    | 'campaigns_active'
    | 'pending_photos'
    | 'unreplied_reviews',
    number
  >;
}

export const getDashboard = cache(async (businessId: string): Promise<Dashboard | null> => {
  const db = await createClient();
  const { data } = await db.rpc('business_dashboard', { p_business: businessId });
  return (data as unknown as Dashboard | null) ?? null;
});
