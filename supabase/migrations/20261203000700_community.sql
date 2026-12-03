-- =============================================================================
-- Ankara Burada · 0007 · Yorumlar, favoriler, şikayetler, bildirimler
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Yasaklı ifadeler (otomatik yorum filtresi)
-- -----------------------------------------------------------------------------
create table public.blocked_terms (
  id uuid primary key default gen_random_uuid(),
  term text not null unique check (term = public.ab_normalize(term) and char_length(term) >= 2),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Yorumlar: hemen yayınlanır; link veya yasaklı ifade içeriyorsa onaya düşer.
-- Kullanıcı başına mekan başına tek yorum.
-- -----------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 2000),
  locale text not null references public.locales (code),
  status public.review_status not null default 'published',
  moderation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (place_id, user_id)
);
create index reviews_place_idx on public.reviews (place_id, status, created_at desc);
create index reviews_user_idx on public.reviews (user_id);
create index reviews_pending_idx on public.reviews (created_at) where status = 'pending';

alter table public.place_photos
  add constraint place_photos_review_fk foreign key (review_id) references public.reviews (id) on delete cascade;
create index place_photos_review_idx on public.place_photos (review_id);

create table public.review_replies (
  review_id uuid primary key references public.reviews (id) on delete cascade,
  business_id uuid not null references public.business_accounts (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 2 and 1000),
  status public.review_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index review_replies_business_idx on public.review_replies (business_id);

create trigger reviews_updated_at before update on public.reviews
  for each row execute function private.set_updated_at();
create trigger review_replies_updated_at before update on public.review_replies
  for each row execute function private.set_updated_at();

-- Otomatik filtre: link/e-posta/telefon veya yasaklı ifade → pending
create or replace function private.filter_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_norm text := public.ab_normalize(new.body);
begin
  -- Moderatörlerin verdiği kararları kullanıcı düzenlemesi geri almasın.
  if tg_op = 'UPDATE' and old.status in ('hidden', 'removed') then
    new.status := old.status;
    return new;
  end if;

  if new.body ~* '(https?://|www\.|[a-z0-9-]+\.(com|net|org|tr|io)\b|@[a-z0-9.-]+\.[a-z]{2,})' then
    new.status := 'pending';
    new.moderation_reason := 'auto:link';
  elsif exists (
    select 1 from public.blocked_terms bt
    where v_norm ~ ('(^|[^a-z0-9])' || bt.term || '([^a-z0-9]|$)')
  ) then
    new.status := 'pending';
    new.moderation_reason := 'auto:blocked_term';
  elsif tg_op = 'INSERT' or old.status = 'pending' and old.moderation_reason like 'auto:%' then
    new.status := 'published';
    new.moderation_reason := null;
  end if;
  return new;
end;
$$;
create trigger reviews_filter before insert or update of body on public.reviews
  for each row execute function private.filter_review();

-- Mekan puan ortalamasını güncel tutar (yalnızca yayındaki yorumlar).
create or replace function private.refresh_place_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_place uuid := coalesce(new.place_id, old.place_id);
begin
  update public.places p
     set rating_avg = coalesce(s.avg, 0), rating_count = coalesce(s.cnt, 0)
    from (
      select round(avg(rating)::numeric, 2) as avg, count(*)::int as cnt
      from public.reviews where place_id = v_place and status = 'published'
    ) s
   where p.id = v_place;
  return null;
end;
$$;
create trigger reviews_rating after insert or update of rating, status or delete on public.reviews
  for each row execute function private.refresh_place_rating();

-- -----------------------------------------------------------------------------
-- Favoriler
-- -----------------------------------------------------------------------------
create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
create index favorites_place_idx on public.favorites (place_id);

create or replace function private.refresh_favorite_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.places
     set favorite_count = greatest(0, favorite_count + case when tg_op = 'INSERT' then 1 else -1 end)
   where id = coalesce(new.place_id, old.place_id);
  return null;
end;
$$;
create trigger favorites_count after insert or delete on public.favorites
  for each row execute function private.refresh_favorite_count();

-- -----------------------------------------------------------------------------
-- Şikayetler
-- -----------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type text not null check (target_type in ('place', 'review', 'photo', 'event', 'profile', 'review_reply')),
  target_id uuid not null,
  reason text not null check (reason in ('wrong_info', 'closed_permanently', 'spam', 'offensive', 'copyright', 'other')),
  details text check (char_length(details) <= 1000),
  status public.report_status not null default 'open',
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  resolution_note text,
  created_at timestamptz not null default now()
);
create index reports_status_idx on public.reports (status, created_at);
create index reports_target_idx on public.reports (target_type, target_id);
create unique index reports_one_open_per_user on public.reports (reporter_id, target_type, target_id)
  where status in ('open', 'in_review');

