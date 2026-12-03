-- =============================================================================
-- Ankara Burada · 0015 · Mekan ve etkinlik detayı (Aşama 5)
--
--  get_place_detail(slug, locale)  → tek istekte detay ekranının tüm verisi (jsonb)
--  get_event_detail(slug, locale)  → etkinlik detayı (jsonb)
--  get_upcoming_events(...)        → etkinlik listesi (sayfalı)
--
-- Hepsi SECURITY INVOKER: RLS geçerlidir. Yayımda olmayan içerik için null döner.
-- Yorumlarda yalnızca yayımlanmış olanlar (kullanıcının kendi bekleyen yorumu dahil edilmez).
-- =============================================================================

create or replace function public.get_place_detail(p_slug text, p_locale text default 'tr')
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  p public.places;
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_result jsonb;
begin
  if p_locale is null or p_locale not in (select code from public.locales) then
    p_locale := 'tr';
  end if;

  select * into p from public.places
  where slug = p_slug and status = 'published' and deleted_at is null;
  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'name', coalesce(tl.name, tr.name),
    'short_description', coalesce(tl.short_description, tr.short_description),
    'description', coalesce(tl.description, tr.description),
    'directions_note', coalesce(tl.directions_note, tr.directions_note),
    'translation_status', case when tl.place_id is not null then tl.translation_status::text else 'missing' end,
    'primary_category_id', p.primary_category_id,
    'category_ids', coalesce((select jsonb_agg(pc.category_id) from public.place_categories pc where pc.place_id = p.id), '[]'::jsonb),
    'district_id', p.district_id,
    'address', p.address,
    'postal_code', p.postal_code,
    'phone', p.phone,
    'website', p.website,
    'email', p.email,
    'instagram', p.instagram,
    'lat', extensions.st_y(p.location::extensions.geometry),
    'lng', extensions.st_x(p.location::extensions.geometry),
    'is_free', p.is_free,
    'price_note_required', p.price_note_required,
    'rating_avg', p.rating_avg,
    'rating_count', p.rating_count,
    'favorite_count', p.favorite_count,
    'is_open', public.is_place_open(p.id, now()),
    'source_type', p.source_type,
    'source_url', p.source_url,
    'last_verified_at', p.last_verified_at,
    'updated_at', greatest(p.updated_at, coalesce(tl.updated_at, tr.updated_at)),
    'is_demo', p.is_demo,

    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('weekday', h.weekday, 'opens', to_char(h.opens, 'HH24:MI'),
                                          'closes', to_char(h.closes, 'HH24:MI'))
                       order by h.weekday, h.opens)
      from public.opening_hours h where h.place_id = p.id), '[]'::jsonb),

    'hour_exceptions', coalesce((
      select jsonb_agg(jsonb_build_object('date', e.date, 'is_closed', e.is_closed,
                                          'opens', to_char(e.opens, 'HH24:MI'), 'closes', to_char(e.closes, 'HH24:MI'),
                                          'note', e.note) order by e.date)
      from public.opening_hour_exceptions e
      where e.place_id = p.id and e.date between v_today and v_today + 30), '[]'::jsonb),

    'prices', coalesce((
      select jsonb_agg(jsonb_build_object('id', pr.id, 'amount', pr.amount, 'currency', pr.currency,
                                          'label', coalesce(ptl.label, ptr.label), 'note', coalesce(ptl.note, ptr.note))
                       order by pr.sort_order, pr.amount nulls last)
      from public.place_prices pr
      left join public.place_price_translations ptl on ptl.price_id = pr.id and ptl.locale = p_locale
      left join public.place_price_translations ptr on ptr.price_id = pr.id and ptr.locale = 'tr'
      where pr.place_id = p.id
        and (pr.valid_from is null or pr.valid_from <= v_today)
        and (pr.valid_until is null or pr.valid_until >= v_today)), '[]'::jsonb),

    'amenities', coalesce((
      select jsonb_agg(jsonb_build_object('key', a.key, 'icon', a.icon,
                                          'name', coalesce(atl.name, atr.name, a.key), 'note', pa.note)
                       order by a.sort_order)
      from public.place_amenities pa
      join public.amenities a on a.id = pa.amenity_id
      left join public.amenity_translations atl on atl.amenity_id = a.id and atl.locale = p_locale
      left join public.amenity_translations atr on atr.amenity_id = a.id and atr.locale = 'tr'
      where pa.place_id = p.id), '[]'::jsonb),

    'attributes', coalesce((
      select jsonb_agg(jsonb_build_object('key', d.key, 'type', d.type,
                                          'label', coalesce(dtl.label, dtr.label, d.key), 'value', v.value)
                       order by d.sort_order)
      from public.place_attribute_values v
      join public.attribute_definitions d on d.id = v.attribute_id
      left join public.attribute_definition_translations dtl on dtl.attribute_id = d.id and dtl.locale = p_locale
      left join public.attribute_definition_translations dtr on dtr.attribute_id = d.id and dtr.locale = 'tr'
      where v.place_id = p.id), '[]'::jsonb),

    'photos', coalesce((
      select jsonb_agg(jsonb_build_object('id', ph.id, 'path', ph.storage_path, 'blurhash', ph.blurhash,
                                          'width', ph.width, 'height', ph.height,
                                          'caption', ph.caption, 'attribution', ph.attribution, 'source', ph.source)
                       order by (ph.id = p.cover_photo_id) desc, ph.sort_order, ph.created_at)
      from public.place_photos ph
      where ph.place_id = p.id and ph.status = 'approved' and ph.storage_bucket = 'place-media'), '[]'::jsonb),

    'reviews', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at desc) from (
        select rv.id, rv.rating, rv.body, rv.locale, rv.created_at,
               coalesce(pf.display_name, '') as author,
               (select jsonb_build_object('body', rr.body, 'created_at', rr.created_at)
                from public.review_replies rr where rr.review_id = rv.id and rr.status = 'published') as reply
        from public.reviews rv
        left join public.profiles pf on pf.id = rv.user_id
        where rv.place_id = p.id and rv.status = 'published'
        order by rv.created_at desc
        limit 3) r), '[]'::jsonb),

    'events', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'slug', e.slug, 'title', coalesce(etl.title, etr.title),
                                          'starts_at', e.starts_at, 'is_free', e.is_free, 'is_demo', e.is_demo)
                       order by e.starts_at)
      from public.events e
      left join public.event_translations etl on etl.event_id = e.id and etl.locale = p_locale
      left join public.event_translations etr on etr.event_id = e.id and etr.locale = 'tr'
      where e.place_id = p.id and e.status = 'published' and coalesce(e.ends_at, e.starts_at) >= now()), '[]'::jsonb)
  )
  into v_result
  from (select 1) _
  left join public.place_translations tl on tl.place_id = p.id and tl.locale = p_locale
  left join public.place_translations tr on tr.place_id = p.id and tr.locale = 'tr';

  return v_result;
