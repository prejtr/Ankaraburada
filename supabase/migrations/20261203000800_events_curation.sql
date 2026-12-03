-- =============================================================================
-- Ankara Burada · 0008 · Etkinlikler, küratör listeleri, ana sayfa, kampanyalar
-- =============================================================================

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  place_id uuid references public.places (id) on delete set null,
  district_id uuid references public.districts (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  location extensions.geography(point, 4326),
  venue_name text check (char_length(venue_name) <= 160),
  starts_at timestamptz not null,
  ends_at timestamptz,
  is_free boolean not null default false,
  price_from numeric(10, 2) check (price_from >= 0),
  ticket_url text check (ticket_url ~* '^https?://'),
  organizer text check (char_length(organizer) <= 160),
  cover_path text,
  status public.content_status not null default 'draft',
  source_type text not null default 'editorial'
    check (source_type in ('editorial', 'official_website', 'business', 'open_data', 'demo')),
  source_url text check (source_url ~* '^https?://'),
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_dates check (ends_at is null or ends_at >= starts_at),
  constraint events_demo_source check (not is_demo or source_type = 'demo')
);
create index events_upcoming_idx on public.events (starts_at) where status = 'published';
create index events_place_idx on public.events (place_id);
create index events_district_idx on public.events (district_id);
create index events_category_idx on public.events (category_id);
create index events_location_gix on public.events using gist (location);

