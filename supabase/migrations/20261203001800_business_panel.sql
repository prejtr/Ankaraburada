-- =============================================================================
-- Ankara Burada · 0018 · İşletme paneli RPC'leri (Aşama 8)
--
-- İlkeler
--  * Serbest alanlar (iletişim, saatler, olanaklar) RLS + guard_place_update ile
--    doğrudan; ad/adres/konum/kategori/açıklama place_edit_requests ile onaya gider.
--  * Paket kotaları (fotoğraf, kampanya, istatistik) veritabanında uygulanır.
--    Etkin abonelik yoksa 'free' paketin özellikleri geçerlidir.
--  * Ödeme alınmaz: paket ataması yalnızca personel tarafından (Aşama 10).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Paket özellikleri
-- -----------------------------------------------------------------------------
create or replace function private.business_features(p_business uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select sp.features from public.business_subscriptions bs
       join public.subscription_plans sp on sp.id = bs.plan_id
      where bs.business_id = p_business
        and bs.status in ('trialing', 'active', 'past_due')
        and now() < bs.current_period_end
      order by bs.current_period_end desc limit 1),
    (select features from public.subscription_plans where code = 'free'),
    '{}'::jsonb
  );
$$;
revoke all on function private.business_features(uuid) from public;
grant execute on function private.business_features(uuid) to authenticated;

create or replace function private.require_business(p_business uuid, p_min_role public.business_member_role default 'editor')
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_business is null or not private.is_business_member(p_business, p_min_role) then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
end;
$$;
revoke all on function private.require_business(uuid, public.business_member_role) from public;
grant execute on function private.require_business(uuid, public.business_member_role) to authenticated;

-- İşletme fotoğrafı kotası (doğrudan insert dahil her yolda)
create or replace function private.enforce_business_photo_quota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
  v_max int;
  v_used int;
begin
  if new.source <> 'business' then
    return new;
  end if;
  select business_id into v_business from public.places where id = new.place_id;
  v_max := coalesce((private.business_features(v_business) ->> 'max_photos')::int, 0);
  select count(*) into v_used from public.place_photos
   where place_id = new.place_id and source = 'business' and status in ('pending', 'approved');
  if v_used >= v_max then
    raise exception 'ERR_PLAN_LIMIT: paketiniz bu mekan için en fazla % fotoğrafa izin veriyor', v_max
      using errcode = '54000';
  end if;
  return new;
end;
$$;
create trigger place_photos_business_quota before insert on public.place_photos
  for each row execute function private.enforce_business_photo_quota();

-- Kampanya kotası: personel dışındaki eklemelerde aylık hak kontrolü
create or replace function private.enforce_campaign_quota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max int;
  v_used int;
begin
  if private.has_permission('campaigns.moderate') or auth.uid() is null then
    return new;
  end if;
  v_max := coalesce((private.business_features(new.business_id) ->> 'campaigns_per_month')::int, 0);
  select count(*) into v_used from public.campaigns
   where business_id = new.business_id
     and created_at >= date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  if v_used >= v_max then
    raise exception 'ERR_PLAN_LIMIT: paketinizin aylık kampanya hakkı doldu (% kampanya)', v_max
      using errcode = '54000';
  end if;
  return new;
end;
$$;
create trigger campaigns_quota before insert on public.campaigns
  for each row execute function private.enforce_campaign_quota();

-- Son sahip ekipten çıkarılamaz / düşürülemez
create or replace function private.guard_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.business_accounts where id = old.business_id)
     and not exists (select 1 from public.business_members
                      where business_id = old.business_id and role = 'owner' and user_id <> old.user_id) then
    -- İşletme hesabı silinirken (cascade) izin ver
    if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
      return old;
    end if;
    raise exception 'ERR_LAST_OWNER: işletmenin en az bir sahibi olmalı' using errcode = '55000';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger business_members_last_owner before update or delete on public.business_members
  for each row execute function private.guard_last_owner();