end;
$$;

grant execute on function public.get_place_detail(text, text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Etkinlik detayı
-- -----------------------------------------------------------------------------
create or replace function public.get_event_detail(p_slug text, p_locale text default 'tr')
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', e.id,
    'slug', e.slug,
    'title', coalesce(tl.title, tr.title),
    'summary', coalesce(tl.summary, tr.summary),
    'description', coalesce(tl.description, tr.description),
    'translation_status', case when tl.event_id is not null then tl.translation_status::text else 'missing' end,
    'starts_at', e.starts_at,
    'ends_at', e.ends_at,
    'is_free', e.is_free,
    'price_from', e.price_from,
    'ticket_url', e.ticket_url,
    'organizer', e.organizer,
    'cover_path', e.cover_path,
    'venue_name', coalesce(e.venue_name, ptl.name, ptr.name),
    'place_slug', pl.slug,
    'district_id', coalesce(e.district_id, pl.district_id),
    'category_id', e.category_id,
    'lat', extensions.st_y(coalesce(e.location, pl.location)::extensions.geometry),
    'lng', extensions.st_x(coalesce(e.location, pl.location)::extensions.geometry),
    'address', pl.address,
    'source_type', e.source_type,
    'source_url', e.source_url,
    'is_demo', e.is_demo,
    'updated_at', e.updated_at
  )
  from public.events e
  left join public.event_translations tl on tl.event_id = e.id and tl.locale = p_locale
  left join public.event_translations tr on tr.event_id = e.id and tr.locale = 'tr'
  -- Mekan yayımda değilse RLS satırı gizler; etkinlik yine görünür ama mekan bağlantısı olmaz.
  left join public.places pl on pl.id = e.place_id and pl.status = 'published' and pl.deleted_at is null
  left join public.place_translations ptl on ptl.place_id = pl.id and ptl.locale = p_locale
  left join public.place_translations ptr on ptr.place_id = pl.id and ptr.locale = 'tr'
  where e.slug = p_slug and e.status = 'published';
$$;

grant execute on function public.get_event_detail(text, text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Etkinlik listesi (bugünden itibaren, sayfalı). Devam eden etkinlikler dahil.
-- -----------------------------------------------------------------------------
create or replace function public.get_upcoming_events(
  p_locale text default 'tr',
  p_free_only boolean default false,
  p_district uuid default null,
  p_until timestamptz default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.starts_at, x.id), '[]'::jsonb)
  from (
    select e.id, e.slug, coalesce(tl.title, tr.title) as title, coalesce(tl.summary, tr.summary) as summary,
           e.starts_at, e.ends_at, e.is_free, e.price_from, e.cover_path, e.is_demo,
           coalesce(e.district_id, pl.district_id) as district_id, e.category_id,
           coalesce(e.venue_name, ptl.name, ptr.name) as venue_name
    from public.events e
    left join public.event_translations tl on tl.event_id = e.id and tl.locale = p_locale
    left join public.event_translations tr on tr.event_id = e.id and tr.locale = 'tr'
    left join public.places pl on pl.id = e.place_id and pl.status = 'published' and pl.deleted_at is null
    left join public.place_translations ptl on ptl.place_id = pl.id and ptl.locale = p_locale
    left join public.place_translations ptr on ptr.place_id = pl.id and ptr.locale = 'tr'
    where e.status = 'published'
      and coalesce(e.ends_at, e.starts_at) >= now()
      and (p_until is null or e.starts_at < p_until)
      and (not coalesce(p_free_only, false) or e.is_free)
      and (p_district is null or coalesce(e.district_id, pl.district_id) = p_district)
    order by e.starts_at, e.id
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
    offset greatest(coalesce(p_offset, 0), 0)
  ) x;
$$;

grant execute on function public.get_upcoming_events(text, boolean, uuid, timestamptz, integer, integer) to anon, authenticated;