create table public.event_translations (
  event_id uuid not null references public.events (id) on delete cascade,
  locale text not null references public.locales (code),
  title text not null check (char_length(title) between 2 and 160),
  summary text check (char_length(summary) <= 300),
  description text check (char_length(description) <= 8000),
  translation_status public.translation_status not null default 'reviewed',
  search_text text generated always as (public.ab_normalize(title || ' ' || coalesce(summary, ''))) stored,
  primary key (event_id, locale)
);
create index event_translations_search_trgm on public.event_translations
  using gin (search_text extensions.gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- Küratör listeleri: "Hafta sonu önerileri", "Bugün ne yapılır", "Çocuklarla 10 yer"
-- visible_from/visible_until ile zamanlanabilir.
-- -----------------------------------------------------------------------------
create table public.curated_lists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  cover_path text,
  status public.content_status not null default 'draft',
  visible_from timestamptz,
  visible_until timestamptz,
  sort_order smallint not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.curated_list_translations (
  list_id uuid not null references public.curated_lists (id) on delete cascade,
  locale text not null references public.locales (code),
  title text not null check (char_length(title) between 2 and 120),
  description text check (char_length(description) <= 1000),
  primary key (list_id, locale)
);

create table public.curated_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.curated_lists (id) on delete cascade,
  place_id uuid references public.places (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  sort_order smallint not null default 0,
  constraint curated_item_target check ((place_id is null) <> (event_id is null))
);
create index curated_list_items_list_idx on public.curated_list_items (list_id, sort_order);

-- Ana sayfa bölümleri ve sırası (admin panelinden yönetilir)
create table public.home_sections (
  key text primary key check (key ~ '^[a-z_]+$'),
  kind text not null check (kind in (
    'search', 'categories', 'featured', 'today', 'weekend', 'upcoming_events',
    'popular', 'newly_added', 'sponsored', 'curated_list', 'ad_slot'
  )),
  curated_list_id uuid references public.curated_lists (id) on delete set null,
  ad_placement_key text,
  sort_order smallint not null default 0,
  is_enabled boolean not null default true,
  item_limit smallint not null default 10 check (item_limit between 1 and 30),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- İşletme kampanyaları (moderasyondan geçer)
-- -----------------------------------------------------------------------------
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_accounts (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.promo_status not null default 'pending',
  image_path text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint campaigns_dates check (ends_at > starts_at)
);
create index campaigns_place_active_idx on public.campaigns (place_id, starts_at, ends_at) where status = 'active';
create index campaigns_business_idx on public.campaigns (business_id);

create table public.campaign_translations (
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  locale text not null references public.locales (code),
  title text not null check (char_length(title) between 2 and 100),
  body text check (char_length(body) <= 1000),
  primary key (campaign_id, locale)
);

-- -----------------------------------------------------------------------------
-- Trigger'lar
-- -----------------------------------------------------------------------------
create trigger events_updated_at before update on public.events
  for each row execute function private.set_updated_at();
create trigger curated_lists_updated_at before update on public.curated_lists
  for each row execute function private.set_updated_at();
create trigger home_sections_updated_at before update on public.home_sections
  for each row execute function private.set_updated_at();
create trigger campaigns_updated_at before update on public.campaigns
  for each row execute function private.set_updated_at();
create trigger events_audit after insert or update or delete on public.events
  for each row execute function private.audit_row();
create trigger campaigns_audit after insert or update or delete on public.campaigns
  for each row execute function private.audit_row();

-- İşletme kampanyanın durumunu kendisi "active" yapamaz.
create or replace function private.guard_campaign()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Sistem bağlamı (SECURITY DEFINER RPC'ler, trigger'lar, service_role) korumadan muaftır;
  -- bu fonksiyonlar kendi yetki kontrollerini yapar.
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if private.has_permission('campaigns.moderate') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
    return new;
  end if;

  -- İşletmenin yapabileceği durum geçişleri: duraklat, devam ettir (önceden onaylıysa), bitir.
  if new.status is distinct from old.status and not (
       (old.status = 'active' and new.status in ('paused', 'ended'))
    or (old.status = 'paused' and new.status in ('active', 'ended'))
    or (old.status = 'pending' and new.status = 'ended')
    or (old.status in ('active', 'paused') and new.status = 'pending') -- yeniden onaya gönderme
  ) then
    raise exception 'ERR_PROTECTED_FIELD: kampanya durumu onay gerektirir' using errcode = '42501';
  end if;

  -- Onaylı kampanyanın tarihleri veya görseli değişirse yeniden onaya gider.
  if old.status in ('active', 'paused') and new.status <> 'ended'
     and (new.starts_at, new.ends_at, new.image_path) is distinct from (old.starts_at, old.ends_at, old.image_path) then
    new.status := 'pending';
  end if;
  return new;
end;
$$;
create trigger campaigns_guard before insert or update on public.campaigns
  for each row execute function private.guard_campaign();

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.events enable row level security;
alter table public.event_translations enable row level security;
alter table public.curated_lists enable row level security;
alter table public.curated_list_translations enable row level security;
alter table public.curated_list_items enable row level security;
alter table public.home_sections enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_translations enable row level security;

create policy events_read on public.events for select
  using (status = 'published' or (select private.has_permission('events.manage')));
create policy events_write on public.events for all
  using ((select private.has_permission('events.manage')))
  with check ((select private.has_permission('events.manage')));

create policy event_translations_read on public.event_translations for select
  using (exists (select 1 from public.events e where e.id = event_id
    and (e.status = 'published' or (select private.has_permission('events.manage')))));
create policy event_translations_write on public.event_translations for all
  using ((select private.has_permission('events.manage')))
  with check ((select private.has_permission('events.manage')));

create policy curated_lists_read on public.curated_lists for select
  using (
    (status = 'published' and (visible_from is null or visible_from <= now())
      and (visible_until is null or visible_until > now()))
    or (select private.has_permission('curation.manage'))
  );
create policy curated_lists_write on public.curated_lists for all
  using ((select private.has_permission('curation.manage')))
  with check ((select private.has_permission('curation.manage')));

create policy curated_list_translations_read on public.curated_list_translations for select using (true);
create policy curated_list_translations_write on public.curated_list_translations for all
  using ((select private.has_permission('curation.manage')))
  with check ((select private.has_permission('curation.manage')));

-- Öğeler: liste görünürse öğe de görünür (öğenin mekanı/etkinliği kendi RLS'iyle ayrıca süzülür).
create policy curated_list_items_read on public.curated_list_items for select
  using (exists (select 1 from public.curated_lists l where l.id = list_id));
create policy curated_list_items_write on public.curated_list_items for all
  using ((select private.has_permission('curation.manage')))
  with check ((select private.has_permission('curation.manage')));

create policy home_sections_read on public.home_sections for select using (true);
create policy home_sections_write on public.home_sections for all
  using ((select private.has_permission('curation.manage')))
  with check ((select private.has_permission('curation.manage')));

create policy campaigns_read on public.campaigns for select
  using (
    (status = 'active' and now() between starts_at and ends_at and (select private.place_is_public(place_id)))
    or (select private.is_business_member(business_id))
    or (select private.has_permission('campaigns.moderate'))
  );
create policy campaigns_insert on public.campaigns for insert
  with check (
    (select private.has_permission('campaigns.moderate'))
    or (
      (select private.is_business_member(business_id))
      and exists (select 1 from public.places p where p.id = place_id and p.business_id = campaigns.business_id)
    )
  );
create policy campaigns_update on public.campaigns for update
  using ((select private.is_business_member(business_id)) or (select private.has_permission('campaigns.moderate')))
  with check ((select private.is_business_member(business_id)) or (select private.has_permission('campaigns.moderate')));
create policy campaigns_delete on public.campaigns for delete
  using ((select private.is_business_member(business_id, 'manager')) or (select private.has_permission('campaigns.moderate')));

create policy campaign_translations_read on public.campaign_translations for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id));
create policy campaign_translations_write on public.campaign_translations for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id
    and ((select private.is_business_member(c.business_id)) or (select private.has_permission('campaigns.moderate')))))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id
    and ((select private.is_business_member(c.business_id)) or (select private.has_permission('campaigns.moderate')))));

-- Onaylı kampanyanın metni işletme tarafından değişirse kampanya yeniden onaya gider.
create or replace function private.campaign_text_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_permission('campaigns.moderate') then
    update public.campaigns set status = 'pending'
     where id = coalesce(new.campaign_id, old.campaign_id) and status in ('active', 'paused');
  end if;
  return null;
end;
$$;
create trigger campaign_translations_reapprove after insert or update or delete on public.campaign_translations
  for each row execute function private.campaign_text_changed();
