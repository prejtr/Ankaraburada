-- =============================================================================
-- Ankara Burada · 0017 · Yönetim paneli RPC'leri (Aşama 7)
-- Yazma yetkisi RLS + private.has_permission ile denetlenir; fonksiyonlar
-- açık hata kodlarıyla (ERR_FORBIDDEN, ERR_VALIDATION) erken reddeder.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Oturumdaki kişinin personel bağlamı: roller ve etkin izinler
-- -----------------------------------------------------------------------------
create or replace function public.get_my_staff_context()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'user_id', auth.uid(),
    'display_name', (select p.display_name from public.profiles p where p.id = auth.uid()),
    'is_admin', private.is_admin(),
    'roles', coalesce((select jsonb_agg(ur.role_key order by ur.role_key)
                       from public.user_roles ur where ur.user_id = auth.uid()), '[]'::jsonb),
    'permissions', coalesce((select jsonb_agg(pm.key order by pm.key)
                             from public.permissions pm where private.has_permission(pm.key)), '[]'::jsonb)
  ) end;
$$;
revoke all on function public.get_my_staff_context() from public, anon;
grant execute on function public.get_my_staff_context() to authenticated;

-- -----------------------------------------------------------------------------
-- Özet sayaçlar. SECURITY INVOKER: her sayı RLS'ten geçer, yetkisi olmayan 0 görür.
-- -----------------------------------------------------------------------------
create or replace function public.admin_dashboard_counts()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'pending_reviews', (select count(*) from public.reviews where status = 'pending'),
    'open_reports', (select count(*) from public.reports where status in ('open', 'in_review')),
    'pending_photos', (select count(*) from public.place_photos where status = 'pending'),
    'pending_claims', (select count(*) from public.business_claims where status = 'pending'),
    'pending_edit_requests', (select count(*) from public.place_edit_requests where status = 'pending'),
    'pending_suggestions', (select count(*) from public.place_suggestions where status = 'pending'),
    'pending_campaigns', (select count(*) from public.campaigns where status = 'pending'),
    'places_published', (select count(*) from public.places where status = 'published' and deleted_at is null),
    'places_draft', (select count(*) from public.places where status in ('draft', 'pending') and deleted_at is null),
    'places_demo', (select count(*) from public.places where is_demo and deleted_at is null),
    'places_unverified', (select count(*) from public.places
                          where status = 'published' and deleted_at is null
                            and (last_verified_at is null or last_verified_at < now() - interval '180 days')),
    'events_upcoming', (select count(*) from public.events
                        where status = 'published' and coalesce(ends_at, starts_at) >= now())
  );
$$;
revoke all on function public.admin_dashboard_counts() from public, anon;
grant execute on function public.admin_dashboard_counts() to authenticated;

