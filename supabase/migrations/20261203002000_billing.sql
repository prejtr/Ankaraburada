-- =============================================================================
-- Ankara Burada · 0020 · Abonelik ve ödeme yönetimi (Aşama 10)
--
-- ÖDEME NOTU: Gerçek ödeme sağlayıcısı entegre DEĞİL (kullanıcı onayı ve üye
-- işyeri hesabı bekleniyor). Bu aşamada:
--   * Paketler yönetim panelinden tanımlanır (fiyatlar işletme kararıdır).
--   * İşletme paket talebi oluşturur; personel onaylar ve aboneliği elle başlatır.
--   * Ödeme havale/EFT ile panel dışında alınır, personel "ödendi" olarak işaretler
--     (payments.provider = 'manual'). Fatura numarası elle girilir.
-- Sağlayıcı eklendiğinde aynı tablolar kullanılır; bkz. docs/PAYMENTS.md.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Paket talepleri
-- -----------------------------------------------------------------------------
create table public.plan_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_accounts (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id) on delete restrict,
  requested_by uuid references public.profiles (id) on delete set null,
  note text check (char_length(note) <= 500),
  status public.request_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 500),
  subscription_id uuid references public.business_subscriptions (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index plan_requests_one_pending on public.plan_requests (business_id) where status = 'pending';
create index plan_requests_status_idx on public.plan_requests (status, created_at);
alter table public.plan_requests enable row level security;
create policy plan_requests_read on public.plan_requests for select
  using ((select private.is_business_member(business_id, 'owner')) or (select private.has_permission('billing.manage')));
revoke insert, update, delete on public.plan_requests from anon, authenticated;
create trigger plan_requests_audit after insert or update or delete on public.plan_requests
  for each row execute function private.audit_row();

-- Abonelik bildirimleri işletme sahiplerine gider
create or replace function private.notify_business_owners(
  p_business uuid, p_type text, p_title text, p_body text default null, p_data jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m record;
begin
  for m in select user_id from public.business_members where business_id = p_business and role = 'owner' loop
    perform private.notify(m.user_id, p_type, p_title, p_body, p_data || jsonb_build_object('business_id', p_business));
  end loop;
end;
$$;
revoke all on function private.notify_business_owners(uuid, text, text, text, jsonb) from public, anon, authenticated;

create or replace function private.require_billing()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.has_permission('billing.manage') then
    raise exception 'ERR_FORBIDDEN' using errcode = '42501';
  end if;
end;
$$;
revoke all on function private.require_billing() from public;
grant execute on function private.require_billing() to authenticated;

-- Paket adı (TR, yoksa kod)
create or replace function private.plan_name(p_plan uuid, p_locale text default 'tr')
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select name from public.subscription_plan_translations where plan_id = p_plan and locale = p_locale),
    (select name from public.subscription_plan_translations where plan_id = p_plan and locale = 'tr'),
    (select code from public.subscription_plans where id = p_plan));
$$;
revoke all on function private.plan_name(uuid, text) from public;
grant execute on function private.plan_name(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Abonelik yaşam döngüsü
--   active/trialing, dönem sonu geçti:
--     cancel_at_period_end → canceled ; değilse → past_due (3 gün ek süre)
--   past_due, dönem sonundan 3 gün sonra → expired
-- Ek süre boyunca paket özellikleri sürer (havale gecikmelerine tolerans).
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
        and ((bs.status in ('trialing', 'active') and now() < bs.current_period_end)
             or (bs.status = 'past_due' and now() < bs.current_period_end + interval '3 days'))
      order by bs.current_period_end desc limit 1),
    (select features from public.subscription_plans where code = 'free'),
    '{}'::jsonb
  );
$$;

