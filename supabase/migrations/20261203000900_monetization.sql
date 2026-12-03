-- =============================================================================
-- Ankara Burada · 0009 · Sahiplik başvuruları, paketler, ödemeler, reklam, sponsorluk
--
-- ÖDEME NOTU: Gerçek ödeme sağlayıcısı henüz entegre DEĞİL. payments.provider
-- şimdilik yalnızca 'manual' (admin tarafından girilen havale/EFT kaydı) olabilir.
-- Sağlayıcı (ör. iyzico) onaylandığında check kısıtı genişletilecek.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Sahiplik başvuruları
-- -----------------------------------------------------------------------------
create table public.business_claims (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_accounts (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  submitted_by uuid not null references public.profiles (id) on delete cascade,
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  contact_phone text not null check (contact_phone ~ '^\+?[0-9 ()-]{7,20}$'),
  role_at_business text check (char_length(role_at_business) <= 80),
  evidence_paths text[] not null default '{}' check (cardinality(evidence_paths) <= 5),
  note text check (char_length(note) <= 1000),
  status public.request_status not null default 'pending',
  verification_method text check (verification_method in ('document', 'phone_callback', 'email_domain', 'site_visit')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);
create index business_claims_status_idx on public.business_claims (status, created_at);
create index business_claims_place_idx on public.business_claims (place_id);
create index business_claims_business_idx on public.business_claims (business_id);
create unique index business_claims_one_pending on public.business_claims (business_id, place_id)
  where status = 'pending';

create trigger business_claims_audit after insert or update or delete on public.business_claims
  for each row execute function private.audit_row();

-- -----------------------------------------------------------------------------
-- Abonelik paketleri
-- features örneği: {"max_photos": 30, "campaigns_per_month": 4, "analytics": true,
--                   "review_replies": true, "priority_listing": false}
-- -----------------------------------------------------------------------------
create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]+$'),
  price numeric(10, 2) not null check (price >= 0),
  currency text not null default 'TRY',
  billing_interval text not null check (billing_interval in ('month', 'year')),
  features jsonb not null default '{}'::jsonb check (jsonb_typeof(features) = 'object'),
  is_active boolean not null default true,
  is_public boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscription_plan_translations (
  plan_id uuid not null references public.subscription_plans (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null,
  description text,
  primary key (plan_id, locale)
);

create table public.business_subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_accounts (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id) on delete restrict,
  status public.subscription_status not null,
  current_period_start timestamptz not null,
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  provider text not null default 'manual',
  provider_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_subscriptions_period check (current_period_end > current_period_start)
);
create index business_subscriptions_business_idx on public.business_subscriptions (business_id);
create unique index business_subscriptions_one_live on public.business_subscriptions (business_id)
  where status in ('trialing', 'active', 'past_due');
create index business_subscriptions_period_end_idx on public.business_subscriptions (current_period_end)
  where status in ('trialing', 'active', 'past_due');

-- -----------------------------------------------------------------------------
-- Ödemeler (sağlayıcıdan bağımsız)
-- -----------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.business_accounts (id) on delete set null,
  payer_name text, -- işletme hesabı olmayan reklamverenler için
  purpose public.payment_purpose not null,
  reference_id uuid, -- business_subscriptions / sponsored_places / advertisements id
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'TRY' check (currency ~ '^[A-Z]{3}$'),
  status public.payment_status not null default 'pending',
  provider text not null default 'manual' check (provider in ('manual')),
  provider_payment_id text,
  paid_at timestamptz,
  recorded_by uuid references public.profiles (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_payment_id),
  constraint payments_payer check (business_id is not null or payer_name is not null),
  constraint payments_paid_at check (status <> 'succeeded' or paid_at is not null)
);
create index payments_business_idx on public.payments (business_id, created_at desc);
create index payments_reference_idx on public.payments (purpose, reference_id);

-- Sağlayıcı webhook'larının ham kaydı (idempotency + hata ayıklama)
create table public.payment_provider_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_id text not null,
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text,
  unique (provider, event_id)
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete restrict,
  invoice_number text unique,
  issued_at timestamptz,
  pdf_path text,
  status text not null default 'pending' check (status in ('pending', 'issued', 'cancelled')),
  created_at timestamptz not null default now()
);
create index invoices_payment_idx on public.invoices (payment_id);

-- -----------------------------------------------------------------------------
-- Reklam yerleşimleri ve reklamlar
-- -----------------------------------------------------------------------------
create table public.ad_placements (
  key text primary key check (key ~ '^[a-z_]+$'),
  description text not null,
  format text not null check (format in ('banner', 'card', 'hero')),
  max_active smallint not null default 5 check (max_active > 0),
  inline_every smallint check (inline_every > 0), -- liste içi: her N kartta bir
  is_enabled boolean not null default true
);

