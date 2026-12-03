import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export type MemberRole = 'owner' | 'manager' | 'editor';

export interface MyBusiness {
  id: string;
  display_name: string;
  status: 'active' | 'suspended';
  verified_at: string | null;
  role: MemberRole;
  place_count: number;
  pending_claims: number;
}

export const ROLE_LABELS: Record<MemberRole, string> = {
  owner: 'Sahip',
  manager: 'Yönetici',
  editor: 'Editör',
};

const RANK: Record<MemberRole, number> = { editor: 0, manager: 1, owner: 2 };
export const atLeast = (role: MemberRole, min: MemberRole) => RANK[role] >= RANK[min];

export const BUSINESS_COOKIE = 'ab_business';

export const getUser = cache(async () => {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  return user;
});

export const getMyBusinesses = cache(async (): Promise<MyBusiness[]> => {
  const db = await createClient();
  const { data } = await db.rpc('get_my_businesses');
  return (data as unknown as MyBusiness[] | null) ?? [];
});

/** Çerezde seçili işletme (geçerli değilse ilk işletme). Erişim yetkisi veritabanında ayrıca denetlenir. */
export const getActiveBusiness = cache(async (): Promise<MyBusiness | null> => {
  const list = await getMyBusinesses();
  if (list.length === 0) return null;
  const chosen = (await cookies()).get(BUSINESS_COOKIE)?.value;
  return list.find((b) => b.id === chosen) ?? list[0]!;
});

/** Sayfa koruması: girişsiz → /login, işletmesiz → /onboarding, yetersiz rol → özet. */
export async function requireBusiness(min: MemberRole = 'editor') {
  const user = await getUser();
  if (!user) redirect('/login');
  const business = await getActiveBusiness();
  if (!business) redirect('/onboarding');
  if (business.status === 'suspended') redirect('/suspended');
  if (!atLeast(business.role, min))
    redirect('/?error=' + encodeURIComponent('Bu sayfa için yetkiniz yok.'));
  return { user, business };
}