-- -----------------------------------------------------------------------------
-- Oturumdaki kullanıcının işletmeleri
-- -----------------------------------------------------------------------------
create or replace function public.get_my_businesses()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', b.id, 'display_name', b.display_name, 'status', b.status,
      'verified_at', b.verified_at, 'role', m.role,
      'place_count', (select count(*) from public.places p where p.business_id = b.id and p.deleted_at is null),
      'pending_claims', (select count(*) from public.business_claims c where c.business_id = b.id and c.status = 'pending')
    ) order by b.created_at), '[]'::jsonb)
  from public.business_members m
  join public.business_accounts b on b.id = m.business_id
  where m.user_id = auth.uid();
$$;
revoke all on function public.get_my_businesses() from public, anon;
grant execute on function public.get_my_businesses() to authenticated;

-- -----------------------------------------------------------------------------
-- Özet
-- -----------------------------------------------------------------------------
create or replace function public.business_dashboard(p_business uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role public.business_member_role;
begin
  perform private.require_business(p_business);
  select role into v_role from public.business_members where business_id = p_business and user_id = auth.uid();

  return jsonb_build_object(
    'business', (select jsonb_build_object('id', b.id, 'display_name', b.display_name, 'legal_name', b.legal_name,
                   'tax_number', b.tax_number, 'tax_office', b.tax_office, 'email', b.email, 'phone', b.phone,
                   'status', b.status, 'verified_at', b.verified_at)
                 from public.business_accounts b where b.id = p_business),
    'role', v_role,
    'features', private.business_features(p_business),
    'subscription', (select jsonb_build_object('plan_code', sp.code,
                       'plan_name', coalesce((select t.name from public.subscription_plan_translations t
                                              where t.plan_id = sp.id and t.locale = 'tr'), sp.code),
                       'status', bs.status,
                       'current_period_end', bs.current_period_end, 'cancel_at_period_end', bs.cancel_at_period_end)
                     from public.business_subscriptions bs join public.subscription_plans sp on sp.id = bs.plan_id
                     where bs.business_id = p_business and bs.status in ('trialing', 'active', 'past_due')
                     order by bs.current_period_end desc limit 1),
    'places', coalesce((select jsonb_agg(jsonb_build_object(
                 'id', p.id, 'slug', p.slug, 'status', p.status, 'is_demo', p.is_demo,
                 'name', coalesce(t.name, p.slug), 'rating_avg', p.rating_avg, 'rating_count', p.rating_count,
                 'favorite_count', p.favorite_count, 'last_verified_at', p.last_verified_at,
                 'pending_edit', exists (select 1 from public.place_edit_requests e
                                         where e.place_id = p.id and e.status = 'pending')
               ) order by t.name)
               from public.places p
               left join public.place_translations t on t.place_id = p.id and t.locale = 'tr'
               where p.business_id = p_business and p.deleted_at is null), '[]'::jsonb),
    'counts', jsonb_build_object(
      'pending_claims', (select count(*) from public.business_claims where business_id = p_business and status = 'pending'),
      'pending_edit_requests', (select count(*) from public.place_edit_requests where business_id = p_business and status = 'pending'),
      'campaigns_pending', (select count(*) from public.campaigns where business_id = p_business and status = 'pending'),
      'campaigns_active', (select count(*) from public.campaigns where business_id = p_business and status = 'active' and now() between starts_at and ends_at),
      'pending_photos', (select count(*) from public.place_photos ph join public.places p on p.id = ph.place_id
                         where p.business_id = p_business and ph.source = 'business' and ph.status = 'pending'),
      'unreplied_reviews', (select count(*) from public.reviews r join public.places p on p.id = r.place_id
                            where p.business_id = p_business and r.status = 'published'
                              and not exists (select 1 from public.review_replies rr where rr.review_id = r.id))
    )
  );
end;
$$;
revoke all on function public.business_dashboard(uuid) from public, anon;
grant execute on function public.business_dashboard(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Sahiplik başvurusu için mekan arama ve başvuru
-- -----------------------------------------------------------------------------
create or replace function public.business_search_places(p_business uuid, p_query text, p_limit int default 20)
returns table (id uuid, slug text, name text, district text, address text, is_claimed boolean, my_claim_status public.request_status)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business(p_business, 'owner');
  if char_length(btrim(coalesce(p_query, ''))) < 2 then
    return;
  end if;
  return query
    select p.id, p.slug, coalesce(t.name, p.slug), coalesce(dt.name, d.slug), p.address,
           p.business_id is not null,
           (select c.status from public.business_claims c where c.place_id = p.id and c.business_id = p_business
             order by c.created_at desc limit 1)
      from public.places p
      left join public.place_translations t on t.place_id = p.id and t.locale = 'tr'
      join public.districts d on d.id = p.district_id
      left join public.district_translations dt on dt.district_id = d.id and dt.locale = 'tr'
     where p.status = 'published' and p.deleted_at is null
       and (public.ab_normalize(coalesce(t.name, '')) like '%' || public.ab_normalize(p_query) || '%'
            or public.ab_normalize(p.address) like '%' || public.ab_normalize(p_query) || '%')
     order by t.name
     limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;
$$;
revoke all on function public.business_search_places(uuid, text, int) from public, anon;
grant execute on function public.business_search_places(uuid, text, int) to authenticated;

create or replace function public.business_submit_claim(
  p_business uuid, p_place uuid, p_contact_name text, p_contact_phone text,
  p_role text default null, p_note text default null, p_evidence text[] default '{}'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_path text;
begin
  perform private.require_business(p_business, 'owner');
  if exists (select 1 from public.places where id = p_place and business_id is not null) then
    raise exception 'ERR_VALIDATION: bu mekan zaten bir işletmeye bağlı; hatalıysa destek ile iletişime geçin'
      using errcode = '22023';
  end if;
  foreach v_path in array coalesce(p_evidence, '{}') loop
    if split_part(v_path, '/', 1) <> p_business::text then
      raise exception 'ERR_VALIDATION: belge yolu geçersiz' using errcode = '22023';
    end if;
  end loop;
  insert into public.business_claims (business_id, place_id, submitted_by, contact_name, contact_phone,
                                      role_at_business, note, evidence_paths)
  values (p_business, p_place, auth.uid(), btrim(p_contact_name), btrim(p_contact_phone),
          nullif(btrim(p_role), ''), nullif(btrim(p_note), ''), coalesce(p_evidence, '{}'))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.business_submit_claim(uuid, uuid, text, text, text, text, text[]) from public, anon;
grant execute on function public.business_submit_claim(uuid, uuid, text, text, text, text, text[]) to authenticated;

-- -----------------------------------------------------------------------------
-- Mekan düzenleme
-- -----------------------------------------------------------------------------
create or replace function public.business_place_editor(p_place uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_business uuid;
begin
  select business_id into v_business from public.places where id = p_place and deleted_at is null;
  perform private.require_business(v_business);

  return (
    select jsonb_build_object(
      'id', p.id, 'slug', p.slug, 'status', p.status, 'business_id', p.business_id, 'is_demo', p.is_demo,
      'primary_category_id', p.primary_category_id, 'district_id', p.district_id,
      'lat', round(extensions.st_y(p.location::extensions.geometry)::numeric, 6),
      'lng', round(extensions.st_x(p.location::extensions.geometry)::numeric, 6),
      'address', p.address, 'postal_code', p.postal_code,
      'phone', p.phone, 'website', p.website, 'email', p.email, 'instagram', p.instagram,
      'is_free', p.is_free, 'cover_photo_id', p.cover_photo_id,
      'rating_avg', p.rating_avg, 'rating_count', p.rating_count, 'favorite_count', p.favorite_count,
      'translations', coalesce((select jsonb_object_agg(t.locale, jsonb_build_object(
          'name', t.name, 'short_description', t.short_description, 'description', t.description,
          'translation_status', t.translation_status))
        from public.place_translations t where t.place_id = p.id), '{}'::jsonb),
      'hours', coalesce((select jsonb_agg(jsonb_build_object('weekday', h.weekday,
          'opens', to_char(h.opens, 'HH24:MI'), 'closes', to_char(h.closes, 'HH24:MI')) order by h.weekday, h.opens)
        from public.opening_hours h where h.place_id = p.id), '[]'::jsonb),
      'amenity_ids', coalesce((select jsonb_agg(a.amenity_id) from public.place_amenities a where a.place_id = p.id), '[]'::jsonb),
      'pending_edit', (select jsonb_build_object('id', e.id, 'changes', e.changes, 'created_at', e.created_at)
                       from public.place_edit_requests e where e.place_id = p.id and e.status = 'pending'
                       order by e.created_at desc limit 1),
      'last_decision', (select jsonb_build_object('status', e.status, 'review_note', e.review_note, 'reviewed_at', e.reviewed_at)
                        from public.place_edit_requests e where e.place_id = p.id and e.status in ('approved', 'rejected')
                        order by e.reviewed_at desc nulls last limit 1),
      'photos', coalesce((select jsonb_agg(jsonb_build_object('id', ph.id, 'bucket', ph.storage_bucket,
          'path', ph.storage_path, 'status', ph.status, 'source', ph.source, 'caption', ph.caption,
          'created_at', ph.created_at) order by ph.created_at desc)
        from public.place_photos ph where ph.place_id = p.id and (ph.source = 'business' or ph.status = 'approved')), '[]'::jsonb),
      'max_photos', coalesce((private.business_features(p.business_id) ->> 'max_photos')::int, 0)
    )
    from public.places p where p.id = p_place
  );
end;
$$;
revoke all on function public.business_place_editor(uuid) from public, anon;
grant execute on function public.business_place_editor(uuid) to authenticated;

-- Serbest alanlar: iletişim, ücretsiz giriş, saatler, olanaklar (RLS ve guard ile, tek işlemde)
create or replace function public.business_save_place(p jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := (p ->> 'id')::uuid;
  v_h jsonb;
begin
  if not private.owns_place(v_id) then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  update public.places set
    phone = nullif(btrim(p ->> 'phone'), ''),
    website = nullif(btrim(p ->> 'website'), ''),
    email = nullif(btrim(p ->> 'email'), ''),
    instagram = nullif(btrim(p ->> 'instagram'), ''),
    is_free = coalesce((p ->> 'is_free')::boolean, false)
  where id = v_id;

  if p ? 'hours' then
    delete from public.opening_hours where place_id = v_id;
    for v_h in select value from jsonb_array_elements(p -> 'hours') loop
      insert into public.opening_hours (place_id, weekday, opens, closes)
      values (v_id, (v_h ->> 'weekday')::smallint,
              (v_h ->> 'opens')::time,
              case when v_h ->> 'closes' = '24:00' then '00:00'::time else (v_h ->> 'closes')::time end);
    end loop;
  end if;

  if p ? 'amenity_ids' then
    delete from public.place_amenities
     where place_id = v_id
       and amenity_id not in (select value::uuid from jsonb_array_elements_text(p -> 'amenity_ids'));
    insert into public.place_amenities (place_id, amenity_id)
    select v_id, value::uuid from jsonb_array_elements_text(p -> 'amenity_ids')
    on conflict do nothing;
  end if;
end;
$$;
revoke all on function public.business_save_place(jsonb) from public, anon;
grant execute on function public.business_save_place(jsonb) to authenticated;

-- Onay gerektiren alanlar: yalnızca gerçekten değişenler talebe yazılır.
-- Aynı mekanın bekleyen önceki talebi iptal edilir (son talep geçerli).
create or replace function public.business_request_edit(p_place uuid, p_changes jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_place public.places;
  v_out jsonb := '{}'::jsonb;
  v_tr jsonb := '{}'::jsonb;
  v_loc text;
  v_fields jsonb;
  v_cur public.place_translations;
  v_key text;
  v_val text;
  v_lat float8;
  v_lng float8;
  v_id uuid;
begin
  select * into v_place from public.places where id = p_place and deleted_at is null;
  if not found or v_place.business_id is null then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  perform private.require_business(v_place.business_id);
  if p_changes is null or jsonb_typeof(p_changes) <> 'object' then
    raise exception 'ERR_VALIDATION: değişiklik bulunamadı' using errcode = '22023';
  end if;

  if p_changes ? 'address' and btrim(p_changes ->> 'address') is distinct from v_place.address then
    if char_length(btrim(p_changes ->> 'address')) not between 5 and 300 then
      raise exception 'ERR_VALIDATION: adres 5–300 karakter olmalı' using errcode = '22023';
    end if;
    v_out := v_out || jsonb_build_object('address', btrim(p_changes ->> 'address'));
  end if;
  if p_changes ? 'postal_code' and nullif(btrim(p_changes ->> 'postal_code'), '') is distinct from v_place.postal_code then
    if nullif(btrim(p_changes ->> 'postal_code'), '') !~ '^[0-9]{5}$' then
      raise exception 'ERR_VALIDATION: posta kodu 5 haneli olmalı' using errcode = '22023';
    end if;
    v_out := v_out || jsonb_build_object('postal_code', nullif(btrim(p_changes ->> 'postal_code'), ''));
  end if;
  if p_changes ? 'primary_category_id' and (p_changes ->> 'primary_category_id')::uuid is distinct from v_place.primary_category_id then
    if not exists (select 1 from public.categories where id = (p_changes ->> 'primary_category_id')::uuid and virtual_filter is null) then
      raise exception 'ERR_VALIDATION: kategori geçersiz' using errcode = '22023';
    end if;
    v_out := v_out || jsonb_build_object('primary_category_id', p_changes ->> 'primary_category_id');
  end if;
  if p_changes ? 'district_id' and (p_changes ->> 'district_id')::uuid is distinct from v_place.district_id then
    if not exists (select 1 from public.districts where id = (p_changes ->> 'district_id')::uuid) then
      raise exception 'ERR_VALIDATION: ilçe geçersiz' using errcode = '22023';
    end if;
    v_out := v_out || jsonb_build_object('district_id', p_changes ->> 'district_id');
  end if;
  if p_changes ? 'location' then
    v_lat := (p_changes #>> '{location,lat}')::float8;
    v_lng := (p_changes #>> '{location,lng}')::float8;
    if v_lat is null or v_lng is null or v_lat not between 38.6 and 40.8 or v_lng not between 30.8 and 34.0 then
      raise exception 'ERR_VALIDATION: Konum Ankara il sınırları dışında' using errcode = '22023';
    end if;
    -- ~1 m'den küçük farkları değişiklik sayma
    if extensions.st_distance(v_place.location,
         extensions.st_setsrid(extensions.st_makepoint(v_lng, v_lat), 4326)::extensions.geography) > 1 then
      v_out := v_out || jsonb_build_object('location', jsonb_build_object('lat', v_lat, 'lng', v_lng));
    end if;
  end if;

  for v_loc, v_fields in select key, value from jsonb_each(coalesce(p_changes -> 'translations', '{}'::jsonb)) loop
    if v_loc not in ('tr', 'en') then
      continue;
    end if;
    select * into v_cur from public.place_translations where place_id = p_place and locale = v_loc;
    foreach v_key in array array['name', 'short_description', 'description'] loop
      if v_fields ? v_key then
        v_val := nullif(btrim(v_fields ->> v_key), '');
        if v_val is distinct from (case v_key when 'name' then v_cur.name
                                              when 'short_description' then v_cur.short_description
                                              else v_cur.description end) then
          if v_key = 'name' and (v_val is null or char_length(v_val) not between 2 and 120) then
            raise exception 'ERR_VALIDATION: ad 2–120 karakter olmalı' using errcode = '22023';
          end if;
          if v_key = 'short_description' and char_length(v_val) > 200 then
            raise exception 'ERR_VALIDATION: kısa açıklama en fazla 200 karakter' using errcode = '22023';
          end if;
          if v_key = 'description' and char_length(v_val) > 8000 then
            raise exception 'ERR_VALIDATION: açıklama en fazla 8000 karakter' using errcode = '22023';
          end if;
          v_tr := jsonb_set(v_tr, array[v_loc], coalesce(v_tr -> v_loc, '{}'::jsonb) || jsonb_build_object(v_key, v_val));
        end if;
      end if;
    end loop;
  end loop;
  if v_tr <> '{}'::jsonb then
    v_out := v_out || jsonb_build_object('translations', v_tr);
  end if;

  if v_out = '{}'::jsonb then
    raise exception 'ERR_VALIDATION: mevcut bilgilerden farklı bir değişiklik yok' using errcode = '22023';
  end if;

  update public.place_edit_requests set status = 'cancelled'
   where place_id = p_place and status = 'pending';
  insert into public.place_edit_requests (place_id, business_id, requested_by, changes)
  values (p_place, v_place.business_id, auth.uid(), v_out)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.business_request_edit(uuid, jsonb) from public, anon;
grant execute on function public.business_request_edit(uuid, jsonb) to authenticated;

create or replace function public.business_cancel_edit_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
begin
  select business_id into v_business from public.place_edit_requests where id = p_id and status = 'pending';
  perform private.require_business(v_business);
  update public.place_edit_requests set status = 'cancelled' where id = p_id;
end;
$$;
revoke all on function public.business_cancel_edit_request(uuid) from public, anon;
grant execute on function public.business_cancel_edit_request(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Yorumlar ve yanıtlar
-- -----------------------------------------------------------------------------
create or replace function public.business_list_reviews(
  p_business uuid, p_unreplied boolean default false, p_limit int default 20, p_offset int default 0
)
returns table (
  id uuid, place_id uuid, place_name text, rating smallint, body text, locale text, created_at timestamptz,
  author_name text, reply_body text, reply_status public.review_status, reply_updated_at timestamptz, total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business(p_business);
  return query
    select r.id, r.place_id, coalesce(t.name, p.slug), r.rating, r.body, r.locale, r.created_at,
           coalesce(pr.display_name, 'Silinmiş kullanıcı'), rr.body, rr.status, rr.updated_at,
           count(*) over ()
      from public.reviews r
      join public.places p on p.id = r.place_id
      left join public.place_translations t on t.place_id = p.id and t.locale = 'tr'
      left join public.profiles pr on pr.id = r.user_id
      left join public.review_replies rr on rr.review_id = r.id
     where p.business_id = p_business and r.status = 'published'
       and (not p_unreplied or rr.review_id is null)
     order by r.created_at desc
     limit least(greatest(coalesce(p_limit, 20), 1), 100) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;
revoke all on function public.business_list_reviews(uuid, boolean, int, int) from public, anon;
grant execute on function public.business_list_reviews(uuid, boolean, int, int) to authenticated;

create or replace function public.business_reply_review(p_review uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
  v_body text := btrim(coalesce(p_body, ''));
  v_author uuid;
begin
  select p.business_id, r.user_id into v_business, v_author
    from public.reviews r join public.places p on p.id = r.place_id
   where r.id = p_review and r.status = 'published';
  perform private.require_business(v_business);
  if (private.business_features(v_business) ->> 'review_replies')::boolean is not true then
    raise exception 'ERR_PLAN_LIMIT: paketiniz yorum yanıtlamayı kapsamıyor' using errcode = '54000';
  end if;
  if char_length(v_body) not between 2 and 1000 then
    raise exception 'ERR_VALIDATION: yanıt 2–1000 karakter olmalı' using errcode = '22023';
  end if;

  insert into public.review_replies (review_id, business_id, author_id, body)
  values (p_review, v_business, auth.uid(), v_body)
  on conflict (review_id) do update
    set body = excluded.body, author_id = excluded.author_id,
        -- Moderatörün gizlediği yanıt düzenlemeyle yeniden yayına girmez
        status = case when public.review_replies.status in ('hidden', 'removed')
                      then public.review_replies.status else 'published' end;

  if v_author is not null and v_author <> auth.uid() then
    perform private.notify(v_author, 'review.replied', 'Yorumunuza işletme yanıt verdi', left(v_body, 140),
                           jsonb_build_object('review_id', p_review));
  end if;
end;
$$;
revoke all on function public.business_reply_review(uuid, text) from public, anon;
grant execute on function public.business_reply_review(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Kampanyalar (kayıt + çeviriler tek işlemde; durum kuralları guard_campaign'de)
-- -----------------------------------------------------------------------------
create or replace function public.business_save_campaign(p jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_business uuid := (p ->> 'business_id')::uuid;
  v_loc text;
  v_t jsonb;
begin
  perform private.require_business(v_business);
  if char_length(btrim(coalesce(p #>> '{translations,tr,title}', ''))) < 2 then
    raise exception 'ERR_VALIDATION: Türkçe başlık zorunlu' using errcode = '22023';
  end if;
  if (p ->> 'ends_at')::timestamptz <= (p ->> 'starts_at')::timestamptz then
    raise exception 'ERR_VALIDATION: bitiş başlangıçtan sonra olmalı' using errcode = '22023';
  end if;
  if v_id is null and (p ->> 'ends_at')::timestamptz < now() then
    raise exception 'ERR_VALIDATION: bitiş tarihi geçmişte olamaz' using errcode = '22023';
  end if;

  if v_id is null then
    insert into public.campaigns (business_id, place_id, starts_at, ends_at, created_by)
    values (v_business, (p ->> 'place_id')::uuid, (p ->> 'starts_at')::timestamptz, (p ->> 'ends_at')::timestamptz, auth.uid())
    returning id into v_id;
  else
    update public.campaigns set
      place_id = (p ->> 'place_id')::uuid,
      starts_at = (p ->> 'starts_at')::timestamptz,
      ends_at = (p ->> 'ends_at')::timestamptz
    where id = v_id and business_id = v_business and status not in ('ended', 'rejected');
    if not found then
      raise exception 'ERR_VALIDATION: bitmiş veya reddedilmiş kampanya düzenlenemez' using errcode = '22023';
    end if;
  end if;

  for v_loc, v_t in select key, value from jsonb_each(coalesce(p -> 'translations', '{}'::jsonb)) loop
    if v_loc not in ('tr', 'en') then
      continue;
    end if;
    if char_length(btrim(coalesce(v_t ->> 'title', ''))) < 2 then
      delete from public.campaign_translations where campaign_id = v_id and locale = v_loc;
    elsif not exists (select 1 from public.campaign_translations ct where ct.campaign_id = v_id and ct.locale = v_loc
                        and ct.title = btrim(v_t ->> 'title') and ct.body is not distinct from nullif(btrim(v_t ->> 'body'), '')) then
      insert into public.campaign_translations (campaign_id, locale, title, body)
      values (v_id, v_loc, btrim(v_t ->> 'title'), nullif(btrim(v_t ->> 'body'), ''))
      on conflict (campaign_id, locale) do update set title = excluded.title, body = excluded.body;
    end if;
  end loop;
  return v_id;
end;
$$;
revoke all on function public.business_save_campaign(jsonb) from public, anon;
grant execute on function public.business_save_campaign(jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- Ekip
-- -----------------------------------------------------------------------------
create or replace function public.business_list_members(p_business uuid)
returns table (user_id uuid, display_name text, email text, role public.business_member_role, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business(p_business);
  return query
    select m.user_id, coalesce(pr.display_name, 'Kullanıcı'),
           -- E-postayı yalnızca sahip görür
           case when private.is_business_member(p_business, 'owner') or m.user_id = auth.uid()
                then u.email::text end,
           m.role, m.created_at
      from public.business_members m
      left join public.profiles pr on pr.id = m.user_id
      left join auth.users u on u.id = m.user_id
     where m.business_id = p_business
     order by case m.role when 'owner' then 0 when 'manager' then 1 else 2 end, m.created_at;
end;
$$;
revoke all on function public.business_list_members(uuid) from public, anon;
grant execute on function public.business_list_members(uuid) to authenticated;

create or replace function public.business_add_member(p_business uuid, p_email text, p_role public.business_member_role)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_name text;
begin
  perform private.require_business(p_business, 'owner');
  if p_role not in ('manager', 'editor') then
    raise exception 'ERR_VALIDATION: rol yönetici veya editör olmalı' using errcode = '22023';
  end if;
  select id into v_user from auth.users where lower(email) = lower(btrim(p_email)) and deleted_at is null;
  if v_user is null then
    raise exception 'ERR_VALIDATION: bu e-postayla kayıtlı bir kullanıcı yok; önce uygulamaya üye olmalı' using errcode = '22023';
  end if;
  if private.is_banned(v_user) then
    raise exception 'ERR_VALIDATION: bu kullanıcı eklenemez' using errcode = '22023';
  end if;
  if exists (select 1 from public.business_members where business_id = p_business and user_id = v_user) then
    raise exception 'ERR_VALIDATION: kullanıcı zaten ekipte' using errcode = '22023';
  end if;
  insert into public.business_members (business_id, user_id, role) values (p_business, v_user, p_role);
  insert into public.user_roles (user_id, role_key) values (v_user, 'business') on conflict do nothing;
  select display_name into v_name from public.business_accounts where id = p_business;
  perform private.notify(v_user, 'business.member_added', 'İşletme ekibine eklendiniz', v_name,
                         jsonb_build_object('business_id', p_business));
  return v_user;
end;
$$;
revoke all on function public.business_add_member(uuid, text, public.business_member_role) from public, anon;
grant execute on function public.business_add_member(uuid, text, public.business_member_role) to authenticated;

create or replace function public.business_set_member_role(p_business uuid, p_user uuid, p_role public.business_member_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_business(p_business, 'owner');
  update public.business_members set role = p_role where business_id = p_business and user_id = p_user;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.business_set_member_role(uuid, uuid, public.business_member_role) from public, anon;
grant execute on function public.business_set_member_role(uuid, uuid, public.business_member_role) to authenticated;

-- Sahip herkesi çıkarabilir; diğer üyeler yalnızca kendilerini (ekipten ayrılma).
create or replace function public.business_remove_member(p_business uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user <> auth.uid() then
    perform private.require_business(p_business, 'owner');
  end if;
  delete from public.business_members where business_id = p_business and user_id = p_user;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Hiçbir işletmede üyeliği kalmayana business rolü gerekmez
  if not exists (select 1 from public.business_members where user_id = p_user) then
    delete from public.user_roles where user_id = p_user and role_key = 'business';
  end if;
end;
$$;
revoke all on function public.business_remove_member(uuid, uuid) from public, anon;
grant execute on function public.business_remove_member(uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- İstatistikler (paket 'analytics' içeriyorsa). Ham veri place_stats_daily'den.
-- -----------------------------------------------------------------------------
create or replace function public.business_stats(p_business uuid, p_days int default 30)
returns table (day date, views bigint, favorites bigint, direction_clicks bigint, phone_clicks bigint, website_clicks bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business(p_business, 'manager');
  if (private.business_features(p_business) ->> 'analytics')::boolean is not true then
    raise exception 'ERR_PLAN_LIMIT: ayrıntılı istatistikler paketinizde yok' using errcode = '54000';
  end if;
  return query
    select g.d::date,
           coalesce(sum(s.views), 0)::bigint, coalesce(sum(s.favorites), 0)::bigint,
           coalesce(sum(s.direction_clicks), 0)::bigint, coalesce(sum(s.phone_clicks), 0)::bigint,
           coalesce(sum(s.website_clicks), 0)::bigint
      from generate_series((now() at time zone 'Europe/Istanbul')::date - (least(greatest(coalesce(p_days, 30), 1), 365) - 1),
                           (now() at time zone 'Europe/Istanbul')::date, interval '1 day') g(d)
      left join public.place_stats_daily s
        on s.day = g.d::date and s.place_id in (select id from public.places where business_id = p_business)
     group by g.d
     order by g.d;
end;
$$;
revoke all on function public.business_stats(uuid, int) from public, anon;
grant execute on function public.business_stats(uuid, int) to authenticated;

-- -----------------------------------------------------------------------------
-- İşletme fotoğrafı ekleme (dosya önce user-uploads/{uid}/... yoluna yüklenir)
-- -----------------------------------------------------------------------------
create or replace function public.business_add_photo(p_place uuid, p_path text, p_caption text default null)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not private.owns_place(p_place) then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
  if split_part(p_path, '/', 1) <> auth.uid()::text then
    raise exception 'ERR_VALIDATION: dosya yolu geçersiz' using errcode = '22023';
  end if;
  insert into public.place_photos (place_id, uploaded_by, source, storage_bucket, storage_path, caption)
  values (p_place, auth.uid(), 'business', 'user-uploads', p_path, nullif(btrim(p_caption), ''))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.business_add_photo(uuid, text, text) from public, anon;
grant execute on function public.business_add_photo(uuid, text, text) to authenticated;

-- İşletme sahibi kapak fotoğrafını kendi mekanının onaylı fotoğraflarından seçebilir
-- (cover_photo_id serbest alandır; check_cover_photo onaylı ve aynı mekana ait olmasını zorlar).

-- İşletme üyeleri, kendi mekanlarına yüklenmiş (henüz taşınmamış) fotoğrafları görebilir;
-- yükleyen başka bir ekip üyesi olsa bile.
create policy "user-uploads business read" on storage.objects for select to authenticated
  using (
    bucket_id = 'user-uploads'
    and exists (
      select 1 from public.place_photos ph
      where ph.storage_bucket = 'user-uploads' and ph.storage_path = storage.objects.name
        and (select private.owns_place(ph.place_id))
    )
  );
