import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export type Permission =
  | 'ads.manage'
  | 'billing.manage'
  | 'businesses.manage'
  | 'campaigns.moderate'
  | 'claims.review'
  | 'curation.manage'
  | 'edit_requests.review'
  | 'events.manage'
  | 'photos.moderate'
  | 'places.manage'
  | 'reports.handle'
  | 'reviews.moderate'
  | 'roles.manage'
  | 'suggestions.review'
  | 'taxonomy.manage'
  | 'users.ban';

export interface Staff {
  userId: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
  roles: string[];
  permissions: Permission[];
}

/** İstek başına bir kez: oturum + roller + etkin izinler (veritabanından). */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.rpc('get_my_staff_context');
  if (error || !data) return null;
  const ctx = data as {
    display_name: string | null;
    is_admin: boolean;
    roles: string[];
    permissions: Permission[];
  };
  return {
    userId: user.id,
    email: user.email ?? '',
    displayName: ctx.display_name ?? user.email ?? '',
    isAdmin: ctx.is_admin,
    roles: ctx.roles,
    permissions: ctx.permissions,
  };
});

export function can(staff: Staff | null, permission: Permission) {
  return !!staff && (staff.isAdmin || staff.permissions.includes(permission));
}

/**
 * Sayfa/işlem başında çağrılır. Girişsizse giriş sayfasına, izni yoksa
 * "yetki yok" sayfasına yönlendirir. Asıl yetki denetimi yine RLS'tedir.
 */
export async function requireStaff(permission?: Permission): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect('/login');
  if (staff.permissions.length === 0) redirect('/no-access');
  if (permission && !can(staff, permission)) redirect('/no-access');
  return staff;
}
