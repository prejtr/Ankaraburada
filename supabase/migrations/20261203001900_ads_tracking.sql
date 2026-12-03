-- =============================================================================
-- Ankara Burada · 0019 · Reklam sunumu, ölçüm ve reklam yönetimi (Aşama 9)
--
-- Ölçüm akışı: mobil uygulama → `track` Edge Function (cihaz kimliğini tuzlu
-- karma yapar) → `public.track_events` (yalnızca service_role). Her olay
-- tekilleştirilir, ham tabloya yazılır ve günün sayaçlarına anında eklenir;
-- böylece günlük gösterim sınırı (daily_impression_cap) gün içinde çalışır.
-- Gece çalışan `aggregate_ad_events` ham veriden aynı sayıları yeniden kurar.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Mekan etkileşim olayları (görüntüleme, yol tarifi, arama, web sitesi)
-- -----------------------------------------------------------------------------
create table public.place_events_raw (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('view', 'direction', 'phone', 'website')),
  place_id uuid not null references public.places (id) on delete cascade,
  device_hash text not null,
  created_at timestamptz not null default now()
);
create index place_events_raw_created_idx on public.place_events_raw (created_at);
create index place_events_raw_dedupe_idx on public.place_events_raw (place_id, device_hash, kind, created_at desc);
alter table public.place_events_raw enable row level security;
revoke all on public.place_events_raw from anon, authenticated;

-- Tekilleştirme pencereleri: aynı cihazdan aynı konu için bu süre içinde
-- tekrarlanan olay sayılmaz.
create or replace function private.dedupe_window(p_kind text)
returns interval
language sql
immutable
set search_path = ''
as $$
  select case p_kind
    when 'impression' then interval '30 minutes'
    when 'view' then interval '30 minutes'
    when 'click' then interval '10 seconds'
    else interval '1 minute'
  end;
$$;

