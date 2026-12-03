import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Statik dosyalar ve görseller hariç tüm yollar
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|logo-mark.svg).*)'],
};
