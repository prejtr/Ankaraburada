-- =============================================================================
-- Ankara Burada · 0010 · İş akışı RPC'leri (moderasyon, sahiplik, düzenleme talepleri)
-- Tüm durum değişiklikleri bu fonksiyonlardan geçer ve moderation_logs'a yazılır.
-- =============================================================================

-- Yayına alınan mekana yayın tarihi ata
create or replace function private.set_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
create trigger places_published_at before insert or update of status on public.places
  for each row execute function private.set_published_at();

-- Uygulama içi bildirim oluşturur (push gönderimi Edge Function ile yapılır)
create or replace function private.notify(
  p_user uuid, p_type text, p_title text, p_body text default null, p_data jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, title, body, data)
  values (p_user, p_type, p_title, p_body, coalesce(p_data, '{}'::jsonb));
$$;
revoke all on function private.notify(uuid, text, text, text, jsonb) from public, anon, authenticated;

create or replace function private.require_permission(p_permission text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.has_permission(p_permission) then
    raise exception 'ERR_NOT_AUTHORIZED: % izni gerekli', p_permission using errcode = '42501';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Yorum moderasyonu
-- -----------------------------------------------------------------------------
create or replace function public.moderate_review(p_review uuid, p_status public.review_status, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_permission('reviews.moderate');
  update public.reviews set status = p_status, moderation_reason = p_reason where id = p_review;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;
  perform private.log_moderation('review.' || p_status::text, 'review', p_review::text, p_reason);
end;
$$;

-- -----------------------------------------------------------------------------
-- Fotoğraf moderasyonu
-- -----------------------------------------------------------------------------
create or replace function public.moderate_photo(p_photo uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uploader uuid;
begin
  perform private.require_permission('photos.moderate');
  update public.place_photos
     set status = case when p_approve then 'approved' else 'rejected' end::public.moderation_status
   where id = p_photo
  returning uploaded_by into v_uploader;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Reddedilen fotoğraf kapaksa kapaktan kaldır
  if not p_approve then
    update public.places set cover_photo_id = null where cover_photo_id = p_photo;
  end if;
  perform private.log_moderation(case when p_approve then 'photo.approve' else 'photo.reject' end,
    'photo', p_photo::text, p_reason);
  if v_uploader is not null then
    perform private.notify(v_uploader,
      case when p_approve then 'photo.approved' else 'photo.rejected' end,
      case when p_approve then 'Fotoğrafınız yayında' else 'Fotoğrafınız yayınlanmadı' end,
      p_reason, jsonb_build_object('photo_id', p_photo));
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Şikayet işleme
-- -----------------------------------------------------------------------------
create or replace function public.handle_report(p_report uuid, p_status public.report_status, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_permission('reports.handle');
  update public.reports
     set status = p_status, handled_by = auth.uid(), handled_at = now(), resolution_note = p_note
   where id = p_report;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;
  perform private.log_moderation('report.' || p_status::text, 'report', p_report::text, p_note);
end;
$$;

-- -----------------------------------------------------------------------------
-- Sahiplik başvurusu değerlendirme
-- -----------------------------------------------------------------------------
create or replace function public.review_claim(
  p_claim uuid, p_approve boolean, p_method text default null, p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.business_claims;
  v_current_owner uuid;
begin
  perform private.require_permission('claims.review');

  select * into c from public.business_claims where id = p_claim for update;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;
  if c.status <> 'pending' then
    raise exception 'ERR_INVALID_STATE: başvuru zaten sonuçlanmış' using errcode = '55000';
  end if;

  if p_approve then
    if p_method is null then
      raise exception 'ERR_METHOD_REQUIRED: doğrulama yöntemi belirtilmeli' using errcode = '22023';
    end if;
    select business_id into v_current_owner from public.places where id = c.place_id for update;
    if v_current_owner is not null and v_current_owner <> c.business_id and not private.is_admin() then
      raise exception 'ERR_ALREADY_CLAIMED: mekan başka bir işletmeye ait; yalnızca admin devredebilir'
        using errcode = '55000';
    end if;

    update public.places set business_id = c.business_id where id = c.place_id;
    update public.business_accounts set verified_at = coalesce(verified_at, now()) where id = c.business_id;
    update public.business_claims
       set status = 'approved', verification_method = p_method,
           reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note
     where id = p_claim;
    -- Aynı mekan için bekleyen diğer başvuruları reddet
    update public.business_claims
       set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(),
           review_note = 'Mekan başka bir başvuru ile sahiplendirildi.'
     where place_id = c.place_id and status = 'pending' and id <> p_claim;
  else
    update public.business_claims
       set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note
     where id = p_claim;
  end if;

  perform private.log_moderation(case when p_approve then 'claim.approve' else 'claim.reject' end,
    'business_claim', p_claim::text, p_note,
    jsonb_build_object('place_id', c.place_id, 'business_id', c.business_id, 'method', p_method));
  perform private.notify(c.submitted_by,
    case when p_approve then 'claim.approved' else 'claim.rejected' end,
    case when p_approve then 'Sahiplik başvurunuz onaylandı' else 'Sahiplik başvurunuz reddedildi' end,
    p_note, jsonb_build_object('claim_id', p_claim, 'place_id', c.place_id));
end;
$$;

-- -----------------------------------------------------------------------------
-- İşletme düzenleme talebini değerlendir (onaylanırsa değişiklikleri uygular)
-- -----------------------------------------------------------------------------
create or replace function public.review_edit_request(p_request uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.place_edit_requests;
  ch jsonb;
  v_locale text;
  v_tr jsonb;
begin
  perform private.require_permission('edit_requests.review');

  select * into r from public.place_edit_requests where id = p_request for update;
  if not found then
    raise exception 'ERR_NOT_FOUND' using errcode = 'P0002';
  end if;
  if r.status <> 'pending' then
    raise exception 'ERR_INVALID_STATE: talep zaten sonuçlanmış' using errcode = '55000';
  end if;

  if p_approve then
    ch := r.changes;
    update public.places p set
      address = coalesce(ch ->> 'address', p.address),
      postal_code = case when ch ? 'postal_code' then ch ->> 'postal_code' else p.postal_code end,
      primary_category_id = coalesce((ch ->> 'primary_category_id')::uuid, p.primary_category_id),
      district_id = coalesce((ch ->> 'district_id')::uuid, p.district_id),
      location = case
        when ch ? 'location' then extensions.st_setsrid(extensions.st_makepoint(
          (ch #>> '{location,lng}')::float8, (ch #>> '{location,lat}')::float8), 4326)::extensions.geography
        else p.location end
    where p.id = r.place_id;

    for v_locale, v_tr in select key, value from jsonb_each(coalesce(ch -> 'translations', '{}'::jsonb)) loop
      insert into public.place_translations (place_id, locale, name, short_description, description, translation_status)
      values (
        r.place_id, v_locale,
        coalesce(v_tr ->> 'name', (select name from public.place_translations where place_id = r.place_id and locale = v_locale),
                 (select name from public.place_translations where place_id = r.place_id and locale = 'tr')),
        v_tr ->> 'short_description', v_tr ->> 'description', 'reviewed'
      )
      on conflict (place_id, locale) do update set
        name = coalesce(v_tr ->> 'name', public.place_translations.name),
        short_description = case when v_tr ? 'short_description' then v_tr ->> 'short_description'
                                 else public.place_translations.short_description end,
        description = case when v_tr ? 'description' then v_tr ->> 'description'
                           else public.place_translations.description end,
        translation_status = 'reviewed';
    end loop;
  end if;

  update public.place_edit_requests
     set status = case when p_approve then 'approved' else 'rejected' end::public.request_status,
         reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note
   where id = p_request;

  perform private.log_moderation(case when p_approve then 'edit_request.approve' else 'edit_request.reject' end,
    'place_edit_request', p_request::text, p_note, jsonb_build_object('place_id', r.place_id));
  perform private.notify(r.requested_by,
    case when p_approve then 'edit_request.approved' else 'edit_request.rejected' end,
    case when p_approve then 'Düzenleme talebiniz onaylandı' else 'Düzenleme talebiniz reddedildi' end,
    p_note, jsonb_build_object('request_id', p_request, 'place_id', r.place_id));
end;
$$;

-- -----------------------------------------------------------------------------
-- Mekan önerisi değerlendirme
-- -----------------------------------------------------------------------------
create or replace function public.review_suggestion(
  p_suggestion uuid, p_status public.request_status, p_note text default null, p_created_place uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  perform private.require_permission('suggestions.review');
  if p_status not in ('approved', 'rejected') then
    raise exception 'ERR_INVALID_STATUS' using errcode = '22023';
  end if;
  update public.place_suggestions
     set status = p_status, review_note = p_note, created_place_id = p_created_place,
         reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_suggestion and status = 'pending'
  returning submitted_by into v_user;
  if not found then
    raise exception 'ERR_NOT_FOUND_OR_DONE' using errcode = 'P0002';
  end if;
  perform private.log_moderation('suggestion.' || p_status::text, 'place_suggestion', p_suggestion::text, p_note);
  perform private.notify(v_user, 'suggestion.' || p_status::text,
    case when p_status = 'approved' then 'Önerdiğiniz mekan eklendi' else 'Öneriniz değerlendirildi' end,
    p_note, jsonb_build_object('suggestion_id', p_suggestion, 'place_id', p_created_place));
end;
$$;

-- -----------------------------------------------------------------------------
-- Kampanya moderasyonu
-- -----------------------------------------------------------------------------
create or replace function public.moderate_campaign(p_campaign uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_permission('campaigns.moderate');
  update public.campaigns
     set status = case when p_approve then 'active' else 'rejected' end::public.promo_status
   where id = p_campaign and status = 'pending';
  if not found then
    raise exception 'ERR_NOT_FOUND_OR_DONE' using errcode = 'P0002';
  end if;
  perform private.log_moderation(case when p_approve then 'campaign.approve' else 'campaign.reject' end,
    'campaign', p_campaign::text, p_note);
end;
$$;

-- -----------------------------------------------------------------------------
-- Yetkiler: RPC'ler yalnızca oturum açmış kullanıcılara açık (içeride izin kontrolü var)
-- -----------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'moderate_review(uuid, public.review_status, text)',
    'moderate_photo(uuid, boolean, text)',
    'handle_report(uuid, public.report_status, text)',
    'review_claim(uuid, boolean, text, text)',
    'review_edit_request(uuid, boolean, text)',
    'review_suggestion(uuid, public.request_status, text, uuid)',
    'moderate_campaign(uuid, boolean, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
revoke all on function private.require_permission(text) from public, anon, authenticated;