create or replace function private.expire_promotions()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s record;
begin
  update public.advertisements set status = 'ended' where status in ('active', 'paused') and ends_at <= now();
  update public.sponsored_places set status = 'ended' where status in ('active', 'paused') and ends_at <= now();
  update public.campaigns set status = 'ended' where status in ('active', 'paused') and ends_at <= now();

  for s in
    update public.business_subscriptions set status = 'canceled'
     where status in ('active', 'trialing', 'past_due') and cancel_at_period_end and current_period_end <= now()
    returning business_id
  loop
    perform private.notify_business_owners(s.business_id, 'subscription.ended', 'Paketiniz sona erdi',
      'İsteğiniz üzerine paketiniz dönem sonunda kapatıldı; ücretsiz pakete geçildi.');
  end loop;

  for s in
    update public.business_subscriptions set status = 'past_due'
     where status in ('active', 'trialing') and not cancel_at_period_end and current_period_end <= now()
    returning business_id
  loop
    perform private.notify_business_owners(s.business_id, 'subscription.past_due', 'Paket döneminiz doldu',
      'Yenileme ödemesi 3 gün içinde alınmazsa ücretsiz pakete geçilecek.');
  end loop;

  for s in
    update public.business_subscriptions set status = 'expired'
     where status = 'past_due' and current_period_end <= now() - interval '3 days'
    returning business_id
  loop
    perform private.notify_business_owners(s.business_id, 'subscription.expired', 'Paketiniz sona erdi',
      'Yenileme yapılmadığı için ücretsiz pakete geçildi.');
  end loop;
end;
$$;
revoke all on function private.expire_promotions() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Paket özellik doğrulaması (yalnızca bilinen anahtarlar, makul aralıklar)
-- -----------------------------------------------------------------------------
create or replace function private.validate_plan_features(f jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  k text;
begin
  if jsonb_typeof(f) <> 'object' then
    raise exception 'ERR_VALIDATION: özellikler' using errcode = '22023';
  end if;
  for k in select jsonb_object_keys(f) loop
    if k not in ('max_photos', 'campaigns_per_month', 'analytics', 'review_replies', 'priority_listing') then
      raise exception 'ERR_VALIDATION: bilinmeyen özellik %', k using errcode = '22023';
    end if;
  end loop;
  if jsonb_typeof(f -> 'max_photos') <> 'number' or (f ->> 'max_photos')::numeric not between 0 and 200
     or jsonb_typeof(f -> 'campaigns_per_month') <> 'number' or (f ->> 'campaigns_per_month')::numeric not between 0 and 100 then
    raise exception 'ERR_VALIDATION: fotoğraf 0–200, kampanya 0–100 olmalı' using errcode = '22023';
  end if;
  if coalesce(jsonb_typeof(f -> 'analytics'), 'boolean') <> 'boolean'
     or coalesce(jsonb_typeof(f -> 'review_replies'), 'boolean') <> 'boolean'
     or coalesce(jsonb_typeof(f -> 'priority_listing'), 'boolean') <> 'boolean' then
    raise exception 'ERR_VALIDATION: özellik türü' using errcode = '22023';
  end if;
  return jsonb_build_object(
    'max_photos', (f ->> 'max_photos')::int,
    'campaigns_per_month', (f ->> 'campaigns_per_month')::int,
    'analytics', coalesce((f ->> 'analytics')::boolean, false),
    'review_replies', coalesce((f ->> 'review_replies')::boolean, false),
    'priority_listing', coalesce((f ->> 'priority_listing')::boolean, false));
end;
$$;

-- -----------------------------------------------------------------------------
-- Yönetim: paketler
-- -----------------------------------------------------------------------------
create or replace function public.admin_list_plans()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_billing();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'code', p.code, 'price', p.price, 'currency', p.currency, 'billing_interval', p.billing_interval,
      'features', p.features, 'is_active', p.is_active, 'is_public', p.is_public, 'sort_order', p.sort_order,
      'translations', coalesce((select jsonb_object_agg(t.locale, jsonb_build_object('name', t.name, 'description', t.description))
                                from public.subscription_plan_translations t where t.plan_id = p.id), '{}'::jsonb),
      'live_subscriptions', (select count(*) from public.business_subscriptions bs
                             where bs.plan_id = p.id and bs.status in ('trialing', 'active', 'past_due')))
      order by p.sort_order, p.price)
    from public.subscription_plans p), '[]'::jsonb);
end;
$$;

