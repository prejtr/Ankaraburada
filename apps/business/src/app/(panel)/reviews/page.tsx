import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { Badge, Card, EmptyState, Notice, PageHeader, Pagination, Textarea } from '@/components/ui';
import { requireBusiness } from '@/lib/business';
import { getDashboard } from '@/lib/dashboard';
import { fmtDate } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { deleteReply, replyReview } from './actions';

export const metadata: Metadata = { title: 'Yorumlar' };
const LIMIT = 20;

export default async function ReviewsPage({ searchParams }: PageProps<'/reviews'>) {
  const { business } = await requireBusiness();
  const sp = await searchParams;
  const unreplied = sp.filter === 'unreplied';
  const offset = Math.max(0, Number(sp.offset) || 0);
  const db = await createClient();
  const [{ data }, dash] = await Promise.all([
    db.rpc('business_list_reviews', {
      p_business: business.id,
      p_unreplied: unreplied,
      p_limit: LIMIT,
      p_offset: offset,
    }),
    getDashboard(business.id),
  ]);
  const rows = data ?? [];
  const total = Number(rows[0]?.total_count ?? 0);
  const canReply = dash?.features.review_replies === true;

  const tab = (value: string | null, label: string) => {
    const active = (value === 'unreplied') === unreplied;
    return (
      <Link
        href={value ? `/reviews?filter=${value}` : '/reviews'}
        aria-current={active ? 'page' : undefined}
        className={`rounded-full px-3 py-1 text-sm ${active ? 'bg-primary text-primary-foreground' : 'border border-border'}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <PageHeader
        title="Yorumlar"
        description="Ziyaretçi yorumlarına işletme adına yanıt verin. Yanıtlar mekan sayfasında yorumun altında görünür."
      />
      <div className="mb-4 flex gap-2">
        {tab(null, 'Tümü')}
        {tab('unreplied', `Yanıt bekleyen (${dash?.counts.unreplied_reviews ?? 0})`)}
      </div>
      {sp.replied ? (
        <div className="mb-4">
          <Notice tone="success">Yanıtınız yayımlandı.</Notice>
        </div>
      ) : null}
      {!canReply ? (
        <div className="mb-4">
          <Notice tone="info">Paketiniz yorum yanıtlamayı kapsamıyor.</Notice>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState title={unreplied ? 'Yanıt bekleyen yorum yok' : 'Henüz yorum yok'} />
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">{r.author_name}</span>
                <span aria-label={`${r.rating} yıldız`} className="text-accent">
                  {'★'.repeat(r.rating)}
                  <span className="text-border">{'★'.repeat(5 - r.rating)}</span>
                </span>
                <span className="text-muted">
                  {fmtDate(r.created_at)} · {r.place_name}
                </span>
                {r.locale === 'en' ? <Badge tone="draft">EN</Badge> : null}
              </div>
              <p className="mt-2 whitespace-pre-line">{r.body}</p>
              {r.reply_body ? (
                <div className="mt-3 rounded-xl bg-background p-3 text-sm">
                  <p className="font-semibold">
                    İşletme yanıtı{' '}
                    {r.reply_status !== 'published' ? (
                      <Badge tone={r.reply_status ?? 'hidden'} />
                    ) : null}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{r.reply_body}</p>
                </div>
              ) : null}
              {canReply ? (
                <details className="mt-3" open={!r.reply_body && unreplied}>
                  <summary className="cursor-pointer text-sm font-semibold text-primary">
                    {r.reply_body ? 'Yanıtı düzenle' : 'Yanıt yaz'}
                  </summary>
                  <div className="mt-3 flex flex-col gap-3">
                    <ActionForm
                      fn={replyReview}
                      submit={r.reply_body ? 'Yanıtı güncelle' : 'Yanıtı yayımla'}
                    >
                      <input type="hidden" name="review_id" value={r.id} />
                      <Textarea
                        name="body"
                        rows={3}
                        defaultValue={r.reply_body ?? ''}
                        required
                        minLength={2}
                        maxLength={1000}
                        aria-label="Yanıt"
                        placeholder="Nazik ve kişisel bilgi içermeyen bir yanıt yazın."
                      />
                    </ActionForm>
                    {r.reply_body ? (
                      <ActionForm fn={deleteReply} submit="Yanıtı sil" pendingLabel="Siliniyor…">
                        <input type="hidden" name="review_id" value={r.id} />
                      </ActionForm>
                    ) : null}
                  </div>
                </details>
              ) : null}
            </Card>
          ))}
        </div>
      )}
      <Pagination
        total={total}
        limit={LIMIT}
        offset={offset}
        hrefFor={(o) => `/reviews?${unreplied ? 'filter=unreplied&' : ''}offset=${o}`}
      />
    </>
  );
}
