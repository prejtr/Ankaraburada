-- =============================================================================
-- Ankara Burada · 0014 · Ana sayfa akışı ve kart verileri (Aşama 4)
--
--  search_places   → kapak fotoğrafı yolu ve blurhash eklendi (istemci tek istekte kart çizer)
--  place_cards     → verilen mekan id'lerini sırasını koruyarak kart verisine çevirir
--  get_home_feed   → home_sections sırasıyla ana sayfa bölümlerini tek JSON olarak döndürür
--
-- Hepsi SECURITY INVOKER: RLS geçerlidir, yalnızca yayımdaki içerik döner.
-- =============================================================================

drop function public.search_places(text, text, uuid, uuid, text, boolean, boolean, double precision, double precision, integer, text, integer, integer);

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
  cover_path text,
  cover_blurhash text,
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
    ph.storage_path, ph.blurhash,
    extensions.st_y(b.location::extensions.geometry), extensions.st_x(b.location::extensions.geometry),
    case when v_origin is not null then extensions.st_distance(b.location, v_origin) end,
    b.rating_avg, b.rating_count, b.is_free,
    public.is_place_open(b.id, now()),
    b.is_demo, b.last_verified_at, b.rel
  from base b
  left join public.place_photos ph on ph.id = b.cover_photo_id and ph.status = 'approved'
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

grant execute on function public.search_places(text, text, uuid, uuid, text, boolean, boolean, double precision, double precision, integer, text, integer, integer) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Kart verisi: id listesi → kart satırları (girdi sırası korunur)
-- -----------------------------------------------------------------------------
create or replace function public.place_cards(p_ids uuid[], p_locale text default 'tr')
returns table (
  id uuid,
  slug text,
  name text,
  short_description text,
  primary_category_id uuid,
  district_id uuid,
  cover_path text,
  cover_blurhash text,
  lat double precision,
  lng double precision,
  rating_avg numeric,
  rating_count integer,
  is_free boolean,
  is_open boolean,
  is_demo boolean
)
language sql
stable
set search_path = ''
as $$
  select p.id, p.slug,
         coalesce(tl.name, tr.name), coalesce(tl.short_description, tr.short_description),
         p.primary_category_id, p.district_id, ph.storage_path, ph.blurhash,
         extensions.st_y(p.location::extensions.geometry), extensions.st_x(p.location::extensions.geometry),
         p.rating_avg, p.rating_count, p.is_free, public.is_place_open(p.id, now()), p.is_demo
  from unnest(p_ids) with ordinality as i(place_id, ord)
  join public.places p on p.id = i.place_id and p.status = 'published' and p.deleted_at is null
  left join public.place_translations tl on tl.place_id = p.id and tl.locale = p_locale
  left join public.place_translations tr on tr.place_id = p.id and tr.locale = 'tr'
  left join public.place_photos ph on ph.id = p.cover_photo_id and ph.status = 'approved'
  where cardinality(p_ids) <= 100
  order by i.ord;
$$;

grant execute on function public.place_cards(uuid[], text) to anon, authenticated;

-- Yaklaşan etkinlik kartları
create or replace function private.event_cards_json(p_locale text, p_from timestamptz, p_until timestamptz, p_limit int)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.starts_at), '[]'::jsonb)
  from (
    select e.id, e.slug, coalesce(tl.title, tr.title) as title, coalesce(tl.summary, tr.summary) as summary,
           e.starts_at, e.ends_at, e.is_free, e.price_from, e.cover_path, e.is_demo, e.district_id,
           e.category_id, coalesce(e.venue_name, ptl.name, ptr.name) as venue_name
    from public.events e
    left join public.event_translations tl on tl.event_id = e.id and tl.locale = p_locale
    left join public.event_translations tr on tr.event_id = e.id and tr.locale = 'tr'
    left join public.place_translations ptl on ptl.place_id = e.place_id and ptl.locale = p_locale
    left join public.place_translations ptr on ptr.place_id = e.place_id and ptr.locale = 'tr'
    where e.status = 'published'
      and coalesce(e.ends_at, e.starts_at) >= p_from
      and e.starts_at < p_until
    order by e.starts_at
    limit p_limit
  ) x;
