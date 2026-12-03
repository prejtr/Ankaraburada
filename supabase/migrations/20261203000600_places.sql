-- =============================================================================
-- Ankara Burada · 0006 · Mekanlar ve bağlı tablolar
-- =============================================================================

create table public.places (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  primary_category_id uuid not null references public.categories (id) on delete restrict,
  district_id uuid not null references public.districts (id) on delete restrict,
  business_id uuid references public.business_accounts (id) on delete set null,
  status public.content_status not null default 'draft',

  location extensions.geography(point, 4326) not null,
  address text not null check (char_length(address) between 5 and 300),
  postal_code text check (postal_code ~ '^[0-9]{5}$'),

  phone text,
  website text check (website ~* '^https?://'),
  email text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),

  is_free boolean not null default false,
  price_note_required boolean not null default false,
  cover_photo_id uuid, -- FK aşağıda (place_photos oluşturulduktan sonra)

  rating_avg numeric(3, 2) not null default 0 check (rating_avg between 0 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  favorite_count integer not null default 0 check (favorite_count >= 0),

  -- Bilgi kaynağı ve doğrulama (zorunlu şeffaflık)
  source_type text not null default 'editorial'
    check (source_type in ('editorial', 'official_website', 'business', 'user_suggestion', 'open_data', 'demo')),
  source_url text check (source_url ~* '^https?://'),
  last_verified_at timestamptz,
  last_verified_by uuid references public.profiles (id) on delete set null,

  is_demo boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  constraint places_demo_source check (not is_demo or source_type = 'demo'),
  constraint places_published_needs_date check (status <> 'published' or published_at is not null)
);

create index places_location_gix on public.places using gist (location);
create index places_category_idx on public.places (primary_category_id) where deleted_at is null;
create index places_district_idx on public.places (district_id) where deleted_at is null;
create index places_business_idx on public.places (business_id);
create index places_status_idx on public.places (status, published_at desc) where deleted_at is null;
create index places_rating_idx on public.places (rating_avg desc, rating_count desc) where status = 'published';

comment on column public.places.is_demo is 'Demo içerik. Uygulamada "Demo" rozetiyle gösterilir; canlı ortama yüklenmez.';

