-- =============================================================================
-- Ankara Burada · 0011 · Keşif: açık mı?, arama/yakındakiler, sponsorlu ve reklam sunumu
-- Arama fonksiyonları SECURITY INVOKER'dır: RLS aynen uygulanır.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Mekan verilen anda açık mı? (packages/utils isOpenAt ile aynı mantık)
-- null = saat bilgisi yok (bilinmiyor)
-- -----------------------------------------------------------------------------
create or replace function public.is_place_open(p_place uuid, p_at timestamptz default now())
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  v_local timestamp := p_at at time zone 'Europe/Istanbul';
  v_date date := v_local::date;
  v_time time := v_local::time;
  v_dow smallint := extract(isodow from v_local)::smallint;
  v_prev_dow smallint := case when v_dow = 1 then 7 else v_dow - 1 end;
  ex record;
  v_has_any boolean;
begin
  select exists (select 1 from public.opening_hours where place_id = p_place)
      or exists (select 1 from public.opening_hour_exceptions where place_id = p_place)
    into v_has_any;
  if not v_has_any then
    return null;
  end if;

  -- Bugün
  select * into ex from public.opening_hour_exceptions where place_id = p_place and date = v_date;
  if found then
    if not ex.is_closed and (
      (ex.opens = ex.closes)
      or (ex.closes > ex.opens and v_time >= ex.opens and v_time < ex.closes)
      or (ex.closes < ex.opens and v_time >= ex.opens)
      or (ex.closes = '24:00'::time and v_time >= ex.opens)
    ) then
      return true;
    end if;
  elsif exists (
    select 1 from public.opening_hours h
    where h.place_id = p_place and h.weekday = v_dow and (
      h.opens = h.closes
      or (h.closes = '24:00'::time and v_time >= h.opens)
      or (h.closes > h.opens and v_time >= h.opens and v_time < h.closes)
      or (h.closes < h.opens and v_time >= h.opens)
    )
  ) then
    return true;
  end if;

  -- Dünden taşan aralık (ör. Cuma 18:00–02:00 → Cumartesi 01:30)
  select * into ex from public.opening_hour_exceptions where place_id = p_place and date = v_date - 1;
  if found then
    return not ex.is_closed and ex.closes < ex.opens and v_time < ex.closes;
  end if;
  return exists (
    select 1 from public.opening_hours h
    where h.place_id = p_place and h.weekday = v_prev_dow
      and h.closes < h.opens and v_time < h.closes
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Mekan arama / listeleme / yakındakiler
-- -----------------------------------------------------------------------------
create or replace function public.search_places(
  p_query text default null,
  p_locale text default 'tr',
  p_category uuid default null,
  p_district uuid default null,
  p_tag text default null,
  p_free_only boolean default false,
  p_open_now boolean default false,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_m integer default null,
  p_sort text default 'relevance', -- relevance | distance | rating | newest
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  slug text,
  name text,
  short_description text,
  translation_status public.translation_status,
  primary_category_id uuid,
  district_id uuid,
  cover_photo_id uuid,
  lat double precision,
  lng double precision,
  distance_m double precision,
  rating_avg numeric,
  rating_count integer,
  is_free boolean,
  is_open boolean,
  is_demo boolean,
  last_verified_at timestamptz,
  relevance real
)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_query text := nullif(public.ab_normalize(p_query), '');
  v_origin extensions.geography;
  v_filter jsonb;
  v_free boolean := coalesce(p_free_only, false);
  v_tag text := p_tag;
  v_category uuid := p_category;
begin
  if p_limit is null or p_limit < 1 or p_limit > 100 then
    raise exception 'ERR_INVALID_LIMIT: 1–100 arası olmalı' using errcode = '22023';
  end if;
  if (p_lat is null) <> (p_lng is null) then
    raise exception 'ERR_INVALID_LOCATION' using errcode = '22023';
  end if;
  if p_lat is not null then
    v_origin := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;
  end if;
  if p_radius_m is not null and v_origin is null then
    raise exception 'ERR_RADIUS_NEEDS_LOCATION' using errcode = '22023';
  end if;

  -- Sanal kategori ise filtresini uygula
  if v_category is not null then
    select c.virtual_filter into v_filter from public.categories c where c.id = v_category;
    if v_filter is not null then
      v_free := v_free or coalesce((v_filter ->> 'is_free')::boolean, false);
      v_tag := coalesce(v_tag, v_filter ->> 'tag');
      v_category := null;
    end if;
  end if;

  return query
  with base as (
    select
      p.*,
      coalesce(tl.name, tr.name) as t_name,
      coalesce(tl.short_description, tr.short_description) as t_short,
      case when tl.place_id is not null then tl.translation_status else 'missing'::public.translation_status end as t_status,
      greatest(
        coalesce(extensions.similarity(tl.search_text, v_query), 0),
        coalesce(extensions.similarity(tr.search_text, v_query), 0),
        case when v_query is not null and (tl.search_text like '%' || v_query || '%'
                                       or tr.search_text like '%' || v_query || '%') then 0.6 else 0 end
      )::real as rel
    from public.places p
    left join public.place_translations tl on tl.place_id = p.id and tl.locale = p_locale
    left join public.place_translations tr on tr.place_id = p.id and tr.locale = 'tr'
    where p.status = 'published' and p.deleted_at is null
      and (v_category is null or p.primary_category_id = v_category
           or exists (select 1 from public.place_categories pc where pc.place_id = p.id and pc.category_id = v_category))
      and (p_district is null or p.district_id = p_district)
      and (not v_free or p.is_free)
      and (v_tag is null or exists (
            select 1 from public.place_tags pt join public.tags t on t.id = pt.tag_id
            where pt.place_id = p.id and t.key = v_tag))
      and (p_radius_m is null or extensions.st_dwithin(p.location, v_origin, p_radius_m))
  )
  select
    b.id, b.slug, b.t_name, b.t_short, b.t_status, b.primary_category_id, b.district_id, b.cover_photo_id,
    extensions.st_y(b.location::extensions.geometry), extensions.st_x(b.location::extensions.geometry),
    case when v_origin is not null then extensions.st_distance(b.location, v_origin) end,
    b.rating_avg, b.rating_count, b.is_free,
    public.is_place_open(b.id, now()),
    b.is_demo, b.last_verified_at, b.rel
  from base b
  where (v_query is null or b.rel >= 0.2)
    and (not p_open_now or public.is_place_open(b.id, now()) is true)
  order by
    case when p_sort = 'distance' and v_origin is not null then extensions.st_distance(b.location, v_origin) end asc nulls last,
    case when p_sort = 'rating' then b.rating_avg end desc nulls last,
    case when p_sort = 'newest' then b.published_at end desc nulls last,
    case when p_sort = 'relevance' and v_query is not null then b.rel end desc nulls last,
    b.rating_count desc, b.id
  limit p_limit offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- -----------------------------------------------------------------------------
-- Sponsorlu mekan sunumu. Sıralama: öncelik + ağırlıklı rastgelelik.
-- İstemci neyin gösterileceğine karar vermez.
-- -----------------------------------------------------------------------------
create or replace function public.get_sponsored_places(
  p_scope text, p_category uuid default null, p_district uuid default null, p_limit integer default 3
)
returns table (sponsorship_id uuid, place_id uuid)
language sql
stable
set search_path = ''
as $$
  select s.id, s.place_id
  from public.sponsored_places s
  join public.places p on p.id = s.place_id and p.status = 'published' and p.deleted_at is null
  where s.status = 'active' and now() >= s.starts_at and now() < s.ends_at
    and s.scope = p_scope
    and (p_scope <> 'category' or s.category_id = p_category)
    and (p_scope <> 'district' or s.district_id = p_district)
    and (s.daily_impression_cap is null or coalesce((
      select d.impressions from public.ad_stats_daily d
      where d.day = (now() at time zone 'Europe/Istanbul')::date
        and d.subject_type = 'sponsored_place' and d.subject_id = s.id), 0) < s.daily_impression_cap)
  order by s.priority desc, random()
  limit least(greatest(coalesce(p_limit, 3), 1), 10);
$$;

-- -----------------------------------------------------------------------------
-- Reklam sunumu (yerleşim + hedefleme + ağırlıklı rotasyon)
-- -----------------------------------------------------------------------------
create or replace function public.get_ads(
  p_placement text, p_category uuid default null, p_district uuid default null,
  p_locale text default 'tr', p_limit integer default 1
)
returns table (
  ad_id uuid, title text, cta_label text, image_path text,
  link_type text, place_id uuid, event_id uuid, url text, advertiser_name text
)
language sql
stable
set search_path = ''
as $$
  select a.id,
         coalesce(tl.title, tr.title), coalesce(tl.cta_label, tr.cta_label),
         a.image_path, a.link_type, a.place_id, a.event_id, a.url, a.advertiser_name
  from public.advertisements a
  join public.ad_placements pl on pl.key = a.placement_key and pl.is_enabled
  left join public.advertisement_translations tl on tl.ad_id = a.id and tl.locale = p_locale
  left join public.advertisement_translations tr on tr.ad_id = a.id and tr.locale = 'tr'
  where a.placement_key = p_placement
    and a.status = 'active' and now() >= a.starts_at and now() < a.ends_at
    and (a.target_category_id is null or a.target_category_id = p_category)
    and (a.target_district_id is null or a.target_district_id = p_district)
    and (a.target_locale is null or a.target_locale = p_locale)
    and (a.daily_impression_cap is null or coalesce((
      select d.impressions from public.ad_stats_daily d
      where d.day = (now() at time zone 'Europe/Istanbul')::date
        and d.subject_type = 'advertisement' and d.subject_id = a.id), 0) < a.daily_impression_cap)
  -- Ağırlıklı rastgele seçim (Efraimidis–Spirakis)
  order by -ln(greatest(random(), 1e-9)) / a.weight
  limit least(greatest(coalesce(p_limit, 1), 1), 5);
$$;

grant execute on function public.is_place_open(uuid, timestamptz) to anon, authenticated;
grant execute on function public.search_places(text, text, uuid, uuid, text, boolean, boolean, double precision, double precision, integer, text, integer, integer) to anon, authenticated;
grant execute on function public.get_sponsored_places(text, uuid, uuid, integer) to anon, authenticated;
grant execute on function public.get_ads(text, uuid, uuid, text, integer) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Zamanlanmış işler (pg_cron)
-- -----------------------------------------------------------------------------
create extension if not exists pg_cron;

-- Süresi dolan reklam/sponsorluk/kampanya ve abonelikleri kapatır.
create or replace function private.expire_promotions()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.advertisements set status = 'ended' where status in ('active', 'paused') and ends_at <= now();
  update public.sponsored_places set status = 'ended' where status in ('active', 'paused') and ends_at <= now();
  update public.campaigns set status = 'ended' where status in ('active', 'paused') and ends_at <= now();
  update public.business_subscriptions set status = 'expired'
   where status in ('active', 'trialing', 'past_due') and current_period_end <= now() - interval '3 days';
end;
$$;

-- Ham reklam olaylarını günlük özete aktarır ve 90 günden eski ham veriyi siler.
create or replace function private.aggregate_ad_events(p_day date default ((now() at time zone 'Europe/Istanbul')::date - 1))
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.ad_stats_daily (day, subject_type, subject_id, impressions, clicks)
  select p_day, subject_type, subject_id,
         count(*) filter (where kind = 'impression'), count(*) filter (where kind = 'click')
  from public.ad_events_raw
  where (created_at at time zone 'Europe/Istanbul')::date = p_day
  group by subject_type, subject_id
  on conflict (day, subject_type, subject_id)
  do update set impressions = excluded.impressions, clicks = excluded.clicks;

  delete from public.ad_events_raw where created_at < now() - interval '90 days';
end;
$$;

revoke all on function private.expire_promotions() from public, anon, authenticated;
revoke all on function private.aggregate_ad_events(date) from public, anon, authenticated;

select cron.schedule('ab-expire-promotions', '*/15 * * * *', 'select private.expire_promotions()');
select cron.schedule('ab-aggregate-ad-events', '15 0 * * *', 'select private.aggregate_ad_events()');