create table public.advertisements (
  id uuid primary key default gen_random_uuid(),
  placement_key text not null references public.ad_placements (key) on delete restrict,
  business_id uuid references public.business_accounts (id) on delete set null,
  advertiser_name text not null check (char_length(advertiser_name) between 2 and 120),
  target_category_id uuid references public.categories (id) on delete set null,
  target_district_id uuid references public.districts (id) on delete set null,
  target_locale text references public.locales (code),
  image_path text not null,
  link_type text not null check (link_type in ('place', 'event', 'url')),
  place_id uuid references public.places (id) on delete set null,
  event_id uuid references public.events (id) on delete set null,
  url text check (url ~* '^https://'),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.promo_status not null default 'draft',
  weight smallint not null default 1 check (weight between 1 and 100),
  daily_impression_cap integer check (daily_impression_cap > 0),
  payment_id uuid references public.payments (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advertisements_dates check (ends_at > starts_at),
  constraint advertisements_link check (
    (link_type = 'place' and place_id is not null)
    or (link_type = 'event' and event_id is not null)
    or (link_type = 'url' and url is not null)
  )
);
create index advertisements_serving_idx on public.advertisements (placement_key, starts_at, ends_at)
  where status = 'active';
create index advertisements_business_idx on public.advertisements (business_id);

create table public.advertisement_translations (
  ad_id uuid not null references public.advertisements (id) on delete cascade,
  locale text not null references public.locales (code),
  title text not null check (char_length(title) <= 80),
  cta_label text check (char_length(cta_label) <= 30),
  primary key (ad_id, locale)
);

-- -----------------------------------------------------------------------------
-- Sponsorlu mekanlar (her zaman "Sponsorlu" etiketiyle gösterilir)
-- -----------------------------------------------------------------------------
create table public.sponsored_places (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  scope text not null check (scope in ('home', 'category', 'district', 'search')),
  category_id uuid references public.categories (id) on delete cascade,
  district_id uuid references public.districts (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  priority smallint not null default 0,
  status public.promo_status not null default 'draft',
  daily_impression_cap integer check (daily_impression_cap > 0),
  payment_id uuid references public.payments (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sponsored_dates check (ends_at > starts_at),
  constraint sponsored_scope check (
    (scope = 'category' and category_id is not null)
    or (scope = 'district' and district_id is not null)
    or scope in ('home', 'search')
  )
);
create index sponsored_places_serving_idx on public.sponsored_places (scope, starts_at, ends_at)
  where status = 'active';
create index sponsored_places_place_idx on public.sponsored_places (place_id);

-- -----------------------------------------------------------------------------
-- Ölçüm: ham olaylar (yalnızca Edge Function yazar) → günlük özet (pg_cron)
-- -----------------------------------------------------------------------------
create table public.ad_events_raw (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('impression', 'click')),
  subject_type text not null check (subject_type in ('advertisement', 'sponsored_place')),
  subject_id uuid not null,
  placement_key text,
  device_hash text not null,
  user_id uuid,
  created_at timestamptz not null default now()
);
create index ad_events_raw_created_idx on public.ad_events_raw (created_at);
create index ad_events_raw_dedupe_idx on public.ad_events_raw (subject_id, device_hash, kind, created_at desc);

create table public.ad_stats_daily (
  day date not null,
  subject_type text not null check (subject_type in ('advertisement', 'sponsored_place')),
  subject_id uuid not null,
  impressions integer not null default 0,
  clicks integer not null default 0,
  primary key (day, subject_type, subject_id)
);
create index ad_stats_daily_subject_idx on public.ad_stats_daily (subject_id, day desc);

create table public.place_stats_daily (
  day date not null,
  place_id uuid not null references public.places (id) on delete cascade,
  views integer not null default 0,
  favorites integer not null default 0,
  direction_clicks integer not null default 0,
  phone_clicks integer not null default 0,
  website_clicks integer not null default 0,
  primary key (day, place_id)
);
create index place_stats_daily_place_idx on public.place_stats_daily (place_id, day desc);

-- -----------------------------------------------------------------------------
-- Trigger'lar
-- -----------------------------------------------------------------------------
create trigger subscription_plans_updated_at before update on public.subscription_plans
  for each row execute function private.set_updated_at();
create trigger business_subscriptions_updated_at before update on public.business_subscriptions
  for each row execute function private.set_updated_at();
create trigger payments_updated_at before update on public.payments
  for each row execute function private.set_updated_at();
create trigger advertisements_updated_at before update on public.advertisements
  for each row execute function private.set_updated_at();
create trigger sponsored_places_updated_at before update on public.sponsored_places
  for each row execute function private.set_updated_at();

do $$
declare t text;
begin
  foreach t in array array['subscription_plans', 'business_subscriptions', 'payments', 'invoices',
                           'advertisements', 'sponsored_places', 'ad_placements'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.audit_row()', t || '_audit', t);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.business_claims enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscription_plan_translations enable row level security;
alter table public.business_subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.payment_provider_events enable row level security;
alter table public.invoices enable row level security;
alter table public.ad_placements enable row level security;
alter table public.advertisements enable row level security;
alter table public.advertisement_translations enable row level security;
alter table public.sponsored_places enable row level security;
alter table public.ad_events_raw enable row level security;
alter table public.ad_stats_daily enable row level security;
alter table public.place_stats_daily enable row level security;

-- Sahiplik başvuruları
create policy business_claims_read on public.business_claims for select
  using ((select private.is_business_member(business_id)) or (select private.has_permission('claims.review')));
create policy business_claims_insert on public.business_claims for insert
  with check (
    submitted_by = (select auth.uid())
    and status = 'pending'
    and (select private.is_business_member(business_id, 'owner'))
    and (select private.place_is_public(place_id))
  );
revoke update, delete on public.business_claims from anon, authenticated;

-- Paketler: herkese açık olanları herkes görür (fiyat sayfası)
create policy subscription_plans_read on public.subscription_plans for select
  using ((is_active and is_public) or (select private.has_permission('billing.manage')));
create policy subscription_plans_write on public.subscription_plans for all
  using ((select private.has_permission('billing.manage')))
  with check ((select private.has_permission('billing.manage')));
create policy subscription_plan_translations_read on public.subscription_plan_translations for select using (true);
create policy subscription_plan_translations_write on public.subscription_plan_translations for all
  using ((select private.has_permission('billing.manage')))
  with check ((select private.has_permission('billing.manage')));

-- Abonelik ve ödemeler: işletme sahibi/yöneticisi okur, yalnızca personel/sistem yazar
create policy business_subscriptions_read on public.business_subscriptions for select
  using ((select private.is_business_member(business_id, 'manager')) or (select private.has_permission('billing.manage')));
create policy business_subscriptions_write on public.business_subscriptions for all
  using ((select private.has_permission('billing.manage')))
  with check ((select private.has_permission('billing.manage')));

create policy payments_read on public.payments for select
  using (
    (business_id is not null and (select private.is_business_member(business_id, 'owner')))
    or (select private.has_permission('billing.manage'))
  );
create policy payments_write on public.payments for all
  using ((select private.has_permission('billing.manage')))
  with check ((select private.has_permission('billing.manage')));

create policy invoices_read on public.invoices for select
  using (exists (
    select 1 from public.payments p where p.id = payment_id
      and ((p.business_id is not null and (select private.is_business_member(p.business_id, 'owner')))
           or (select private.has_permission('billing.manage')))
  ));
create policy invoices_write on public.invoices for all
  using ((select private.has_permission('billing.manage')))
  with check ((select private.has_permission('billing.manage')));

-- Webhook kayıtları: yalnızca admin okur; yazma yalnızca service_role (RLS'i aşar)
create policy payment_provider_events_admin on public.payment_provider_events for select
  using ((select private.is_admin()));
revoke insert, update, delete on public.payment_provider_events from anon, authenticated;

-- Reklam
create policy ad_placements_read on public.ad_placements for select using (true);
create policy ad_placements_write on public.ad_placements for all
  using ((select private.has_permission('ads.manage')))
  with check ((select private.has_permission('ads.manage')));

-- Aktif reklamlar herkese açık (sunum RPC'si zaten süzer); işletme kendi reklamlarını görür
create policy advertisements_read on public.advertisements for select
  using (
    (status = 'active' and now() >= starts_at and now() < ends_at)
    or (business_id is not null and (select private.is_business_member(business_id, 'manager')))
    or (select private.has_permission('ads.manage'))
  );
create policy advertisements_write on public.advertisements for all
  using ((select private.has_permission('ads.manage')))
  with check ((select private.has_permission('ads.manage')));

create policy advertisement_translations_read on public.advertisement_translations for select
  using (exists (select 1 from public.advertisements a where a.id = ad_id));
create policy advertisement_translations_write on public.advertisement_translations for all
  using ((select private.has_permission('ads.manage')))
  with check ((select private.has_permission('ads.manage')));

create policy sponsored_places_read on public.sponsored_places for select
  using (
    (status = 'active' and now() >= starts_at and now() < ends_at and (select private.place_is_public(place_id)))
    or (select private.owns_place(place_id, 'manager'))
    or (select private.has_permission('ads.manage'))
  );
create policy sponsored_places_write on public.sponsored_places for all
  using ((select private.has_permission('ads.manage')))
  with check ((select private.has_permission('ads.manage')));

-- Ham olaylar: istemci erişimi yok (yalnızca service_role)
revoke all on public.ad_events_raw from anon, authenticated;

create policy ad_stats_daily_read on public.ad_stats_daily for select
  using (
    (select private.has_permission('ads.manage'))
    or (subject_type = 'advertisement' and exists (
      select 1 from public.advertisements a where a.id = subject_id
        and a.business_id is not null and (select private.is_business_member(a.business_id, 'manager'))))
    or (subject_type = 'sponsored_place' and exists (
      select 1 from public.sponsored_places s where s.id = subject_id
        and (select private.owns_place(s.place_id, 'manager'))))
  );
revoke insert, update, delete on public.ad_stats_daily from anon, authenticated;

create policy place_stats_daily_read on public.place_stats_daily for select
  using ((select private.owns_place(place_id)) or (select private.has_permission('places.manage')));
revoke insert, update, delete on public.place_stats_daily from anon, authenticated;
