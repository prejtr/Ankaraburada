-- =============================================================================
-- Ankara Burada · 0002 · Kimlik, roller ve izinler
--
-- Roller: guest (oturumsuz), user, business, moderator, admin.
-- Rol kaba yetkiyi verir; ince yetki izin anahtarlarıyla (permissions) yönetilir.
-- Admin her izne sahiptir. Moderatörün izinleri role_permissions'tan gelir ve
-- user_permission_overrides ile kişi bazında kısıtlanabilir/genişletilebilir.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Profiller (herkese açık alanlar) ve kullanıcı ayarları (yalnızca sahibi)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_path text,
  bio text check (char_length(bio) <= 300),
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Herkese açık profil bilgileri. Gizli bilgiler user_settings tablosundadır.';

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  locale text not null default 'tr' references public.locales (code),
  push_enabled boolean not null default true,
  email_marketing_consent boolean not null default false,
  kvkk_notice_accepted_at timestamptz,
  terms_accepted_at timestamptz,
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger user_settings_updated_at before update on public.user_settings
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- Roller ve izinler
-- -----------------------------------------------------------------------------
create table public.roles (
  key text primary key check (key in ('user', 'business', 'moderator', 'admin')),
  description text not null
);

create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null,
  admin_only boolean not null default false
);

create table public.role_permissions (
  role_key text not null references public.roles (key) on delete cascade,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role_key, permission_key)
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_key text not null references public.roles (key) on delete restrict,
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role_key)
);
create index user_roles_role_idx on public.user_roles (role_key);

-- Kişi bazında izin istisnası: granted=false → rolden gelen izni kaldırır.
create table public.user_permission_overrides (
  user_id uuid not null references public.profiles (id) on delete cascade,
  permission_key text not null references public.permissions (key) on delete cascade,
  granted boolean not null,
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, permission_key)
);

create table public.user_bans (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  reason text not null,
  banned_by uuid references public.profiles (id) on delete set null,
  banned_until timestamptz, -- null = süresiz
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Yetki yardımcı fonksiyonları (RLS politikalarında kullanılır)
-- SECURITY DEFINER: RLS'e takılmadan rol tablolarını okuyabilmeleri için.
-- search_path boş: şema kaçırma saldırılarına karşı.
-- -----------------------------------------------------------------------------
create or replace function private.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid() and ur.role_key = p_role
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('admin');
$$;

create or replace function private.has_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.uid() is not null
    and (
      private.is_admin()
      or coalesce(
        (select o.granted from public.user_permission_overrides o
          where o.user_id = auth.uid() and o.permission_key = p_permission),
        exists (
          select 1
          from public.user_roles ur
          join public.role_permissions rp on rp.role_key = ur.role_key
          join public.permissions p on p.key = rp.permission_key
          where ur.user_id = auth.uid()
            and rp.permission_key = p_permission
            and not p.admin_only
        )
      )
    );
$$;

create or replace function private.is_banned(p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_bans b
    where b.user_id = p_user and (b.banned_until is null or b.banned_until > now())
  );
$$;

-- Etkin (yasaklı olmayan) oturum açmış kullanıcı mı?
create or replace function private.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and not private.is_banned(auth.uid());
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Yeni kullanıcı: profil + ayarlar + 'user' rolü
-- -----------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := left(coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Kullanıcı'
  ), 60);

  insert into public.profiles (id, display_name) values (new.id, v_name);
  insert into public.user_settings (user_id, locale)
    values (new.id, case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'tr' end);
  insert into public.user_roles (user_id, role_key) values (new.id, 'user');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- -----------------------------------------------------------------------------
-- JWT'ye rolleri ekleyen Custom Access Token Hook.
-- Not: JWT en fazla 1 saat eski olabilir; bu yüzden asıl yetki kararı her zaman
-- veritabanındaki has_role/has_permission fonksiyonlarındadır. JWT'deki roller
-- yalnızca arayüzün hızlı karar vermesi içindir.
-- -----------------------------------------------------------------------------
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  v_roles jsonb;
begin
  select coalesce(jsonb_agg(ur.role_key order by ur.role_key), '[]'::jsonb)
    into v_roles
    from public.user_roles ur
   where ur.user_id = (event ->> 'user_id')::uuid;

  v_claims := jsonb_set(v_claims, '{app_roles}', v_roles);
  return jsonb_set(event, '{claims}', v_claims);
end;
$$;

revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.locales enable row level security;
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_permission_overrides enable row level security;
alter table public.user_bans enable row level security;

create policy locales_read on public.locales for select using (true);
create policy locales_admin on public.locales for all
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy profiles_read on public.profiles for select using (true);
create policy profiles_update_own on public.profiles for update
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy user_settings_own on public.user_settings for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy roles_read on public.roles for select to authenticated using (true);
create policy permissions_read on public.permissions for select to authenticated using (true);
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);
create policy role_permissions_admin on public.role_permissions for all
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Kullanıcı kendi rollerini, admin hepsini görür. Yazma yalnızca RPC ile (aşağıda).
create policy user_roles_read on public.user_roles for select
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy overrides_read on public.user_permission_overrides for select
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy user_bans_read on public.user_bans for select
  using (user_id = (select auth.uid()) or (select private.has_permission('users.ban')));

-- Profilde yalnızca bu alanlar kullanıcı tarafından değiştirilebilir.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, avatar_path, bio) on public.profiles to authenticated;

revoke insert, update, delete on public.user_roles, public.user_permission_overrides, public.user_bans
  from anon, authenticated;

-- Hook'un rolleri okuyabilmesi için
grant select on public.user_roles to supabase_auth_admin;