create or replace function public.admin_save_plan(p jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_old record;
  v_code text := lower(trim(p ->> 'code'));
  v_price numeric := (p ->> 'price')::numeric;
  v_features jsonb := private.validate_plan_features(coalesce(p -> 'features', '{}'::jsonb));
  v_tr jsonb := p #> '{translations,tr}';
  v_en jsonb := p #> '{translations,en}';
begin
  perform private.require_billing();
  if v_code is null or v_code !~ '^[a-z0-9_]{2,40}$' then
    raise exception 'ERR_VALIDATION: Kod küçük harf, rakam ve alt çizgi olmalı' using errcode = '22023';
  end if;
  if v_price is null or v_price < 0 or v_price > 1000000 then
    raise exception 'ERR_VALIDATION: Fiyat' using errcode = '22023';
  end if;
  if coalesce(trim(v_tr ->> 'name'), '') = '' then
    raise exception 'ERR_VALIDATION: Türkçe ad zorunlu' using errcode = '22023';
  end if;
  if (p ->> 'billing_interval') not in ('month', 'year') then
    raise exception 'ERR_VALIDATION: Dönem' using errcode = '22023';
  end if;

  if v_id is not null then
    select * into v_old from public.subscription_plans where id = v_id;
    if not found then raise exception 'ERR_NOT_FOUND' using errcode = 'P0002'; end if;
    -- Ücretsiz paket her zaman var olmalı (abonelik yokken geçerli olan paket)
    if v_old.code = 'free' and (v_code <> 'free' or v_price <> 0 or not coalesce((p ->> 'is_active')::boolean, true)) then
      raise exception 'ERR_VALIDATION: Ücretsiz paketin kodu, fiyatı ve etkinliği değiştirilemez' using errcode = '22023';
    end if;
    -- Abonesi olan paketin fiyatı değişebilir (yeni dönemlerde geçerli); kodu değişmez
    if v_old.code <> v_code and exists (select 1 from public.business_subscriptions where plan_id = v_id) then
      raise exception 'ERR_VALIDATION: Kullanılmış paketin kodu değiştirilemez' using errcode = '22023';
    end if;
    update public.subscription_plans set
      code = v_code, price = v_price, billing_interval = p ->> 'billing_interval', features = v_features,
      is_active = coalesce((p ->> 'is_active')::boolean, true), is_public = coalesce((p ->> 'is_public')::boolean, true),
      sort_order = coalesce((p ->> 'sort_order')::smallint, 0)
    where id = v_id;
  else
    if exists (select 1 from public.subscription_plans where code = v_code) then
      raise exception 'ERR_VALIDATION: Bu kod kullanılıyor' using errcode = '22023';
    end if;
    insert into public.subscription_plans (code, price, billing_interval, features, is_active, is_public, sort_order)
    values (v_code, v_price, p ->> 'billing_interval', v_features,
            coalesce((p ->> 'is_active')::boolean, true), coalesce((p ->> 'is_public')::boolean, true),
            coalesce((p ->> 'sort_order')::smallint, 0))
    returning id into v_id;
  end if;

  insert into public.subscription_plan_translations (plan_id, locale, name, description)
  values (v_id, 'tr', trim(v_tr ->> 'name'), nullif(trim(v_tr ->> 'description'), ''))
  on conflict (plan_id, locale) do update set name = excluded.name, description = excluded.description;
  if coalesce(trim(v_en ->> 'name'), '') <> '' then
    insert into public.subscription_plan_translations (plan_id, locale, name, description)
    values (v_id, 'en', trim(v_en ->> 'name'), nullif(trim(v_en ->> 'description'), ''))
    on conflict (plan_id, locale) do update set name = excluded.name, description = excluded.description;
  else
    delete from public.subscription_plan_translations where plan_id = v_id and locale = 'en';
  end if;
  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Yönetim: abonelikler
-- -----------------------------------------------------------------------------
-- Aboneliği elle başlatır. İşletmenin canlı aboneliği varsa kapatılır (paket değişikliği).
-- p_amount > 0 ise bekleyen (manual) ödeme kaydı açılır.
create or replace function public.admin_assign_subscription(
  p_business uuid, p_plan uuid, p_months integer, p_amount numeric default null, p_note text default null,
  p_status public.subscription_status default 'active'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan record;
  v_sub uuid;
  v_start timestamptz := now();
begin
  perform private.require_billing();
  if p_months is null or p_months not between 1 and 36 then
    raise exception 'ERR_VALIDATION: Süre 1–36 ay olmalı' using errcode = '22023';
  end if;
  if p_status not in ('active', 'trialing') then
    raise exception 'ERR_VALIDATION: durum' using errcode = '22023';
  end if;
  select * into v_plan from public.subscription_plans where id = p_plan and is_active;
  if not found or v_plan.code = 'free' then
    raise exception 'ERR_VALIDATION: Etkin, ücretli bir paket seçin' using errcode = '22023';
  end if;
  perform 1 from public.business_accounts where id = p_business and status <> 'suspended';
  if not found then raise exception 'ERR_VALIDATION: İşletme bulunamadı veya askıda' using errcode = '22023'; end if;
  if p_amount is not null and (p_amount < 0 or p_amount > 10000000) then
    raise exception 'ERR_VALIDATION: Tutar' using errcode = '22023';
  end if;

  update public.business_subscriptions set status = 'canceled',
         current_period_end = greatest(v_start, current_period_start + interval '1 second')
   where business_id = p_business and status in ('trialing', 'active', 'past_due');

  insert into public.business_subscriptions (business_id, plan_id, status, current_period_start, current_period_end, provider)
  values (p_business, p_plan, p_status, v_start, v_start + make_interval(months => p_months), 'manual')
  returning id into v_sub;

  if coalesce(p_amount, 0) > 0 then
    insert into public.payments (business_id, purpose, reference_id, amount, currency, status, provider, recorded_by, notes)
    values (p_business, 'subscription', v_sub, p_amount, v_plan.currency, 'pending', 'manual', auth.uid(), left(p_note, 500));
  end if;

  perform private.log_moderation('subscription.assign', 'business', p_business::text, p_note,
    jsonb_build_object('plan', v_plan.code, 'months', p_months, 'amount', p_amount));
  perform private.notify_business_owners(p_business, 'subscription.activated', 'Paketiniz etkinleştirildi',
    private.plan_name(p_plan) || ' paketi ' || to_char((v_start + make_interval(months => p_months)) at time zone 'Europe/Istanbul', 'DD.MM.YYYY') || ' tarihine kadar geçerli.',
    jsonb_build_object('subscription_id', v_sub));
  return v_sub;
end;
$$;

-- Dönemi uzatır (yenileme). Ek süre içindeki (past_due) abonelik yeniden etkinleşir.
create or replace function public.admin_extend_subscription(
  p_subscription uuid, p_months integer, p_amount numeric default null, p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub record;
begin
  perform private.require_billing();
  if p_months is null or p_months not between 1 and 36 then
    raise exception 'ERR_VALIDATION: Süre 1–36 ay olmalı' using errcode = '22023';
  end if;
  select * into v_sub from public.business_subscriptions
   where id = p_subscription and status in ('trialing', 'active', 'past_due') for update;
  if not found then raise exception 'ERR_VALIDATION: Canlı abonelik bulunamadı' using errcode = '22023'; end if;

  update public.business_subscriptions
     set current_period_end = current_period_end + make_interval(months => p_months),
         status = 'active', cancel_at_period_end = false
   where id = p_subscription;

  if coalesce(p_amount, 0) > 0 then
    insert into public.payments (business_id, purpose, reference_id, amount, currency, status, provider, recorded_by, notes)
    select v_sub.business_id, 'subscription', p_subscription, p_amount, sp.currency, 'pending', 'manual', auth.uid(), left(p_note, 500)
    from public.subscription_plans sp where sp.id = v_sub.plan_id;
  end if;
  perform private.log_moderation('subscription.extend', 'business', v_sub.business_id::text, p_note,
    jsonb_build_object('months', p_months, 'amount', p_amount));
  perform private.notify_business_owners(v_sub.business_id, 'subscription.extended', 'Paketiniz uzatıldı',
    'Yeni bitiş: ' || to_char((v_sub.current_period_end + make_interval(months => p_months)) at time zone 'Europe/Istanbul', 'DD.MM.YYYY'),
    jsonb_build_object('subscription_id', p_subscription));
end;
$$;

-- Hemen kapatır ya da dönem sonunda kapanacak şekilde işaretler
create or replace function public.admin_cancel_subscription(p_subscription uuid, p_immediate boolean default false, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub record;
begin
  perform private.require_billing();
  select * into v_sub from public.business_subscriptions
   where id = p_subscription and status in ('trialing', 'active', 'past_due') for update;
  if not found then raise exception 'ERR_VALIDATION: Canlı abonelik bulunamadı' using errcode = '22023'; end if;
  if p_immediate then
    update public.business_subscriptions
       set status = 'canceled', current_period_end = greatest(now(), current_period_start + interval '1 second')
     where id = p_subscription;
    perform private.notify_business_owners(v_sub.business_id, 'subscription.ended', 'Paketiniz kapatıldı',
      coalesce(p_note, 'Ücretsiz pakete geçildi.'));
  else
    update public.business_subscriptions set cancel_at_period_end = true where id = p_subscription;
  end if;
  perform private.log_moderation(case when p_immediate then 'subscription.cancel' else 'subscription.cancel_at_end' end,
    'business', v_sub.business_id::text, p_note, '{}'::jsonb);
end;
$$;

create or replace function public.admin_list_subscriptions(p_status text default 'live')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_billing();
  return coalesce((
    select jsonb_agg(x order by x.current_period_end) from (
      select bs.id, bs.business_id, b.display_name as business_name, bs.plan_id, sp.code as plan_code,
             private.plan_name(sp.id) as plan_name, bs.status, bs.current_period_start, bs.current_period_end,
             bs.cancel_at_period_end, bs.provider,
             (select coalesce(sum(amount), 0) from public.payments py
               where py.reference_id = bs.id and py.purpose = 'subscription' and py.status = 'pending') as pending_amount
      from public.business_subscriptions bs
      join public.business_accounts b on b.id = bs.business_id
      join public.subscription_plans sp on sp.id = bs.plan_id
      where case p_status when 'live' then bs.status in ('trialing', 'active', 'past_due')
                          when 'ended' then bs.status in ('canceled', 'expired')
                          else true end
      limit 500) x), '[]'::jsonb);
end;
$$;

-- -----------------------------------------------------------------------------
-- Paket talepleri
-- -----------------------------------------------------------------------------
create or replace function public.business_request_plan(p_business uuid, p_plan uuid, p_note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform private.require_business(p_business, 'owner');
  perform 1 from public.subscription_plans where id = p_plan and is_active and is_public and code <> 'free';
  if not found then raise exception 'ERR_VALIDATION: Paket bulunamadı' using errcode = '22023'; end if;
  if char_length(coalesce(p_note, '')) > 500 then
    raise exception 'ERR_VALIDATION: Not en fazla 500 karakter' using errcode = '22023';
  end if;
  update public.plan_requests set status = 'cancelled' where business_id = p_business and status = 'pending';
  insert into public.plan_requests (business_id, plan_id, requested_by, note)
  values (p_business, p_plan, auth.uid(), nullif(trim(p_note), ''))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.business_cancel_plan_request(p_request uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
begin
  select business_id into v_business from public.plan_requests where id = p_request and status = 'pending';
  if v_business is null then raise exception 'ERR_NOT_FOUND' using errcode = 'P0002'; end if;
  perform private.require_business(v_business, 'owner');
  update public.plan_requests set status = 'cancelled' where id = p_request;
end;
$$;

-- Sahip, paketin dönem sonunda kapanmasını isteyebilir (ya da bundan vazgeçebilir)
create or replace function public.business_set_cancel_at_period_end(p_business uuid, p_cancel boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_business(p_business, 'owner');
  update public.business_subscriptions set cancel_at_period_end = coalesce(p_cancel, false)
   where business_id = p_business and status in ('trialing', 'active', 'past_due');
  if not found then raise exception 'ERR_VALIDATION: Canlı abonelik yok' using errcode = '22023'; end if;
end;
$$;

create or replace function public.admin_list_plan_requests(p_status text default 'pending')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_billing();
  return coalesce((
    select jsonb_agg(x order by x.created_at) from (
      select r.id, r.business_id, b.display_name as business_name, b.email as business_email, b.phone as business_phone,
             r.plan_id, sp.code as plan_code, private.plan_name(sp.id) as plan_name, sp.price, sp.currency,
             sp.billing_interval, r.note, r.status, r.review_note, r.created_at,
             (select pr.email from auth.users pr where pr.id = r.requested_by) as requested_by_email,
             (select private.plan_name(bs.plan_id) from public.business_subscriptions bs
               where bs.business_id = r.business_id and bs.status in ('trialing', 'active', 'past_due') limit 1) as current_plan
      from public.plan_requests r
      join public.business_accounts b on b.id = r.business_id
      join public.subscription_plans sp on sp.id = r.plan_id
      where p_status is null or r.status::text = p_status
      limit 200) x), '[]'::jsonb);
end;
$$;

-- Onay: aboneliği başlatır (tutar = paket fiyatı × dönem) ve bekleyen ödeme açar
create or replace function public.admin_review_plan_request(
  p_request uuid, p_decision text, p_months integer default null, p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req record;
  v_plan record;
  v_months int;
  v_sub uuid;
begin
  perform private.require_billing();
  select * into v_req from public.plan_requests where id = p_request and status = 'pending' for update;
  if not found then raise exception 'ERR_NOT_FOUND' using errcode = 'P0002'; end if;
  select * into v_plan from public.subscription_plans where id = v_req.plan_id;

  if p_decision = 'reject' then
    update public.plan_requests set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(),
           review_note = left(p_note, 500) where id = p_request;
    perform private.log_moderation('plan_request.reject', 'business', v_req.business_id::text, p_note, '{}'::jsonb);
    perform private.notify_business_owners(v_req.business_id, 'plan_request.rejected', 'Paket talebiniz sonuçlandı',
      coalesce(p_note, 'Talebiniz şu an karşılanamadı.'), jsonb_build_object('request_id', p_request));
    return null;
  elsif p_decision <> 'approve' then
    raise exception 'ERR_VALIDATION: karar' using errcode = '22023';
  end if;

  v_months := coalesce(p_months, case when v_plan.billing_interval = 'year' then 12 else 1 end);
  v_sub := public.admin_assign_subscription(
    v_req.business_id, v_req.plan_id, v_months,
    case when v_plan.billing_interval = 'year' then v_plan.price * ceil(v_months / 12.0)
         else v_plan.price * v_months end,
    p_note);
  update public.plan_requests set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(),
         review_note = left(p_note, 500), subscription_id = v_sub where id = p_request;
  perform private.log_moderation('plan_request.approve', 'business', v_req.business_id::text, p_note, '{}'::jsonb);
  return v_sub;
end;
$$;

-- -----------------------------------------------------------------------------
-- Ödemeler ve faturalar (elle)
-- -----------------------------------------------------------------------------
create or replace function public.admin_list_payments(p_status text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_billing();
  return coalesce((
    select jsonb_agg(x order by x.created_at desc) from (
      select py.id, py.business_id, coalesce(b.display_name, py.payer_name) as payer, py.purpose, py.reference_id,
             py.amount, py.currency, py.status, py.provider, py.provider_payment_id, py.paid_at, py.notes, py.created_at,
             (select jsonb_build_object('id', i.id, 'invoice_number', i.invoice_number, 'issued_at', i.issued_at, 'status', i.status)
                from public.invoices i where i.payment_id = py.id and i.status <> 'cancelled'
               order by i.created_at desc limit 1) as invoice
      from public.payments py
      left join public.business_accounts b on b.id = py.business_id
      where p_status is null or py.status::text = p_status
      limit 500) x), '[]'::jsonb);
end;
$$;

create or replace function public.admin_mark_payment(
  p_payment uuid, p_status public.payment_status, p_reference text default null, p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pay record;
begin
  perform private.require_billing();
  select * into v_pay from public.payments where id = p_payment for update;
  if not found then raise exception 'ERR_NOT_FOUND' using errcode = 'P0002'; end if;
  -- İzin verilen geçişler: pending → succeeded/failed, succeeded → refunded
  if not ((v_pay.status = 'pending' and p_status in ('succeeded', 'failed'))
          or (v_pay.status = 'succeeded' and p_status = 'refunded')) then
    raise exception 'ERR_VALIDATION: Bu durum değişikliği yapılamaz' using errcode = '22023';
  end if;
  if char_length(coalesce(p_reference, '')) > 120 then
    raise exception 'ERR_VALIDATION: Referans en fazla 120 karakter' using errcode = '22023';
  end if;
  update public.payments set
    status = p_status,
    paid_at = case when p_status = 'succeeded' then now() else paid_at end,
    provider_payment_id = coalesce(nullif(trim(p_reference), ''), provider_payment_id),
    notes = concat_ws(E'\n', notes, nullif(trim(p_note), ''))
  where id = p_payment;
  perform private.log_moderation('payment.' || p_status::text, 'payment', p_payment::text, p_note,
    jsonb_build_object('amount', v_pay.amount, 'reference', p_reference));
  if p_status = 'succeeded' and v_pay.business_id is not null then
    perform private.notify_business_owners(v_pay.business_id, 'payment.received', 'Ödemeniz alındı',
      to_char(v_pay.amount, 'FM999G999G990D00') || ' ' || v_pay.currency, jsonb_build_object('payment_id', p_payment));
  end if;
end;
$$;

-- Fatura kaydı (e-Arşiv/e-Fatura panel dışında kesilir; numarası buraya girilir)
create or replace function public.admin_record_invoice(p_payment uuid, p_invoice_number text, p_issued_at timestamptz default now())
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform private.require_billing();
  perform 1 from public.payments where id = p_payment and status = 'succeeded';
  if not found then raise exception 'ERR_VALIDATION: Yalnızca ödenmiş kayda fatura eklenir' using errcode = '22023'; end if;
  if coalesce(trim(p_invoice_number), '') !~ '^[A-Za-z0-9/_-]{3,40}$' then
    raise exception 'ERR_VALIDATION: Fatura numarası' using errcode = '22023';
  end if;
  update public.invoices set status = 'cancelled' where payment_id = p_payment and status <> 'cancelled';
  insert into public.invoices (payment_id, invoice_number, issued_at, status)
  values (p_payment, trim(p_invoice_number), coalesce(p_issued_at, now()), 'issued')
  returning id into v_id;
  perform private.log_moderation('invoice.issued', 'payment', p_payment::text, null,
    jsonb_build_object('invoice_number', trim(p_invoice_number)));
  return v_id;
exception when unique_violation then
  raise exception 'ERR_VALIDATION: Bu fatura numarası kayıtlı' using errcode = '22023';
end;
$$;

-- -----------------------------------------------------------------------------
-- İşletme: paketler ve faturalama özeti
-- -----------------------------------------------------------------------------
create or replace function public.business_billing(p_business uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business(p_business, 'manager');
  return jsonb_build_object(
    'is_owner', private.is_business_member(p_business, 'owner'),
    'plans', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'code', p.code, 'name', private.plan_name(p.id),
        'description', (select description from public.subscription_plan_translations where plan_id = p.id and locale = 'tr'),
        'price', p.price, 'currency', p.currency, 'billing_interval', p.billing_interval, 'features', p.features)
        order by p.sort_order, p.price)
      from public.subscription_plans p where p.is_active and p.is_public), '[]'::jsonb),
    'subscription', (
      select jsonb_build_object('id', bs.id, 'plan_id', bs.plan_id, 'plan_code', sp.code, 'plan_name', private.plan_name(sp.id),
        'status', bs.status, 'current_period_start', bs.current_period_start, 'current_period_end', bs.current_period_end,
        'cancel_at_period_end', bs.cancel_at_period_end)
      from public.business_subscriptions bs join public.subscription_plans sp on sp.id = bs.plan_id
      where bs.business_id = p_business and bs.status in ('trialing', 'active', 'past_due')
      order by bs.current_period_end desc limit 1),
    'pending_request', (
      select jsonb_build_object('id', r.id, 'plan_id', r.plan_id, 'plan_name', private.plan_name(r.plan_id), 'created_at', r.created_at)
      from public.plan_requests r where r.business_id = p_business and r.status = 'pending'),
    'last_request', (
      select jsonb_build_object('status', r.status, 'plan_name', private.plan_name(r.plan_id),
                                'review_note', r.review_note, 'reviewed_at', r.reviewed_at)
      from public.plan_requests r where r.business_id = p_business and r.status in ('approved', 'rejected')
      order by r.reviewed_at desc limit 1),
    -- Ödeme geçmişi yalnızca sahibe (payments RLS ile aynı kural)
    'payments', case when private.is_business_member(p_business, 'owner') then coalesce((
      select jsonb_agg(jsonb_build_object('id', py.id, 'purpose', py.purpose, 'amount', py.amount, 'currency', py.currency,
        'status', py.status, 'paid_at', py.paid_at, 'created_at', py.created_at,
        'invoice_number', (select i.invoice_number from public.invoices i where i.payment_id = py.id and i.status = 'issued'
                           order by i.created_at desc limit 1))
        order by py.created_at desc)
      from public.payments py where py.business_id = p_business), '[]'::jsonb) else '[]'::jsonb end);
end;
$$;

-- -----------------------------------------------------------------------------
-- Yönetim özeti: bekleyen paket talepleri ve ödemeler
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
    'pending_plan_requests', (select count(*) from public.plan_requests where status = 'pending'),
    'pending_payments', (select count(*) from public.payments where status = 'pending'),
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

revoke all on function public.admin_list_plans() from public, anon;
revoke all on function public.admin_save_plan(jsonb) from public, anon;
revoke all on function public.admin_assign_subscription(uuid, uuid, integer, numeric, text, public.subscription_status) from public, anon;
revoke all on function public.admin_extend_subscription(uuid, integer, numeric, text) from public, anon;
revoke all on function public.admin_cancel_subscription(uuid, boolean, text) from public, anon;
revoke all on function public.admin_list_subscriptions(text) from public, anon;
revoke all on function public.business_request_plan(uuid, uuid, text) from public, anon;
revoke all on function public.business_cancel_plan_request(uuid) from public, anon;
revoke all on function public.business_set_cancel_at_period_end(uuid, boolean) from public, anon;
revoke all on function public.admin_list_plan_requests(text) from public, anon;
revoke all on function public.admin_review_plan_request(uuid, text, integer, text) from public, anon;
revoke all on function public.admin_list_payments(text) from public, anon;
revoke all on function public.admin_mark_payment(uuid, public.payment_status, text, text) from public, anon;
revoke all on function public.admin_record_invoice(uuid, text, timestamptz) from public, anon;
revoke all on function public.business_billing(uuid) from public, anon;

grant execute on function public.admin_list_plans() to authenticated;
grant execute on function public.admin_save_plan(jsonb) to authenticated;
grant execute on function public.admin_assign_subscription(uuid, uuid, integer, numeric, text, public.subscription_status) to authenticated;
grant execute on function public.admin_extend_subscription(uuid, integer, numeric, text) to authenticated;
grant execute on function public.admin_cancel_subscription(uuid, boolean, text) to authenticated;
grant execute on function public.admin_list_subscriptions(text) to authenticated;
grant execute on function public.business_request_plan(uuid, uuid, text) to authenticated;
grant execute on function public.business_cancel_plan_request(uuid) to authenticated;
grant execute on function public.business_set_cancel_at_period_end(uuid, boolean) to authenticated;
grant execute on function public.admin_list_plan_requests(text) to authenticated;
grant execute on function public.admin_review_plan_request(uuid, text, integer, text) to authenticated;
grant execute on function public.admin_list_payments(text) to authenticated;
grant execute on function public.admin_mark_payment(uuid, public.payment_status, text, text) to authenticated;
grant execute on function public.admin_record_invoice(uuid, text, timestamptz) to authenticated;
grant execute on function public.business_billing(uuid) to authenticated;