-- -----------------------------------------------------------------------------
-- Mekan listesi (personel; RLS taslakları da gösterir)
-- -----------------------------------------------------------------------------
create or replace function public.admin_list_places(
  p_query text default null,
  p_status public.content_status default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  id uuid, slug text, name text, primary_category_id uuid, district_id uuid,
  status public.content_status, is_demo boolean, business_id uuid,
  last_verified_at timestamptz, updated_at timestamptz, total_count bigint
)
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.has_permission('places.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select p.id, p.slug, coalesce(tr.name, p.slug), p.primary_category_id, p.district_id,
         p.status, p.is_demo, p.business_id, p.last_verified_at, p.updated_at,
         count(*) over ()
  from public.places p
  left join public.place_translations tr on tr.place_id = p.id and tr.locale = 'tr'
  where p.deleted_at is null
    and (p_status is null or p.status = p_status)
    and (p_query is null or btrim(p_query) = ''
         or tr.search_text like '%' || public.ab_normalize(p_query) || '%'
         or p.slug like '%' || public.ab_slugify(p_query) || '%')
  order by p.updated_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;
revoke all on function public.admin_list_places(text, public.content_status, int, int) from public, anon;
grant execute on function public.admin_list_places(text, public.content_status, int, int) to authenticated;

-- -----------------------------------------------------------------------------
-- Mekan düzenleme formu verisi
-- -----------------------------------------------------------------------------
create or replace function public.admin_place_editor(p_id uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v jsonb;
begin
  if not private.has_permission('places.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'id', p.id, 'slug', p.slug, 'status', p.status,
    'primary_category_id', p.primary_category_id, 'district_id', p.district_id,
    'business_id', p.business_id,
    'lat', extensions.st_y(p.location::extensions.geometry),
    'lng', extensions.st_x(p.location::extensions.geometry),
    'address', p.address, 'postal_code', p.postal_code,
    'phone', p.phone, 'website', p.website, 'email', p.email, 'instagram', p.instagram,
    'is_free', p.is_free, 'is_demo', p.is_demo,
    'source_type', p.source_type, 'source_url', p.source_url,
    'last_verified_at', p.last_verified_at, 'published_at', p.published_at,
    'created_at', p.created_at, 'updated_at', p.updated_at,
    'rating_avg', p.rating_avg, 'rating_count', p.rating_count, 'favorite_count', p.favorite_count,
    'translations', coalesce((
      select jsonb_object_agg(t.locale, jsonb_build_object(
        'name', t.name, 'short_description', t.short_description,
        'description', t.description, 'directions_note', t.directions_note,
        'translation_status', t.translation_status))
      from public.place_translations t where t.place_id = p.id), '{}'::jsonb),
    'extra_category_ids', coalesce((select jsonb_agg(pc.category_id) from public.place_categories pc
                                    where pc.place_id = p.id), '[]'::jsonb),
    'tag_ids', coalesce((select jsonb_agg(pt.tag_id) from public.place_tags pt where pt.place_id = p.id), '[]'::jsonb),
    'amenity_ids', coalesce((select jsonb_agg(pa.amenity_id) from public.place_amenities pa
                             where pa.place_id = p.id), '[]'::jsonb),
    'hours', coalesce((select jsonb_agg(jsonb_build_object(
                         'weekday', h.weekday, 'opens', to_char(h.opens, 'HH24:MI'), 'closes', to_char(h.closes, 'HH24:MI'))
                         order by h.weekday, h.opens)
                       from public.opening_hours h where h.place_id = p.id), '[]'::jsonb),
    'verifications', coalesce((select jsonb_agg(jsonb_build_object(
                                 'method', v.method, 'note', v.note, 'verified_at', v.verified_at,
                                 'verified_by', (select pr.display_name from public.profiles pr where pr.id = v.verified_by))
                                 order by v.verified_at desc)
                               from (select * from public.place_verifications pv where pv.place_id = p.id
                                     order by pv.verified_at desc limit 5) v), '[]'::jsonb)
  ) into v
  from public.places p
  where p.id = p_id and p.deleted_at is null;
  return v;
end;
$$;
revoke all on function public.admin_place_editor(uuid) from public, anon;
grant execute on function public.admin_place_editor(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Mekan kaydet (oluştur/güncelle) — tek işlemde tüm ilişkili tablolar.
-- p örneği:
-- {"id": null, "slug": "ornek", "status": "draft", "primary_category_id": "...",
--  "district_id": "...", "lat": 39.9, "lng": 32.85, "address": "...",
--  "translations": {"tr": {"name": "...", ...}, "en": {"name": "..."}},
--  "tag_ids": [], "amenity_ids": [], "extra_category_ids": [],
--  "hours": [{"weekday": 1, "opens": "09:00", "closes": "17:00"}],
--  "verify": {"method": "phone_call", "note": "..."}}
-- -----------------------------------------------------------------------------
create or replace function public.admin_save_place(p jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_lat double precision := (p ->> 'lat')::double precision;
  v_lng double precision := (p ->> 'lng')::double precision;
  v_slug text := nullif(btrim(p ->> 'slug'), '');
  v_tr jsonb := p -> 'translations' -> 'tr';
  v_loc text;
  v_t jsonb;
  v_h jsonb;
begin
  if not private.has_permission('places.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  if v_tr is null or char_length(btrim(coalesce(v_tr ->> 'name', ''))) < 2 then
    raise exception 'ERR_VALIDATION: Türkçe ad zorunlu' using errcode = '22023';
  end if;
  if v_lat is null or v_lng is null or v_lat not between 38.6 and 40.8 or v_lng not between 30.8 and 34.0 then
    raise exception 'ERR_VALIDATION: Konum Ankara il sınırları dışında' using errcode = '22023';
  end if;
  v_slug := coalesce(v_slug, public.ab_slugify(v_tr ->> 'name'));

  if v_id is null then
    insert into public.places (
      slug, primary_category_id, district_id, status, location, address, postal_code,
      phone, website, email, instagram, is_free, source_type, source_url, created_by
    ) values (
      v_slug, (p ->> 'primary_category_id')::uuid, (p ->> 'district_id')::uuid,
      coalesce((p ->> 'status')::public.content_status, 'draft'),
      extensions.st_setsrid(extensions.st_makepoint(v_lng, v_lat), 4326)::extensions.geography,
      btrim(p ->> 'address'), nullif(btrim(p ->> 'postal_code'), ''),
      nullif(btrim(p ->> 'phone'), ''), nullif(btrim(p ->> 'website'), ''),
      nullif(btrim(p ->> 'email'), ''), nullif(btrim(ltrim(p ->> 'instagram', '@')), ''),
      coalesce((p ->> 'is_free')::boolean, false),
      coalesce(nullif(p ->> 'source_type', ''), 'editorial'), nullif(btrim(p ->> 'source_url'), ''),
      auth.uid()
    )
    returning id into v_id;
  else
    update public.places set
      slug = v_slug,
      primary_category_id = (p ->> 'primary_category_id')::uuid,
      district_id = (p ->> 'district_id')::uuid,
      status = coalesce((p ->> 'status')::public.content_status, status),
      location = extensions.st_setsrid(extensions.st_makepoint(v_lng, v_lat), 4326)::extensions.geography,
      address = btrim(p ->> 'address'),
      postal_code = nullif(btrim(p ->> 'postal_code'), ''),
      phone = nullif(btrim(p ->> 'phone'), ''),
      website = nullif(btrim(p ->> 'website'), ''),
      email = nullif(btrim(p ->> 'email'), ''),
      instagram = nullif(btrim(ltrim(p ->> 'instagram', '@')), ''),
      is_free = coalesce((p ->> 'is_free')::boolean, false),
      -- Demo mekanın kaynağı demo kalır (places_demo_source kısıtı).
      source_type = case when is_demo then 'demo' else coalesce(nullif(p ->> 'source_type', ''), source_type) end,
      source_url = nullif(btrim(p ->> 'source_url'), '')
    where id = v_id and deleted_at is null;
    if not found then
      raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
    end if;
  end if;

  -- Çeviriler: ad boşsa o dil silinir (Türkçe zorunlu, yukarıda denetlendi).
  for v_loc, v_t in select key, value from jsonb_each(coalesce(p -> 'translations', '{}'::jsonb)) loop
    if char_length(btrim(coalesce(v_t ->> 'name', ''))) < 2 then
      delete from public.place_translations where place_id = v_id and locale = v_loc;
    else
      insert into public.place_translations (place_id, locale, name, short_description, description, directions_note, translation_status)
      values (v_id, v_loc, btrim(v_t ->> 'name'), nullif(btrim(v_t ->> 'short_description'), ''),
              nullif(btrim(v_t ->> 'description'), ''), nullif(btrim(v_t ->> 'directions_note'), ''),
              coalesce((v_t ->> 'translation_status')::public.translation_status, 'reviewed'))
      on conflict (place_id, locale) do update set
        name = excluded.name, short_description = excluded.short_description,
        description = excluded.description, directions_note = excluded.directions_note,
        translation_status = excluded.translation_status;
    end if;
  end loop;

  if p ? 'extra_category_ids' then
    delete from public.place_categories where place_id = v_id;
    insert into public.place_categories (place_id, category_id)
    select v_id, x::uuid from jsonb_array_elements_text(p -> 'extra_category_ids') x
    where x::uuid <> (p ->> 'primary_category_id')::uuid
    on conflict do nothing;
  end if;
  if p ? 'tag_ids' then
    delete from public.place_tags where place_id = v_id;
    insert into public.place_tags (place_id, tag_id)
    select v_id, x::uuid from jsonb_array_elements_text(p -> 'tag_ids') x on conflict do nothing;
  end if;
  if p ? 'amenity_ids' then
    delete from public.place_amenities where place_id = v_id
      and amenity_id not in (select x::uuid from jsonb_array_elements_text(p -> 'amenity_ids') x);
    insert into public.place_amenities (place_id, amenity_id)
    select v_id, x::uuid from jsonb_array_elements_text(p -> 'amenity_ids') x on conflict do nothing;
  end if;
  if p ? 'hours' then
    delete from public.opening_hours where place_id = v_id;
    for v_h in select value from jsonb_array_elements(p -> 'hours') loop
      insert into public.opening_hours (place_id, weekday, opens, closes)
      values (v_id, (v_h ->> 'weekday')::smallint, (v_h ->> 'opens')::time,
              case when v_h ->> 'closes' = '24:00' then '00:00'::time else (v_h ->> 'closes')::time end);
    end loop;
  end if;

  if p -> 'verify' ->> 'method' is not null then
    insert into public.place_verifications (place_id, verified_by, method, source_url, note)
    values (v_id, auth.uid(), p -> 'verify' ->> 'method', nullif(btrim(p -> 'verify' ->> 'source_url'), ''),
            nullif(btrim(p -> 'verify' ->> 'note'), ''));
  end if;

  return v_id;
end;
$$;
revoke all on function public.admin_save_place(jsonb) from public, anon;
grant execute on function public.admin_save_place(jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- Etkinlikler
-- -----------------------------------------------------------------------------
create or replace function public.admin_list_events(
  p_query text default null,
  p_status public.content_status default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  id uuid, slug text, title text, starts_at timestamptz, ends_at timestamptz,
  status public.content_status, is_demo boolean, place_id uuid, total_count bigint
)
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.has_permission('events.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select e.id, e.slug, coalesce(tr.title, e.slug), e.starts_at, e.ends_at, e.status, e.is_demo, e.place_id,
         count(*) over ()
  from public.events e
  left join public.event_translations tr on tr.event_id = e.id and tr.locale = 'tr'
  where (p_status is null or e.status = p_status)
    and (p_query is null or btrim(p_query) = '' or tr.search_text like '%' || public.ab_normalize(p_query) || '%')
  order by e.starts_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;
revoke all on function public.admin_list_events(text, public.content_status, int, int) from public, anon;
grant execute on function public.admin_list_events(text, public.content_status, int, int) to authenticated;

create or replace function public.admin_event_editor(p_id uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v jsonb;
begin
  if not private.has_permission('events.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'id', e.id, 'slug', e.slug, 'status', e.status, 'place_id', e.place_id,
    'district_id', e.district_id, 'category_id', e.category_id, 'venue_name', e.venue_name,
    'starts_at', e.starts_at, 'ends_at', e.ends_at, 'is_free', e.is_free, 'price_from', e.price_from,
    'ticket_url', e.ticket_url, 'organizer', e.organizer, 'is_demo', e.is_demo,
    'source_type', e.source_type, 'source_url', e.source_url,
    'translations', coalesce((
      select jsonb_object_agg(t.locale, jsonb_build_object(
        'title', t.title, 'summary', t.summary, 'description', t.description))
      from public.event_translations t where t.event_id = e.id), '{}'::jsonb)
  ) into v
  from public.events e where e.id = p_id;
  return v;
end;
$$;
revoke all on function public.admin_event_editor(uuid) from public, anon;
grant execute on function public.admin_event_editor(uuid) to authenticated;

create or replace function public.admin_save_event(p jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_tr jsonb := p -> 'translations' -> 'tr';
  v_place uuid := nullif(p ->> 'place_id', '')::uuid;
  v_slug text := nullif(btrim(p ->> 'slug'), '');
  v_loc text;
  v_t jsonb;
begin
  if not private.has_permission('events.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  if v_tr is null or char_length(btrim(coalesce(v_tr ->> 'title', ''))) < 2 then
    raise exception 'ERR_VALIDATION: Türkçe başlık zorunlu' using errcode = '22023';
  end if;
  if nullif(p ->> 'starts_at', '') is null then
    raise exception 'ERR_VALIDATION: Başlangıç zamanı zorunlu' using errcode = '22023';
  end if;
  v_slug := coalesce(v_slug, public.ab_slugify(v_tr ->> 'title'));

  if v_id is null then
    insert into public.events (slug, status, created_by, starts_at) values (v_slug, 'draft', auth.uid(), (p ->> 'starts_at')::timestamptz)
    returning id into v_id;
  end if;

  update public.events e set
    slug = v_slug,
    status = coalesce((p ->> 'status')::public.content_status, e.status),
    place_id = v_place,
    -- Mekana bağlıysa konum ve ilçe mekandan alınır.
    district_id = coalesce((select pl.district_id from public.places pl where pl.id = v_place), nullif(p ->> 'district_id', '')::uuid),
    location = (select pl.location from public.places pl where pl.id = v_place),
    category_id = nullif(p ->> 'category_id', '')::uuid,
    venue_name = nullif(btrim(p ->> 'venue_name'), ''),
    starts_at = (p ->> 'starts_at')::timestamptz,
    ends_at = nullif(p ->> 'ends_at', '')::timestamptz,
    is_free = coalesce((p ->> 'is_free')::boolean, false),
    price_from = nullif(p ->> 'price_from', '')::numeric,
    ticket_url = nullif(btrim(p ->> 'ticket_url'), ''),
    organizer = nullif(btrim(p ->> 'organizer'), ''),
    source_type = case when e.is_demo then 'demo' else coalesce(nullif(p ->> 'source_type', ''), e.source_type) end,
    source_url = nullif(btrim(p ->> 'source_url'), '')
  where e.id = v_id;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;

  for v_loc, v_t in select key, value from jsonb_each(coalesce(p -> 'translations', '{}'::jsonb)) loop
    if char_length(btrim(coalesce(v_t ->> 'title', ''))) < 2 then
      delete from public.event_translations where event_id = v_id and locale = v_loc;
    else
      insert into public.event_translations (event_id, locale, title, summary, description)
      values (v_id, v_loc, btrim(v_t ->> 'title'), nullif(btrim(v_t ->> 'summary'), ''), nullif(btrim(v_t ->> 'description'), ''))
      on conflict (event_id, locale) do update set
        title = excluded.title, summary = excluded.summary, description = excluded.description;
    end if;
  end loop;
  return v_id;
end;
$$;
revoke all on function public.admin_save_event(jsonb) from public, anon;
grant execute on function public.admin_save_event(jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- Kullanıcı listesi (e-posta auth şemasında olduğu için SECURITY DEFINER)
-- -----------------------------------------------------------------------------
create or replace function public.admin_list_users(
  p_query text default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  id uuid, display_name text, email text, created_at timestamptz, last_sign_in_at timestamptz,
  roles text[], banned_until timestamptz, is_banned boolean, ban_reason text, total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (private.has_permission('users.ban') or private.has_permission('roles.manage')) then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select pr.id, pr.display_name, u.email::text, pr.created_at, u.last_sign_in_at,
         coalesce((select array_agg(ur.role_key order by ur.role_key) from public.user_roles ur where ur.user_id = pr.id), '{}'),
         b.banned_until,
         b.user_id is not null and (b.banned_until is null or b.banned_until > now()),
         b.reason,
         count(*) over ()
  from public.profiles pr
  join auth.users u on u.id = pr.id
  left join public.user_bans b on b.user_id = pr.id
  where not pr.is_deleted
    and (p_query is null or btrim(p_query) = ''
         or public.ab_normalize(pr.display_name) like '%' || public.ab_normalize(p_query) || '%'
         or lower(u.email) like '%' || lower(btrim(p_query)) || '%')
  order by pr.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;
revoke all on function public.admin_list_users(text, int, int) from public, anon;
grant execute on function public.admin_list_users(text, int, int) to authenticated;