-- -----------------------------------------------------------------------------
-- Olay alma. Yalnızca service_role (Edge Function) çağırabilir.
-- p_events: [{"kind": "impression"|"click", "subject_type": "advertisement"|"sponsored_place",
--             "subject_id": uuid, "placement_key": text}
--            | {"kind": "view"|"direction"|"phone"|"website", "place_id": uuid}]
-- Döner: kabul edilen olay sayısı.
-- -----------------------------------------------------------------------------
create or replace function public.track_events(p_device_hash text, p_events jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  e jsonb;
  v_kind text;
  v_type text;
  v_subject uuid;
  v_place uuid;
  v_day date := (now() at time zone 'Europe/Istanbul')::date;
  v_ok integer := 0;
begin
  if p_device_hash is null or p_device_hash !~ '^[a-f0-9]{32,128}$' then
    raise exception 'ERR_VALIDATION: device_hash' using errcode = '22023';
  end if;
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 50 then
    raise exception 'ERR_VALIDATION: events' using errcode = '22023';
  end if;

  for e in select * from jsonb_array_elements(p_events) loop
    begin
      v_kind := e ->> 'kind';

      if v_kind in ('impression', 'click') then
        v_type := e ->> 'subject_type';
        v_subject := (e ->> 'subject_id')::uuid;
        -- Yalnızca şu an yayında olan reklam/sponsorluk ölçülür
        if v_type = 'advertisement' then
          perform 1 from public.advertisements a
           where a.id = v_subject and a.status = 'active' and now() >= a.starts_at and now() < a.ends_at;
        elsif v_type = 'sponsored_place' then
          perform 1 from public.sponsored_places s
           where s.id = v_subject and s.status = 'active' and now() >= s.starts_at and now() < s.ends_at;
        else
          continue;
        end if;
        if not found then continue; end if;

        perform 1 from public.ad_events_raw r
         where r.subject_id = v_subject and r.device_hash = p_device_hash and r.kind = v_kind
           and r.created_at > now() - private.dedupe_window(v_kind);
        if found then continue; end if;

        insert into public.ad_events_raw (kind, subject_type, subject_id, placement_key, device_hash)
        values (v_kind, v_type, v_subject, left(e ->> 'placement_key', 40), p_device_hash);

        insert into public.ad_stats_daily (day, subject_type, subject_id, impressions, clicks)
        values (v_day, v_type, v_subject,
                case when v_kind = 'impression' then 1 else 0 end,
                case when v_kind = 'click' then 1 else 0 end)
        on conflict (day, subject_type, subject_id) do update
          set impressions = public.ad_stats_daily.impressions + excluded.impressions,
              clicks = public.ad_stats_daily.clicks + excluded.clicks;
        v_ok := v_ok + 1;

      elsif v_kind in ('view', 'direction', 'phone', 'website') then
        v_place := (e ->> 'place_id')::uuid;
        perform 1 from public.places p where p.id = v_place and p.status = 'published' and p.deleted_at is null;
        if not found then continue; end if;

        perform 1 from public.place_events_raw r
         where r.place_id = v_place and r.device_hash = p_device_hash and r.kind = v_kind
           and r.created_at > now() - private.dedupe_window(v_kind);
        if found then continue; end if;

        insert into public.place_events_raw (kind, place_id, device_hash) values (v_kind, v_place, p_device_hash);
        insert into public.place_stats_daily (day, place_id, views, direction_clicks, phone_clicks, website_clicks)
        values (v_day, v_place,
                (v_kind = 'view')::int, (v_kind = 'direction')::int, (v_kind = 'phone')::int, (v_kind = 'website')::int)
        on conflict (day, place_id) do update
          set views = public.place_stats_daily.views + excluded.views,
              direction_clicks = public.place_stats_daily.direction_clicks + excluded.direction_clicks,
              phone_clicks = public.place_stats_daily.phone_clicks + excluded.phone_clicks,
              website_clicks = public.place_stats_daily.website_clicks + excluded.website_clicks;
        v_ok := v_ok + 1;
      end if;
    exception when invalid_text_representation then
      continue; -- bozuk uuid: olayı atla
    end;
  end loop;

  return v_ok;
end;
$$;
revoke all on function public.track_events(text, jsonb) from public, anon, authenticated;
grant execute on function public.track_events(text, jsonb) to service_role;

-- Favoriye eklenme günlük istatistiğe yazılır (kimlik tutulmaz)
create or replace function private.favorite_stat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.place_stats_daily (day, place_id, favorites)
  values ((now() at time zone 'Europe/Istanbul')::date, new.place_id, 1)
  on conflict (day, place_id) do update set favorites = public.place_stats_daily.favorites + 1;
  return new;
end;
$$;
create trigger favorites_daily_stat after insert on public.favorites
  for each row execute function private.favorite_stat();

-- Gece uzlaştırması: mekan olayları da ham veriden yeniden kurulur (favoriler hariç)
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

  insert into public.place_stats_daily (day, place_id, views, direction_clicks, phone_clicks, website_clicks)
  select p_day, place_id,
         count(*) filter (where kind = 'view'), count(*) filter (where kind = 'direction'),
         count(*) filter (where kind = 'phone'), count(*) filter (where kind = 'website')
  from public.place_events_raw
  where (created_at at time zone 'Europe/Istanbul')::date = p_day
  group by place_id
  on conflict (day, place_id) do update
    set views = excluded.views, direction_clicks = excluded.direction_clicks,
        phone_clicks = excluded.phone_clicks, website_clicks = excluded.website_clicks;

  delete from public.ad_events_raw where created_at < now() - interval '90 days';
  delete from public.place_events_raw where created_at < now() - interval '90 days';
end;
$$;
revoke all on function private.aggregate_ad_events(date) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Günlük gösterim sınırı. Sayaç tablosu RLS ile ziyaretçiye kapalı olduğundan
-- sınır kontrolü yetkili bir yardımcıyla yapılır (yalnızca sayı döner).
-- Not: önceki sürümde bu kontrol ziyaretçi yetkisiyle çalıştığı için sınır uygulanmıyordu.
-- -----------------------------------------------------------------------------
create or replace function private.impressions_today(p_type text, p_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select d.impressions from public.ad_stats_daily d
    where d.day = (now() at time zone 'Europe/Istanbul')::date
      and d.subject_type = p_type and d.subject_id = p_id), 0);
$$;
revoke all on function private.impressions_today(text, uuid) from public;
grant execute on function private.impressions_today(text, uuid) to anon, authenticated;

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
    and (s.daily_impression_cap is null or private.impressions_today('sponsored_place', s.id) < s.daily_impression_cap)
  order by s.priority desc, random()
  limit least(greatest(coalesce(p_limit, 3), 1), 10);
