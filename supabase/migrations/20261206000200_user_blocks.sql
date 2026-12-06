-- =============================================================================
-- Ankara Burada · Kullanıcı engelleme (Aşama 12 · App Store 1.2 / Play UGC kuralları)
--
--  user_blocks                    → kim kimi engelledi (yalnızca sahibi görür)
--  block_review_author(review_id) → yorumu yazan kişiyi engeller (kimliği istemciye açılmaz)
--  get_my_blocks()                → engellenen kişiler (görünen adlarıyla)
--  unblock_user(user_id)          → engeli kaldırır
--  get_place_detail               → engellenen kişilerin yorumlarını gizler
-- =============================================================================

create table public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index user_blocks_blocked_idx on public.user_blocks (blocked_id);

alter table public.user_blocks enable row level security;

create policy user_blocks_select_own on public.user_blocks
  for select to authenticated using (blocker_id = (select auth.uid()));
create policy user_blocks_delete_own on public.user_blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));

revoke all on public.user_blocks from anon, authenticated;
grant select, delete on public.user_blocks to authenticated;
-- get_place_detail (SECURITY INVOKER) misafirlerce de çağrılır; misafir için politika
-- olmadığından RLS hiç satır döndürmez.
grant select on public.user_blocks to anon;

-- Yorum sahibini engeller. Kullanıcı kimlikleri istemciye açılmadığı için yorum kimliği alınır.
create or replace function public.block_review_author(p_review_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_author uuid;
begin
  if v_me is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select user_id into v_author from public.reviews where id = p_review_id and status = 'published';
  if v_author is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_author = v_me then
    raise exception 'cannot_block_self' using errcode = '22023';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (v_me, v_author)
  on conflict do nothing;
end;
$$;

create or replace function public.get_my_blocks()
returns table (user_id uuid, display_name text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked_id, coalesce(p.display_name, ''), b.created_at
  from public.user_blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$$;

create or replace function public.unblock_user(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.user_blocks where blocker_id = (select auth.uid()) and blocked_id = p_user_id;
$$;

revoke all on function public.block_review_author(uuid) from public, anon;
revoke all on function public.get_my_blocks() from public, anon;
revoke all on function public.unblock_user(uuid) from public, anon;
grant execute on function public.block_review_author(uuid) to authenticated;
grant execute on function public.get_my_blocks() to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;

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
          -- Oturum açan kullanıcının engellediği kişilerin yorumları gösterilmez
          and not exists (select 1 from public.user_blocks ub
                          where ub.blocker_id = (select auth.uid()) and ub.blocked_id = rv.user_id)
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