-- -----------------------------------------------------------------------------
-- Çeviriler + arama vektörü
-- -----------------------------------------------------------------------------
create table public.place_translations (
  place_id uuid not null references public.places (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null check (char_length(name) between 2 and 120),
  short_description text check (char_length(short_description) <= 200),
  description text check (char_length(description) <= 8000),
  directions_note text check (char_length(directions_note) <= 500),
  translation_status public.translation_status not null default 'reviewed',
  search_text text generated always as (
    public.ab_normalize(name || ' ' || coalesce(short_description, ''))
  ) stored,
  updated_at timestamptz not null default now(),
  primary key (place_id, locale)
);
create index place_translations_search_trgm on public.place_translations
  using gin (search_text extensions.gin_trgm_ops);
create index place_translations_locale_idx on public.place_translations (locale);

-- -----------------------------------------------------------------------------
-- Ek kategoriler, etiketler, olanaklar, özel alan değerleri
-- -----------------------------------------------------------------------------
create table public.place_categories (
  place_id uuid not null references public.places (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (place_id, category_id)
);
create index place_categories_category_idx on public.place_categories (category_id);

create table public.place_tags (
  place_id uuid not null references public.places (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (place_id, tag_id)
);
create index place_tags_tag_idx on public.place_tags (tag_id);

create table public.place_amenities (
  place_id uuid not null references public.places (id) on delete cascade,
  amenity_id uuid not null references public.amenities (id) on delete cascade,
  note text check (char_length(note) <= 200),
  primary key (place_id, amenity_id)
);
create index place_amenities_amenity_idx on public.place_amenities (amenity_id);

create table public.place_attribute_values (
  place_id uuid not null references public.places (id) on delete cascade,
  attribute_id uuid not null references public.attribute_definitions (id) on delete cascade,
  value jsonb not null,
  primary key (place_id, attribute_id)
);
create index place_attribute_values_attr_idx on public.place_attribute_values (attribute_id, value);

-- Değerin, alan tanımındaki tipe uygunluğunu doğrular.
create or replace function private.validate_attribute_value()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  d public.attribute_definitions;
  n numeric;
begin
  select * into d from public.attribute_definitions where id = new.attribute_id;
  case d.type
    when 'boolean' then
      if jsonb_typeof(new.value) <> 'boolean' then raise exception 'ERR_ATTR_TYPE: % boolean olmalı', d.key; end if;
    when 'integer', 'number' then
      if jsonb_typeof(new.value) <> 'number' then raise exception 'ERR_ATTR_TYPE: % sayı olmalı', d.key; end if;
      n := (new.value #>> '{}')::numeric;
      if d.type = 'integer' and n <> trunc(n) then raise exception 'ERR_ATTR_TYPE: % tam sayı olmalı', d.key; end if;
      if (d.min_value is not null and n < d.min_value) or (d.max_value is not null and n > d.max_value) then
        raise exception 'ERR_ATTR_RANGE: % aralık dışında', d.key;
      end if;
    when 'text' then
      if jsonb_typeof(new.value) <> 'string' or char_length(new.value #>> '{}') > 500 then
        raise exception 'ERR_ATTR_TYPE: % metin olmalı (en fazla 500 karakter)', d.key;
      end if;
    when 'enum' then
      if jsonb_typeof(new.value) <> 'string' or not ((new.value #>> '{}') = any (d.enum_options)) then
        raise exception 'ERR_ATTR_ENUM: % geçersiz seçenek', d.key;
      end if;
  end case;
  return new;
end;
$$;
create trigger place_attribute_values_validate before insert or update on public.place_attribute_values
  for each row execute function private.validate_attribute_value();

-- -----------------------------------------------------------------------------
-- Çalışma saatleri (Europe/Istanbul yerel saat). closes <= opens → ertesi güne taşar.
-- -----------------------------------------------------------------------------
create table public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- 1 = Pazartesi
  opens time not null,
  closes time not null,
  unique (place_id, weekday, opens)
);
create index opening_hours_place_idx on public.opening_hours (place_id, weekday);

create table public.opening_hour_exceptions (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  date date not null,
  is_closed boolean not null default true,
  opens time,
  closes time,
  note text check (char_length(note) <= 200),
  unique (place_id, date),
  constraint exception_hours check (is_closed or (opens is not null and closes is not null))
);

-- -----------------------------------------------------------------------------
-- Giriş ücretleri
-- -----------------------------------------------------------------------------
create table public.place_prices (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  amount numeric(10, 2) check (amount >= 0), -- null = "bilgi için arayın"
  currency text not null default 'TRY' check (currency ~ '^[A-Z]{3}$'),
  sort_order smallint not null default 0,
  valid_from date,
  valid_until date,
  updated_at timestamptz not null default now()
);
create index place_prices_place_idx on public.place_prices (place_id);

create table public.place_price_translations (
  price_id uuid not null references public.place_prices (id) on delete cascade,
  locale text not null references public.locales (code),
  label text not null check (char_length(label) <= 80), -- "Tam", "Öğrenci", "Müzekart"
  note text check (char_length(note) <= 200),
  primary key (price_id, locale)
);

-- -----------------------------------------------------------------------------
-- Fotoğraflar (editoryal, işletme ve kullanıcı). Kullanıcı/işletme fotoğrafları
-- moderasyondan geçmeden yayınlanmaz.
-- -----------------------------------------------------------------------------
create table public.place_photos (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  review_id uuid, -- FK reviews oluşturulunca eklenir
  uploaded_by uuid references public.profiles (id) on delete set null,
  source public.photo_source not null,
  storage_bucket text not null default 'place-media',
  storage_path text not null,
  width integer check (width > 0),
  height integer check (height > 0),
  blurhash text,
  caption text check (char_length(caption) <= 200),
  attribution text check (char_length(attribution) <= 200),
  status public.moderation_status not null default 'pending',
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (storage_bucket, storage_path)
);
create index place_photos_place_idx on public.place_photos (place_id, status, sort_order);
create index place_photos_pending_idx on public.place_photos (created_at) where status = 'pending';
create index place_photos_uploader_idx on public.place_photos (uploaded_by);

alter table public.places
  add constraint places_cover_photo_fk foreign key (cover_photo_id)
  references public.place_photos (id) on delete set null;
create index places_cover_photo_idx on public.places (cover_photo_id);

-- -----------------------------------------------------------------------------
-- Doğrulama geçmişi
-- -----------------------------------------------------------------------------
create table public.place_verifications (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  verified_by uuid references public.profiles (id) on delete set null,
  method text not null check (method in ('phone_call', 'site_visit', 'official_source', 'business_confirmed')),
  source_url text,
  note text check (char_length(note) <= 500),
  verified_at timestamptz not null default now()
);
create index place_verifications_place_idx on public.place_verifications (place_id, verified_at desc);

create or replace function private.on_place_verified()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.places
     set last_verified_at = new.verified_at, last_verified_by = new.verified_by
   where id = new.place_id;
  return new;
end;
$$;
create trigger place_verifications_apply after insert on public.place_verifications
  for each row execute function private.on_place_verified();

-- -----------------------------------------------------------------------------
-- Kullanıcı mekan önerileri ve işletme yeni mekan başvuruları
-- -----------------------------------------------------------------------------
create table public.place_suggestions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references public.profiles (id) on delete cascade,
  business_id uuid references public.business_accounts (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  category_id uuid references public.categories (id) on delete set null,
  district_id uuid references public.districts (id) on delete set null,
  address text check (char_length(address) <= 300),
  location extensions.geography(point, 4326),
  note text check (char_length(note) <= 1000),
  status public.request_status not null default 'pending',
  created_place_id uuid references public.places (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);
create index place_suggestions_status_idx on public.place_suggestions (status, created_at);
create index place_suggestions_submitter_idx on public.place_suggestions (submitted_by);

-- -----------------------------------------------------------------------------
-- İşletmenin onay gerektiren düzenleme talepleri
-- changes örneği:
--   {"address": "...", "location": {"lat": 39.9, "lng": 32.8},
--    "primary_category_id": "...", "district_id": "...",
--    "translations": {"tr": {"name": "...", "description": "..."}}}
-- -----------------------------------------------------------------------------
create table public.place_edit_requests (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  business_id uuid not null references public.business_accounts (id) on delete cascade,
  requested_by uuid not null references public.profiles (id) on delete cascade,
  changes jsonb not null check (jsonb_typeof(changes) = 'object' and changes <> '{}'::jsonb),
  status public.request_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);
create index place_edit_requests_status_idx on public.place_edit_requests (status, created_at);
create index place_edit_requests_place_idx on public.place_edit_requests (place_id);

-- -----------------------------------------------------------------------------
-- Yardımcı: kullanıcı bu mekanın sahibi işletmenin üyesi mi?
-- -----------------------------------------------------------------------------
create or replace function private.owns_place(p_place uuid, p_min_role public.business_member_role default 'editor')
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.places p
    where p.id = p_place and p.business_id is not null
      and private.is_business_member(p.business_id, p_min_role)
  );
$$;
revoke all on function private.owns_place(uuid, public.business_member_role) from public;
grant execute on function private.owns_place(uuid, public.business_member_role) to anon, authenticated;

-- Mekan herkese açık mı (yayında ve silinmemiş)?
create or replace function private.place_is_public(p_place uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.places
    where id = p_place and status = 'published' and deleted_at is null
  );
$$;
revoke all on function private.place_is_public(uuid) from public;
grant execute on function private.place_is_public(uuid) to anon, authenticated;

-- Mekanı düzenleyebilir mi (personel veya sahip işletme)?
create or replace function private.can_edit_place(p_place uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_permission('places.manage') or private.owns_place(p_place);
$$;
revoke all on function private.can_edit_place(uuid) from public;
grant execute on function private.can_edit_place(uuid) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- İşletmeler yalnızca serbest alanları doğrudan değiştirebilir. Ad, adres, konum,
-- kategori, ilçe ve açıklama place_edit_requests ile onaya gider.
-- -----------------------------------------------------------------------------
create or replace function private.guard_place_update()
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
  if private.has_permission('places.manage') then
    if new.status = 'published' and new.published_at is null then
      new.published_at := now();
    end if;
    return new;
  end if;

  if new.slug is distinct from old.slug
     or new.primary_category_id is distinct from old.primary_category_id
     or new.district_id is distinct from old.district_id
     or new.business_id is distinct from old.business_id
     or new.status is distinct from old.status
     or new.location::text is distinct from old.location::text
     or new.address is distinct from old.address
     or new.postal_code is distinct from old.postal_code
     or new.rating_avg is distinct from old.rating_avg
     or new.rating_count is distinct from old.rating_count
     or new.favorite_count is distinct from old.favorite_count
     or new.source_type is distinct from old.source_type
     or new.source_url is distinct from old.source_url
     or new.last_verified_at is distinct from old.last_verified_at
     or new.last_verified_by is distinct from old.last_verified_by
     or new.is_demo is distinct from old.is_demo
     or new.published_at is distinct from old.published_at
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at
     or new.deleted_at is distinct from old.deleted_at
  then
    raise exception 'ERR_PROTECTED_FIELD: bu alan onay gerektirir, düzenleme talebi oluşturun'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger places_guard before update on public.places
  for each row execute function private.guard_place_update();
create trigger places_updated_at before update on public.places
  for each row execute function private.set_updated_at();
create trigger place_translations_updated_at before update on public.place_translations
  for each row execute function private.set_updated_at();
create trigger place_prices_updated_at before update on public.place_prices
  for each row execute function private.set_updated_at();

create trigger places_audit after insert or update or delete on public.places
  for each row execute function private.audit_row();
create trigger place_translations_audit after insert or update or delete on public.place_translations
  for each row execute function private.audit_row();

-- Kapak fotoğrafı onaylanmış ve aynı mekana ait olmalı.
create or replace function private.check_cover_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.cover_photo_id is not null and not exists (
    select 1 from public.place_photos
    where id = new.cover_photo_id and place_id = new.id and status = 'approved'
  ) then
    raise exception 'ERR_INVALID_COVER: kapak fotoğrafı bu mekana ait onaylı bir fotoğraf olmalı';
  end if;
  return new;
end;
$$;
create trigger places_cover_check before insert or update of cover_photo_id on public.places
  for each row execute function private.check_cover_photo();

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.places enable row level security;
alter table public.place_translations enable row level security;
alter table public.place_categories enable row level security;
alter table public.place_tags enable row level security;
alter table public.place_amenities enable row level security;
alter table public.place_attribute_values enable row level security;
alter table public.opening_hours enable row level security;
alter table public.opening_hour_exceptions enable row level security;
alter table public.place_prices enable row level security;
alter table public.place_price_translations enable row level security;
alter table public.place_photos enable row level security;
alter table public.place_verifications enable row level security;
alter table public.place_suggestions enable row level security;
alter table public.place_edit_requests enable row level security;

-- places: herkes yayındakini, sahip ve personel hepsini görür.
create policy places_read on public.places for select
  using (
    (status = 'published' and deleted_at is null)
    or (select private.has_permission('places.manage'))
    or (business_id is not null and (select private.is_business_member(business_id)))
  );
create policy places_insert on public.places for insert
  with check ((select private.has_permission('places.manage')));
create policy places_update on public.places for update
  using ((select private.has_permission('places.manage')) or (business_id is not null and (select private.is_business_member(business_id))))
  with check ((select private.has_permission('places.manage')) or (business_id is not null and (select private.is_business_member(business_id))));
create policy places_delete on public.places for delete
  using ((select private.is_admin()));

-- Çeviriler: okuma mekanla aynı; yazma yalnızca personel (işletme → edit request).
create policy place_translations_read on public.place_translations for select
  using ((select private.place_is_public(place_id)) or (select private.can_edit_place(place_id)));
create policy place_translations_write on public.place_translations for all
  using ((select private.has_permission('places.manage')))
  with check ((select private.has_permission('places.manage')));

-- Kategoriler/etiketler: yalnızca personel yazar.
do $$
declare t text;
begin
  foreach t in array array['place_categories', 'place_tags', 'place_attribute_values'] loop
    execute format('create policy %I on public.%I for select using ((select private.place_is_public(place_id)) or (select private.can_edit_place(place_id)))', t || '_read', t);
    execute format('create policy %I on public.%I for all using ((select private.has_permission(''places.manage''))) with check ((select private.has_permission(''places.manage'')))', t || '_write', t);
  end loop;
  -- Olanaklar, saatler, istisnalar ve fiyatlar: işletme de doğrudan düzenleyebilir.
  foreach t in array array['place_amenities', 'opening_hours', 'opening_hour_exceptions', 'place_prices'] loop
    execute format('create policy %I on public.%I for select using ((select private.place_is_public(place_id)) or (select private.can_edit_place(place_id)))', t || '_read', t);
    execute format('create policy %I on public.%I for all using ((select private.can_edit_place(place_id))) with check ((select private.can_edit_place(place_id)))', t || '_write', t);
  end loop;
end;
$$;

create policy place_price_translations_read on public.place_price_translations for select
  using (exists (select 1 from public.place_prices pp where pp.id = price_id
    and ((select private.place_is_public(pp.place_id)) or (select private.can_edit_place(pp.place_id)))));
create policy place_price_translations_write on public.place_price_translations for all
  using (exists (select 1 from public.place_prices pp where pp.id = price_id and (select private.can_edit_place(pp.place_id))))
  with check (exists (select 1 from public.place_prices pp where pp.id = price_id and (select private.can_edit_place(pp.place_id))));

-- Fotoğraflar: onaylılar herkese açık; yükleyen kendi bekleyenini görür.
create policy place_photos_read on public.place_photos for select
  using (
    (status = 'approved' and (select private.place_is_public(place_id)))
    or uploaded_by = (select auth.uid())
    or (select private.has_permission('photos.moderate'))
    or (select private.can_edit_place(place_id))
  );
-- Ekleme: personel (editoryal) veya sahip işletme. Kullanıcı fotoğrafları
-- yükleme Edge Function'ı üzerinden (doğrulama + EXIF temizleme) eklenir.
create policy place_photos_insert on public.place_photos for insert
  with check (
    uploaded_by = (select auth.uid())
    and status = 'pending'
    and (
      (source = 'editorial' and (select private.has_permission('places.manage')))
      or (source = 'business' and (select private.owns_place(place_id)))
    )
  );
create policy place_photos_delete on public.place_photos for delete
  using (
    (uploaded_by = (select auth.uid()) and status = 'pending')
    or (select private.has_permission('photos.moderate'))
    or (select private.owns_place(place_id))
  );
-- Durum değişikliği yalnızca moderate_photo RPC'si ile; sıralama/başlık personel ve sahip.
revoke update on public.place_photos from anon, authenticated;
grant update (sort_order, caption, attribution) on public.place_photos to authenticated;
create policy place_photos_update on public.place_photos for update
  using ((select private.can_edit_place(place_id)))
  with check ((select private.can_edit_place(place_id)));

create policy place_verifications_read on public.place_verifications for select
  using ((select private.has_permission('places.manage')));
create policy place_verifications_insert on public.place_verifications for insert
  with check ((select private.has_permission('places.manage')) and verified_by = (select auth.uid()));

-- Öneriler: kullanıcı kendi önerisini ekler/görür; personel hepsini yönetir.
create policy place_suggestions_read on public.place_suggestions for select
  using (
    submitted_by = (select auth.uid())
    or (business_id is not null and (select private.is_business_member(business_id)))
    or (select private.has_permission('suggestions.review'))
  );
create policy place_suggestions_insert on public.place_suggestions for insert
  with check (
    submitted_by = (select auth.uid())
    and (select private.is_active_user())
    and status = 'pending'
    and (business_id is null or (select private.is_business_member(business_id)))
  );
revoke update, delete on public.place_suggestions from anon, authenticated;

-- Düzenleme talepleri
create policy place_edit_requests_read on public.place_edit_requests for select
  using ((select private.is_business_member(business_id)) or (select private.has_permission('edit_requests.review')));
create policy place_edit_requests_insert on public.place_edit_requests for insert
  with check (
    requested_by = (select auth.uid())
    and status = 'pending'
    and (select private.is_business_member(business_id))
    and exists (select 1 from public.places p where p.id = place_id and p.business_id = place_edit_requests.business_id)
  );
revoke update, delete on public.place_edit_requests from anon, authenticated;