$$;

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
    and (a.daily_impression_cap is null or private.impressions_today('advertisement', a.id) < a.daily_impression_cap)
  order by -ln(greatest(random(), 1e-9)) / a.weight
  limit least(greatest(coalesce(p_limit, 1), 1), 5);
$$;

-- -----------------------------------------------------------------------------
-- Sunum yardımcıları
-- -----------------------------------------------------------------------------
-- Reklamları JSON olarak döndürür (ana sayfa ve listeler için)
create or replace function public.get_ads_json(
  p_placement text, p_category uuid default null, p_district uuid default null,
  p_locale text default 'tr', p_limit integer default 1
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'ad_id', a.ad_id, 'placement_key', p_placement, 'title', a.title, 'cta_label', a.cta_label,
    'image_path', a.image_path, 'link_type', a.link_type, 'place_slug', p.slug, 'event_slug', ev.slug,
    'url', a.url, 'advertiser_name', a.advertiser_name)), '[]'::jsonb)
  from public.get_ads(p_placement, p_category, p_district, p_locale, p_limit) a
  left join public.places p on p.id = a.place_id and p.status = 'published' and p.deleted_at is null
  left join public.events ev on ev.id = a.event_id and ev.status = 'published'
  -- Hedefi yayından kalkmış reklam gösterilmez
  where a.link_type = 'url' or p.id is not null or ev.id is not null;
$$;
grant execute on function public.get_ads_json(text, uuid, uuid, text, integer) to anon, authenticated;

-- Sponsorlu mekanlar kart verisiyle (kategori/ilçe/arama listelerinin üstü)
create or replace function public.get_sponsored_cards(
  p_scope text, p_category uuid default null, p_district uuid default null,
  p_locale text default 'tr', p_limit integer default 2
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with s as (
    select sp.sponsorship_id, sp.place_id, row_number() over () as ord
    from public.get_sponsored_places(p_scope, p_category, p_district, p_limit) sp
  )
  select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('sponsorship_id', s.sponsorship_id) order by s.ord), '[]'::jsonb)
  from s
  join public.place_cards((select array_agg(place_id) from s), p_locale) c on c.id = s.place_id;
$$;
grant execute on function public.get_sponsored_cards(text, uuid, uuid, text, integer) to anon, authenticated;

-- Liste içi reklam yerleşiminin aralığı (istemci kendi sabitini uydurmaz)
create or replace function public.get_ad_placements()
returns table (key text, format text, inline_every smallint)
language sql
stable
set search_path = ''
as $$
  select key, format, inline_every from public.ad_placements where is_enabled;
$$;
grant execute on function public.get_ad_placements() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Ana sayfa: ad_slot bölümleri artık reklam döndürür (item_type = 'ad')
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

    if s.curated_list_id is not null and s.kind in ('featured', 'today', 'weekend', 'curated_list') then
      select coalesce(tl.title, tr.title) into v_title
      from public.curated_lists l
      left join public.curated_list_translations tl on tl.list_id = l.id and tl.locale = p_locale
      left join public.curated_list_translations tr on tr.list_id = l.id and tr.locale = 'tr'
      where l.id = s.curated_list_id;
      if found then
        select array_agg(i.place_id order by i.sort_order) into v_ids
        from (select ci.place_id, ci.sort_order from public.curated_list_items ci
              where ci.list_id = s.curated_list_id and ci.place_id is not null
              order by ci.sort_order limit s.item_limit) i;
      end if;
    elsif s.kind = 'today' then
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
    elsif s.kind = 'ad_slot' and s.ad_placement_key is not null then
      v_items := public.get_ads_json(s.ad_placement_key, null, null, p_locale, s.item_limit);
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
        'item_type', case when s.kind = 'upcoming_events' then 'event'
                          when s.kind = 'ad_slot' then 'ad' else 'place' end,
        'items', v_items);
    end if;
  end loop;

  return v_out;
