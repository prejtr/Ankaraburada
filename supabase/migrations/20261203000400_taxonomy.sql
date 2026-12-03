-- =============================================================================
-- Ankara Burada · 0004 · İlçeler, kategoriler, olanaklar, etiketler, özel alanlar
-- Hepsi admin panelinden yönetilir; herkes okuyabilir.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- İlçeler
-- -----------------------------------------------------------------------------
create table public.districts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  center extensions.geography(point, 4326),
  boundary extensions.geography(multipolygon, 4326),
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.district_translations (
  district_id uuid not null references public.districts (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null check (char_length(name) between 1 and 80),
  primary key (district_id, locale)
);

-- -----------------------------------------------------------------------------
-- Kategoriler
-- virtual_filter: "Ücretsiz Gezilecek Yerler" gibi kendi mekanı olmayan, filtre
-- tanımıyla çalışan sanal kategoriler. Örn. {"is_free": true} veya {"tag": "cocuklarla"}
-- -----------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  parent_id uuid references public.categories (id) on delete set null,
  icon text not null default 'map-pin',
  color text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  cover_path text,
  virtual_filter jsonb,
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  show_on_home boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_virtual_filter_object check (
    virtual_filter is null or jsonb_typeof(virtual_filter) = 'object'
  )
);
create index categories_parent_idx on public.categories (parent_id);

create table public.category_translations (
  category_id uuid not null references public.categories (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 500),
  primary key (category_id, locale)
);

-- -----------------------------------------------------------------------------
-- Olanaklar (tüm kategorilerde ortak: otopark, tuvalet, engelli erişimi...)
-- -----------------------------------------------------------------------------
create table public.amenities (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9_]+$'),
  icon text not null default 'check',
  sort_order smallint not null default 0
);

create table public.amenity_translations (
  amenity_id uuid not null references public.amenities (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null,
  primary key (amenity_id, locale)
);

-- -----------------------------------------------------------------------------
-- Etiketler (çocuklarla, romantik, manzaralı...)
-- -----------------------------------------------------------------------------
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9-]+$'),
  sort_order smallint not null default 0
);

create table public.tag_translations (
  tag_id uuid not null references public.tags (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null,
  primary key (tag_id, locale)
);

-- -----------------------------------------------------------------------------
-- Kategoriye özel alan tanımları
-- Örn. Piknik Alanı → bbq_allowed (boolean); Restoran → price_level (integer 1–4)
-- -----------------------------------------------------------------------------
create table public.attribute_definitions (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_]+$'),
  type public.attribute_type not null,
  enum_options text[],
  min_value numeric,
  max_value numeric,
  is_filterable boolean not null default false,
  sort_order smallint not null default 0,
  unique (category_id, key),
  constraint attribute_enum_options check (
    (type = 'enum') = (enum_options is not null and cardinality(enum_options) > 0)
  )
);

create table public.attribute_definition_translations (
  attribute_id uuid not null references public.attribute_definitions (id) on delete cascade,
  locale text not null references public.locales (code),
  label text not null,
  help_text text,
  primary key (attribute_id, locale)
);

-- -----------------------------------------------------------------------------
-- Trigger'lar
-- -----------------------------------------------------------------------------
create trigger districts_updated_at before update on public.districts
  for each row execute function private.set_updated_at();
create trigger categories_updated_at before update on public.categories
  for each row execute function private.set_updated_at();

create trigger districts_audit after insert or update or delete on public.districts
  for each row execute function private.audit_row();
create trigger categories_audit after insert or update or delete on public.categories
  for each row execute function private.audit_row();
create trigger attribute_definitions_audit after insert or update or delete on public.attribute_definitions
  for each row execute function private.audit_row();

-- -----------------------------------------------------------------------------
-- RLS: herkes okur, yalnızca 'taxonomy.manage' izni olan (pratikte admin) yazar
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'districts', 'district_translations', 'categories', 'category_translations',
    'amenities', 'amenity_translations', 'tags', 'tag_translations',
    'attribute_definitions', 'attribute_definition_translations'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select using (true)', t || '_read', t);
    execute format(
      'create policy %I on public.%I for all using ((select private.has_permission(''taxonomy.manage''))) '
      'with check ((select private.has_permission(''taxonomy.manage'')))', t || '_manage', t);
  end loop;
end;
$$;
