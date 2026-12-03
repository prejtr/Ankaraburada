-- =============================================================================
-- Ankara Burada · 0001 · Temel: eklentiler, şemalar, enum'lar, ortak fonksiyonlar
-- =============================================================================

create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- API üzerinden erişilemeyen yardımcı şema (yetki fonksiyonları burada yaşar).
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Enum'lar
-- -----------------------------------------------------------------------------
create type public.content_status as enum ('draft', 'pending', 'published', 'rejected', 'archived');
create type public.translation_status as enum ('missing', 'machine', 'reviewed');
create type public.moderation_status as enum ('pending', 'approved', 'rejected');
create type public.review_status as enum ('published', 'pending', 'hidden', 'removed');
create type public.request_status as enum ('pending', 'approved', 'rejected', 'cancelled');
create type public.report_status as enum ('open', 'in_review', 'resolved', 'dismissed');
create type public.business_member_role as enum ('owner', 'manager', 'editor');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired');
create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');
create type public.payment_purpose as enum ('subscription', 'sponsorship', 'advertisement');
create type public.promo_status as enum ('draft', 'pending', 'active', 'paused', 'ended', 'rejected');
create type public.attribute_type as enum ('boolean', 'integer', 'number', 'text', 'enum');
create type public.photo_source as enum ('editorial', 'business', 'user');

-- -----------------------------------------------------------------------------
-- Ortak fonksiyonlar
-- -----------------------------------------------------------------------------

-- updated_at alanını otomatik günceller.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Arama için Türkçe normalizasyon. packages/utils `normalizeForSearch` ile aynı mantık.
-- IMMUTABLE olduğu için generated column ve indekslerde kullanılabilir.
create or replace function public.ab_normalize(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select btrim(regexp_replace(
    lower(translate(coalesce(input, ''),
      'çÇğĞıIİöÖşŞüÜâÂîÎûÛ',
      'ccggiiioossuuaaiiuu')),
    '\s+', ' ', 'g'));
$$;

-- URL dostu kısa ad.
create or replace function public.ab_slugify(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select left(btrim(regexp_replace(public.ab_normalize(input), '[^a-z0-9]+', '-', 'g'), '-'), 80);
$$;

-- -----------------------------------------------------------------------------
-- Diller
-- -----------------------------------------------------------------------------
create table public.locales (
  code text primary key check (code ~ '^[a-z]{2}$'),
  name text not null,
  is_default boolean not null default false,
  is_enabled boolean not null default true,
  sort_order smallint not null default 0
);
create unique index locales_single_default on public.locales (is_default) where is_default;

comment on table public.locales is 'Desteklenen içerik dilleri. Yeni dil = yeni satır.';
