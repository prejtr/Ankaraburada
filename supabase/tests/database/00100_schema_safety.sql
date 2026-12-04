begin;
select plan(11);

-- 1) public şemasındaki her tabloda RLS açık olmalı
select is(
  (select array_agg(c.relname order by c.relname)
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
      and c.relname not like 'spatial_ref_sys'),
  null,
  'public şemasındaki tüm tablolarda RLS açık'
);

-- 2) Her SECURITY DEFINER fonksiyonun search_path'i sabitlenmiş olmalı
select is(
  (select array_agg(n.nspname || '.' || p.proname)
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prosecdef
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%')),
  null,
  'tüm SECURITY DEFINER fonksiyonlarında search_path sabit'
);

-- 3) Ham reklam olaylarına istemci erişimi yok
select ok(
  not has_table_privilege('anon', 'public.ad_events_raw', 'select')
  and not has_table_privilege('authenticated', 'public.ad_events_raw', 'insert'),
  'ad_events_raw istemcilere kapalı'
);

-- 4) Hook fonksiyonu anon/authenticated tarafından çağrılamaz
select ok(
  not has_function_privilege('authenticated', 'public.custom_access_token_hook(jsonb)', 'execute')
  and not has_function_privilege('anon', 'public.custom_access_token_hook(jsonb)', 'execute'),
  'custom_access_token_hook istemcilere kapalı'
);

-- 5) Ziyaretçi hiçbir tabloya doğrudan yazamaz
select is(
  (select array_agg(distinct table_name::text order by table_name::text) from information_schema.role_table_grants
    where grantee in ('anon', 'PUBLIC') and table_schema = 'public'
      and privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE')),
  null,
  'anon rolünün tablo yazma yetkisi yok'
);

-- 6) TRUNCATE (RLS'e tabi değil) istemci rollerinde yok
select is(
  (select array_agg(distinct table_name::text order by table_name::text) from information_schema.role_table_grants
    where grantee = 'authenticated' and table_schema = 'public' and privilege_type = 'TRUNCATE'),
  null,
  'authenticated rolünde TRUNCATE yok'
);

-- 7) Politikasız RLS tabloları yalnızca bilinçli olarak kapalı tutulan ham olay tablolarıdır
select is(
  (select array_agg(c.relname::text order by c.relname)
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
      and not exists (select 1 from pg_policy p where p.polrelid = c.oid)),
  array['ad_events_raw', 'place_events_raw'],
  'politikasız tablolar yalnızca ham olay tabloları (tamamen kapalı)'
);

-- 8) İstemcinin çağırabildiği her public SECURITY DEFINER fonksiyon bir yetki kontrolü içerir
select is(
  (select array_agg(p.proname::text order by p.proname)
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef
      and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
      and p.prosrc !~ '(require_|auth\.uid\(\)|has_permission|is_admin|is_business_member)'),
  null,
  'istemciye açık her SECURITY DEFINER fonksiyonda yetki kontrolü var'
);

-- 9) Ziyaretçi hiçbir SECURITY DEFINER public fonksiyonu çağıramaz
select is(
  (select array_agg(p.proname::text order by p.proname)
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')),
  null,
  'anon SECURITY DEFINER fonksiyon çağıramaz'
);

-- 10) Tetikleyici fonksiyonları doğrudan çağrılamaz
select is(
  (select array_agg(n.nspname || '.' || p.proname order by p.proname)
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prorettype = 'trigger'::regtype
      and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))),
  null,
  'tetikleyici fonksiyonları istemcilere kapalı'
);

-- 11) Belge ve yükleme kovaları herkese açık değil
select is(
  (select array_agg(id order by id) from storage.buckets where public),
  array['avatars', 'place-media'],
  'yalnızca avatars ve place-media kovaları herkese açık'
);

select * from finish();
rollback;
