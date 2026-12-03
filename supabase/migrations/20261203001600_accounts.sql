-- =============================================================================
-- Ankara Burada · 0016 · Hesaplar ve favoriler (Aşama 6)
--
--  handle_new_user     → kayıt formundaki koşul/KVKK onayını sunucu zamanıyla kaydeder
--  get_my_favorites    → kullanıcının favorileri (kart verisi, en yeni önce)
--  delete_my_account   → uygulama içinden hesap silme (App Store / Google Play zorunluluğu)
-- =============================================================================

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := left(coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Kullanıcı'
  ), 60);

  insert into public.profiles (id, display_name) values (new.id, v_name);
  -- Koşul/KVKK onayı kayıt formunda verilir; zaman damgası sunucuda atılır.
  insert into public.user_settings (user_id, locale, terms_accepted_at, kvkk_notice_accepted_at)
    values (
      new.id,
      case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'tr' end,
      case when (new.raw_user_meta_data ->> 'terms_accepted') = 'true' then now() end,
      case when (new.raw_user_meta_data ->> 'kvkk_notice_accepted') = 'true' then now() end
    );
  insert into public.user_roles (user_id, role_key) values (new.id, 'user');
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Favoriler (RLS: yalnızca kendi favorileri). Yayımdan kalkan mekanlar listelenmez.
-- -----------------------------------------------------------------------------
create or replace function public.get_my_favorites(p_locale text default 'tr')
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
  is_demo boolean,
  favorited_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  select c.*, f.created_at
  from public.place_cards(
    array(select f2.place_id from public.favorites f2
          where f2.user_id = (select auth.uid())
          order by f2.created_at desc limit 100),
    p_locale) c
  join public.favorites f on f.place_id = c.id and f.user_id = (select auth.uid())
  order by f.created_at desc;
$$;
revoke execute on function public.get_my_favorites(text) from public, anon;
grant execute on function public.get_my_favorites(text) to authenticated;

-- -----------------------------------------------------------------------------
-- Hesap silme. auth.users satırı silinir; profil, ayarlar, roller, favoriler,
-- yorumlar ve bildirimler ON DELETE CASCADE ile gider. Puan ortalamaları trigger
-- ile yeniden hesaplanır. Bir işletmenin sahibi olan kullanıcı önce sahipliği
-- devretmeli veya destekle iletişime geçmelidir (işletme sahipsiz kalmasın).
-- Storage'daki avatar/yükleme dosyaları zamanlanmış temizlik işiyle silinir.
-- -----------------------------------------------------------------------------
create or replace function public.delete_my_account(p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'ERR_NOT_AUTHENTICATED' using errcode = '42501';
  end if;
  if exists (select 1 from public.business_members m where m.user_id = v_uid and m.role = 'owner') then
    raise exception 'ERR_BUSINESS_OWNER: işletme sahipliği devredilmeden hesap silinemez' using errcode = 'P0001';
  end if;

  -- Kişisel veri içermeyen iz: yalnızca ne zaman ve (verildiyse) neden silindiği; kullanıcıyla bağ kurulmaz
  insert into public.moderation_logs (actor_id, action, target_type, target_id, reason)
  values (null, 'account.deleted', 'account', gen_random_uuid()::text, left(p_reason, 500));

  delete from auth.users where id = v_uid;
end;
$$;
revoke execute on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

-- -----------------------------------------------------------------------------
-- Denetim kaydı: işlemi yapan kullanıcı o sırada siliniyorsa (hesap silme
-- zincirleme silmeleri) actor_id boş bırakılır; aksi halde yabancı anahtar hatası olur.
-- -----------------------------------------------------------------------------
create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_id text := coalesce(v_new ->> 'id', v_old ->> 'id',
                        v_new ->> 'user_id', v_old ->> 'user_id');
  v_actor uuid := auth.uid();
begin
  if tg_op = 'UPDATE' and v_old = v_new then
    return null;
  end if;
  if v_actor is not null and not exists (select 1 from public.profiles p where p.id = v_actor) then
    v_actor := null;
  end if;
  insert into public.audit_logs (actor_id, table_name, record_id, action, old_data, new_data)
  values (v_actor, tg_table_name, v_id, tg_op, v_old, v_new);
  return null;
end;
$$;
revoke all on function private.audit_row() from public, anon, authenticated;