-- -----------------------------------------------------------------------------
-- Bildirimler ve cihazlar
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type ~ '^[a-z_.]+$'),
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android', 'web')),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);

-- -----------------------------------------------------------------------------
-- Hesap silme talepleri (App Store / Google Play zorunluluğu)
-- İşleme Edge Function ile: kişisel veriler silinir, yorumlar "Silinmiş kullanıcı" olur.
-- -----------------------------------------------------------------------------
create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'cancelled')),
  requested_at timestamptz not null default now(),
  processed_at timestamptz
);
create unique index account_deletion_one_pending on public.account_deletion_requests (user_id)
  where status in ('pending', 'processing');

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.blocked_terms enable row level security;
alter table public.reviews enable row level security;
alter table public.review_replies enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;
alter table public.account_deletion_requests enable row level security;

create policy blocked_terms_staff on public.blocked_terms for all
  using ((select private.has_permission('reviews.moderate')))
  with check ((select private.has_permission('reviews.moderate')));

create policy reviews_read on public.reviews for select
  using (
    (status = 'published' and (select private.place_is_public(place_id)))
    or user_id = (select auth.uid())
    or (select private.has_permission('reviews.moderate'))
    or (select private.owns_place(place_id))
  );
create policy reviews_insert on public.reviews for insert
  with check (
    user_id = (select auth.uid())
    and (select private.is_active_user())
    and (select private.place_is_public(place_id))
    and not (select private.owns_place(place_id)) -- işletme kendi mekanına yorum yapamaz
  );
create policy reviews_update_own on public.reviews for update
  using (user_id = (select auth.uid()) and (select private.is_active_user()))
  with check (user_id = (select auth.uid()));
create policy reviews_delete_own on public.reviews for delete
  using (user_id = (select auth.uid()));
-- Kullanıcı yalnızca puan/metin/dil değiştirebilir; durum moderate_review ile değişir.
revoke insert, update on public.reviews from anon, authenticated;
grant insert (place_id, user_id, rating, body, locale) on public.reviews to authenticated;
grant update (rating, body, locale) on public.reviews to authenticated;

create policy review_replies_read on public.review_replies for select
  using (
    status = 'published'
    or (select private.is_business_member(business_id))
    or (select private.has_permission('reviews.moderate'))
  );
create policy review_replies_write on public.review_replies for insert
  with check (
    author_id = (select auth.uid())
    and (select private.is_business_member(business_id))
    and exists (
      select 1 from public.reviews r join public.places p on p.id = r.place_id
      where r.id = review_id and p.business_id = review_replies.business_id
    )
  );
create policy review_replies_update on public.review_replies for update
  using ((select private.is_business_member(business_id)))
  with check ((select private.is_business_member(business_id)));
create policy review_replies_delete on public.review_replies for delete
  using ((select private.is_business_member(business_id)) or (select private.has_permission('reviews.moderate')));
revoke insert, update on public.review_replies from anon, authenticated;
grant insert (review_id, business_id, author_id, body) on public.review_replies to authenticated;
grant update (body) on public.review_replies to authenticated;

create policy favorites_own on public.favorites for all
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.place_is_public(place_id)));

create policy reports_read on public.reports for select
  using (reporter_id = (select auth.uid()) or (select private.has_permission('reports.handle')));
create policy reports_insert on public.reports for insert
  with check (reporter_id = (select auth.uid()) and (select private.is_active_user()) and status = 'open');
revoke update, delete on public.reports from anon, authenticated;

create policy notifications_own_read on public.notifications for select
  using (user_id = (select auth.uid()));
create policy notifications_own_update on public.notifications for update
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_own_delete on public.notifications for delete
  using (user_id = (select auth.uid()));
revoke insert, update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy push_tokens_own on public.push_tokens for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy deletion_requests_own_read on public.account_deletion_requests for select
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy deletion_requests_own_insert on public.account_deletion_requests for insert
  with check (user_id = (select auth.uid()) and status = 'pending');
revoke update, delete on public.account_deletion_requests from anon, authenticated;
