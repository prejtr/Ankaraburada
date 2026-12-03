'use server';

import type { Database } from '@ab/db-types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff, type Permission } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';

type Enums = Database['public']['Enums'];
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const note = (fd: FormData) => s(fd, 'note') || undefined;

/** Ortak akış: yetki → RPC → listeyi tazele → sonuçla aynı sayfaya dön. */
async function run(
  permission: Permission,
  back: string,
  call: (supabase: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{ error: unknown }>,
  done: string,
) {
  await requireStaff(permission);
  const supabase = await createClient();
  const { error } = await call(supabase);
  revalidatePath(back);
  revalidatePath('/', 'layout');
  redirect(`${back}?${new URLSearchParams(error ? { error: errorMessage(error) } : { done })}`);
}

export async function moderateReview(fd: FormData) {
  const status = s(fd, 'decision') as Enums['review_status'];
  await run(
    'reviews.moderate',
    '/moderation/reviews',
    (db) =>
      db.rpc('moderate_review', { p_review: s(fd, 'id'), p_status: status, p_reason: note(fd) }),
    status === 'published' ? 'Yorum yayımlandı.' : 'Yorum gizlendi.',
  );
}

export async function handleReport(fd: FormData) {
  const status = s(fd, 'decision') as Enums['report_status'];
  await run(
    'reports.handle',
    '/moderation/reports',
    (db) => db.rpc('handle_report', { p_report: s(fd, 'id'), p_status: status, p_note: note(fd) }),
    status === 'resolved'
      ? 'Şikayet çözüldü olarak kapatıldı.'
      : status === 'dismissed'
        ? 'Şikayet reddedildi.'
        : 'Şikayet incelemeye alındı.',
  );
}

export async function moderatePhoto(fd: FormData) {
  const approve = s(fd, 'decision') === 'approve';
  await run(
    'photos.moderate',
    '/moderation/photos',
    (db) =>
      db.rpc('moderate_photo', { p_photo: s(fd, 'id'), p_approve: approve, p_reason: note(fd) }),
    approve ? 'Fotoğraf onaylandı.' : 'Fotoğraf reddedildi.',
  );
}

export async function reviewSuggestion(fd: FormData) {
  const status = s(fd, 'decision') as Enums['request_status'];
  await run(
    'suggestions.review',
    '/moderation/suggestions',
    (db) =>
      db.rpc('review_suggestion', {
        p_suggestion: s(fd, 'id'),
        p_status: status,
        p_note: note(fd),
        p_created_place: s(fd, 'created_place') || undefined,
      }),
    status === 'approved' ? 'Öneri onaylandı.' : 'Öneri reddedildi.',
  );
}

export async function reviewClaim(fd: FormData) {
  const approve = s(fd, 'decision') === 'approve';
  await run(
    'claims.review',
    '/moderation/claims',
    (db) =>
      db.rpc('review_claim', {
        p_claim: s(fd, 'id'),
        p_approve: approve,
        p_method: s(fd, 'method') || undefined,
        p_note: note(fd),
      }),
    approve ? 'Sahiplik onaylandı; mekan işletmeye bağlandı.' : 'Başvuru reddedildi.',
  );
}

export async function reviewEditRequest(fd: FormData) {
  const approve = s(fd, 'decision') === 'approve';
  await run(
    'edit_requests.review',
    '/moderation/edit-requests',
    (db) =>
      db.rpc('review_edit_request', {
        p_request: s(fd, 'id'),
        p_approve: approve,
        p_note: note(fd),
      }),
    approve ? 'Değişiklikler mekana uygulandı.' : 'Talep reddedildi.',
  );
}

export async function moderateCampaign(fd: FormData) {
  const approve = s(fd, 'decision') === 'approve';
  await run(
    'campaigns.moderate',
    '/moderation/campaigns',
    (db) =>
      db.rpc('moderate_campaign', {
        p_campaign: s(fd, 'id'),
        p_approve: approve,
        p_note: note(fd),
      }),
    approve ? 'Kampanya onaylandı.' : 'Kampanya reddedildi.',
  );
}