end;
$$;
grant execute on function public.get_home_feed(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Reklam görselleri: place-media/ads/ altına yalnızca ads.manage yazar
-- -----------------------------------------------------------------------------
create policy "place-media ads write" on storage.objects for insert to authenticated
  with check (bucket_id = 'place-media' and name like 'ads/%' and (select private.has_permission('ads.manage')));
create policy "place-media ads delete" on storage.objects for delete to authenticated
  using (bucket_id = 'place-media' and name like 'ads/%' and (select private.has_permission('ads.manage')));

-- -----------------------------------------------------------------------------
-- Yönetim: reklam ve sponsorluk
-- -----------------------------------------------------------------------------
create or replace function private.require_ads()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.has_permission('ads.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
end;
$$;

revoke all on function private.require_ads() from public;
grant execute on function private.require_ads() to authenticated;

-- Liste: reklamlar ve sponsorluklar, son N günün toplam gösterim/tıklamasıyla
create or replace function public.admin_list_promotions(p_kind text default 'advertisement', p_status text default null)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v jsonb;
begin
  perform private.require_ads();
  if p_kind = 'advertisement' then
    select coalesce(jsonb_agg(x order by x.starts_at desc), '[]'::jsonb) into v from (
      select a.id, a.placement_key, a.advertiser_name, a.status, a.starts_at, a.ends_at, a.weight,
             a.daily_impression_cap, a.image_path, a.link_type, a.business_id,
             coalesce(t.title, '') as title,
             coalesce((select sum(d.impressions) from public.ad_stats_daily d
                        where d.subject_type = 'advertisement' and d.subject_id = a.id), 0) as impressions,
             coalesce((select sum(d.clicks) from public.ad_stats_daily d
                        where d.subject_type = 'advertisement' and d.subject_id = a.id), 0) as clicks
      from public.advertisements a
      left join public.advertisement_translations t on t.ad_id = a.id and t.locale = 'tr'
      where p_status is null or a.status::text = p_status) x;
  else
    select coalesce(jsonb_agg(x order by x.starts_at desc), '[]'::jsonb) into v from (
      select s.id, s.place_id, s.scope, s.category_id, s.district_id, s.status, s.starts_at, s.ends_at,
             s.priority, s.daily_impression_cap, pt.name as place_name, p.slug as place_slug,
             coalesce((select sum(d.impressions) from public.ad_stats_daily d
                        where d.subject_type = 'sponsored_place' and d.subject_id = s.id), 0) as impressions,
             coalesce((select sum(d.clicks) from public.ad_stats_daily d
                        where d.subject_type = 'sponsored_place' and d.subject_id = s.id), 0) as clicks
      from public.sponsored_places s
      join public.places p on p.id = s.place_id
      left join public.place_translations pt on pt.place_id = p.id and pt.locale = 'tr'
      where p_status is null or s.status::text = p_status) x;
  end if;
  return v;
end;
$$;

create or replace function public.admin_promotion_editor(p_kind text, p_id uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v jsonb;
begin
  perform private.require_ads();
  if p_kind = 'advertisement' then
    select to_jsonb(a) || jsonb_build_object(
      'translations', coalesce((select jsonb_object_agg(t.locale, jsonb_build_object('title', t.title, 'cta_label', t.cta_label))
                                from public.advertisement_translations t where t.ad_id = a.id), '{}'::jsonb),
      'place_slug', (select slug from public.places where id = a.place_id),
      'event_slug', (select slug from public.events where id = a.event_id))
      into v from public.advertisements a where a.id = p_id;
  else
    select to_jsonb(s) || jsonb_build_object('place_slug', p.slug)
      into v from public.sponsored_places s join public.places p on p.id = s.place_id where s.id = p_id;
  end if;
  return v;
end;
$$;

-- Reklam kaydet (oluştur/güncelle). Hedef mekan/etkinlik slug ile verilir.
create or replace function public.admin_save_ad(p jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_place uuid;
  v_event uuid;
  v_link text := p ->> 'link_type';
  v_tr jsonb := p #> '{translations,tr}';
  v_en jsonb := p #> '{translations,en}';
begin
  perform private.require_ads();
  if coalesce(trim(v_tr ->> 'title'), '') = '' then
    raise exception 'ERR_VALIDATION: Türkçe başlık zorunlu' using errcode = '22023';
  end if;
  if v_link = 'place' then
    select id into v_place from public.places where slug = p ->> 'place_slug' and deleted_at is null;
    if v_place is null then raise exception 'ERR_VALIDATION: Mekan bulunamadı' using errcode = '22023'; end if;
  elsif v_link = 'event' then
    select id into v_event from public.events where slug = p ->> 'event_slug';
    if v_event is null then raise exception 'ERR_VALIDATION: Etkinlik bulunamadı' using errcode = '22023'; end if;
  elsif v_link <> 'url' or coalesce(p ->> 'url', '') !~* '^https://' then
    raise exception 'ERR_VALIDATION: Bağlantı https:// ile başlamalı' using errcode = '22023';
  end if;
  if coalesce(p ->> 'image_path', '') !~ '^ads/' then
    raise exception 'ERR_VALIDATION: Görsel zorunlu' using errcode = '22023';
  end if;
  if (p ->> 'status') not in ('draft', 'active', 'paused', 'ended') then
    raise exception 'ERR_VALIDATION: durum' using errcode = '22023';
  end if;

  if v_id is null then
    insert into public.advertisements (placement_key, business_id, advertiser_name, target_category_id, target_district_id,
      target_locale, image_path, link_type, place_id, event_id, url, starts_at, ends_at, status, weight, daily_impression_cap, created_by)
    values (p ->> 'placement_key', nullif(p ->> 'business_id', '')::uuid, trim(p ->> 'advertiser_name'),
      nullif(p ->> 'target_category_id', '')::uuid, nullif(p ->> 'target_district_id', '')::uuid, nullif(p ->> 'target_locale', ''),
      p ->> 'image_path', v_link, v_place, v_event, case when v_link = 'url' then p ->> 'url' end,
      (p ->> 'starts_at')::timestamptz, (p ->> 'ends_at')::timestamptz, (p ->> 'status')::public.promo_status,
      coalesce((p ->> 'weight')::smallint, 1), nullif(p ->> 'daily_impression_cap', '')::int, auth.uid())
    returning id into v_id;
  else
    update public.advertisements set
      placement_key = p ->> 'placement_key', business_id = nullif(p ->> 'business_id', '')::uuid,
      advertiser_name = trim(p ->> 'advertiser_name'),
      target_category_id = nullif(p ->> 'target_category_id', '')::uuid,
      target_district_id = nullif(p ->> 'target_district_id', '')::uuid,
      target_locale = nullif(p ->> 'target_locale', ''), image_path = p ->> 'image_path', link_type = v_link,
      place_id = v_place, event_id = v_event, url = case when v_link = 'url' then p ->> 'url' end,
      starts_at = (p ->> 'starts_at')::timestamptz, ends_at = (p ->> 'ends_at')::timestamptz,
      status = (p ->> 'status')::public.promo_status, weight = coalesce((p ->> 'weight')::smallint, 1),
      daily_impression_cap = nullif(p ->> 'daily_impression_cap', '')::int
    where id = v_id;
    if not found then raise exception 'ERR_NOT_FOUND' using errcode = 'P0002'; end if;
  end if;

  insert into public.advertisement_translations (ad_id, locale, title, cta_label)
  values (v_id, 'tr', trim(v_tr ->> 'title'), nullif(trim(v_tr ->> 'cta_label'), ''))
  on conflict (ad_id, locale) do update set title = excluded.title, cta_label = excluded.cta_label;
  if coalesce(trim(v_en ->> 'title'), '') <> '' then
    insert into public.advertisement_translations (ad_id, locale, title, cta_label)
    values (v_id, 'en', trim(v_en ->> 'title'), nullif(trim(v_en ->> 'cta_label'), ''))
    on conflict (ad_id, locale) do update set title = excluded.title, cta_label = excluded.cta_label;
  else
    delete from public.advertisement_translations where ad_id = v_id and locale = 'en';
  end if;

  return v_id;
end;
$$;

create or replace function public.admin_save_sponsorship(p jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_place uuid;
begin
  perform private.require_ads();
  select id into v_place from public.places where slug = p ->> 'place_slug' and status = 'published' and deleted_at is null;
  if v_place is null then
    raise exception 'ERR_VALIDATION: Yayındaki mekan bulunamadı' using errcode = '22023';
  end if;
  if (p ->> 'status') not in ('draft', 'active', 'paused', 'ended') then
    raise exception 'ERR_VALIDATION: durum' using errcode = '22023';
  end if;

  if v_id is null then
    insert into public.sponsored_places (place_id, scope, category_id, district_id, starts_at, ends_at, priority, status,
      daily_impression_cap, created_by)
    values (v_place, p ->> 'scope', nullif(p ->> 'category_id', '')::uuid, nullif(p ->> 'district_id', '')::uuid,
      (p ->> 'starts_at')::timestamptz, (p ->> 'ends_at')::timestamptz, coalesce((p ->> 'priority')::smallint, 0),
      (p ->> 'status')::public.promo_status, nullif(p ->> 'daily_impression_cap', '')::int, auth.uid())
    returning id into v_id;
  else
    update public.sponsored_places set
      place_id = v_place, scope = p ->> 'scope',
      category_id = case when p ->> 'scope' = 'category' then nullif(p ->> 'category_id', '')::uuid end,
      district_id = case when p ->> 'scope' = 'district' then nullif(p ->> 'district_id', '')::uuid end,
      starts_at = (p ->> 'starts_at')::timestamptz, ends_at = (p ->> 'ends_at')::timestamptz,
      priority = coalesce((p ->> 'priority')::smallint, 0), status = (p ->> 'status')::public.promo_status,
      daily_impression_cap = nullif(p ->> 'daily_impression_cap', '')::int
    where id = v_id;
    if not found then raise exception 'ERR_NOT_FOUND' using errcode = 'P0002'; end if;
  end if;

  return v_id;
end;
$$;

-- Günlük seri (reklam veya sponsorluk)
create or replace function public.promotion_stats(p_kind text, p_id uuid, p_days integer default 30)
returns table (day date, impressions integer, clicks integer)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_days int := least(greatest(coalesce(p_days, 30), 1), 180);
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if p_kind not in ('advertisement', 'sponsored_place') then
    raise exception 'ERR_VALIDATION' using errcode = '22023';
  end if;
  -- ad_stats_daily RLS'i: personel veya ilgili işletme yöneticisi görür
  return query
    select g.d::date, coalesce(s.impressions, 0), coalesce(s.clicks, 0)
    from generate_series(v_today - (v_days - 1), v_today, interval '1 day') g(d)
    left join public.ad_stats_daily s on s.day = g.d::date and s.subject_type = p_kind and s.subject_id = p_id
    order by 1;
end;
$$;

-- İşletmenin reklam ve sponsorlukları (yönetici+)
create or replace function public.business_promotions(p_business uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
begin
  perform private.require_business(p_business, 'manager');
  return jsonb_build_object(
    'advertisements', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'title', t.title, 'placement_key', a.placement_key, 'status', a.status,
        'starts_at', a.starts_at, 'ends_at', a.ends_at,
        'impressions', coalesce((select sum(d.impressions) from public.ad_stats_daily d where d.subject_type = 'advertisement' and d.subject_id = a.id), 0),
        'clicks', coalesce((select sum(d.clicks) from public.ad_stats_daily d where d.subject_type = 'advertisement' and d.subject_id = a.id), 0))
        order by a.starts_at desc)
      from public.advertisements a
      left join public.advertisement_translations t on t.ad_id = a.id and t.locale = 'tr'
      where a.business_id = p_business), '[]'::jsonb),
    'sponsorships', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'place_name', pt.name, 'scope', s.scope, 'status', s.status,
        'starts_at', s.starts_at, 'ends_at', s.ends_at,
        'impressions', coalesce((select sum(d.impressions) from public.ad_stats_daily d where d.subject_type = 'sponsored_place' and d.subject_id = s.id), 0),
        'clicks', coalesce((select sum(d.clicks) from public.ad_stats_daily d where d.subject_type = 'sponsored_place' and d.subject_id = s.id), 0))
        order by s.starts_at desc)
      from public.sponsored_places s
      join public.places p on p.id = s.place_id and p.business_id = p_business
      left join public.place_translations pt on pt.place_id = p.id and pt.locale = 'tr'), '[]'::jsonb));
end;
$$;

grant execute on function public.admin_list_promotions(text, text) to authenticated;
grant execute on function public.admin_promotion_editor(text, uuid) to authenticated;
grant execute on function public.admin_save_ad(jsonb) to authenticated;
grant execute on function public.admin_save_sponsorship(jsonb) to authenticated;
grant execute on function public.promotion_stats(text, uuid, integer) to authenticated;
grant execute on function public.business_promotions(uuid) to authenticated;