$$;
grant execute on function private.event_cards_json(text, timestamptz, timestamptz, int) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Ana sayfa akışı. Boş bölümler döndürülmez (uydurma içerik gösterilmez).
-- `ad_slot` bölümleri Aşama 9'da (reklam ölçümüyle birlikte) etkinleşir.
-- -----------------------------------------------------------------------------
create or replace function public.get_home_feed(p_locale text default 'tr')
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  s record;
  v_out jsonb := '[]'::jsonb;
  v_ids uuid[];
  v_items jsonb;
  v_title text;
  v_sponsor jsonb;
  v_now timestamptz := now();
begin
  if p_locale is null or p_locale not in (select code from public.locales) then
    p_locale := 'tr';
  end if;

  for s in
    select h.* from public.home_sections h where h.is_enabled order by h.sort_order, h.key
  loop
    v_ids := null;
    v_items := null;
    v_title := null;
    v_sponsor := null;

    if s.kind in ('search', 'categories') then
      v_out := v_out || jsonb_build_object('key', s.key, 'kind', s.kind, 'title', null, 'items', '[]'::jsonb);
      continue;
    end if;

    -- Bölüm bir küratör listesine bağlıysa onu kullan
    if s.curated_list_id is not null and s.kind in ('featured', 'today', 'weekend', 'curated_list') then
      select coalesce(tl.title, tr.title) into v_title
      from public.curated_lists l
      left join public.curated_list_translations tl on tl.list_id = l.id and tl.locale = p_locale
      left join public.curated_list_translations tr on tr.list_id = l.id and tr.locale = 'tr'
      where l.id = s.curated_list_id; -- RLS: yayımda/görünür değilse satır gelmez
      if found then
        select array_agg(i.place_id order by i.sort_order) into v_ids
        from (select ci.place_id, ci.sort_order from public.curated_list_items ci
              where ci.list_id = s.curated_list_id and ci.place_id is not null
              order by ci.sort_order limit s.item_limit) i;
      end if;
    elsif s.kind = 'today' then
      -- Şu an açık olan, en çok beğenilenler
      select array_agg(x.id) into v_ids from (
        select p.id from public.places p
        where p.status = 'published' and p.deleted_at is null and public.is_place_open(p.id, v_now) is true
        order by p.favorite_count desc, p.rating_avg desc, p.rating_count desc, p.id
        limit s.item_limit) x;
    elsif s.kind = 'popular' then
      select array_agg(x.id) into v_ids from (
        select p.id from public.places p
        where p.status = 'published' and p.deleted_at is null
        order by p.favorite_count desc, p.rating_count desc, p.rating_avg desc, p.id
        limit s.item_limit) x;
    elsif s.kind = 'newly_added' then
      select array_agg(x.id) into v_ids from (
        select p.id from public.places p
        where p.status = 'published' and p.deleted_at is null
        order by p.published_at desc, p.id
        limit s.item_limit) x;
    elsif s.kind = 'sponsored' then
      select array_agg(sp.place_id), jsonb_object_agg(sp.place_id, sp.sponsorship_id)
        into v_ids, v_sponsor
      from public.get_sponsored_places('home', null, null, s.item_limit) sp;
    elsif s.kind = 'upcoming_events' then
      v_items := private.event_cards_json(p_locale, v_now, v_now + interval '30 days', s.item_limit);
    end if;

    if v_items is null and v_ids is not null then
      select coalesce(jsonb_agg(
               to_jsonb(c) || case when v_sponsor is not null
                                   then jsonb_build_object('sponsorship_id', v_sponsor ->> c.id::text)
                                   else '{}'::jsonb end
             ), '[]'::jsonb)
        into v_items
      from public.place_cards(v_ids, p_locale) c;
    end if;

    if v_items is not null and jsonb_array_length(v_items) > 0 then
      v_out := v_out || jsonb_build_object(
        'key', s.key, 'kind', s.kind, 'title', v_title,
        'item_type', case when s.kind = 'upcoming_events' then 'event' else 'place' end,
        'items', v_items);
    end if;
  end loop;

  return v_out;
end;
$$;

grant execute on function public.get_home_feed(text) to anon, authenticated;
