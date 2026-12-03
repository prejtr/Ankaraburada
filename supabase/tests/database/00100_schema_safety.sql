begin;
select plan(4);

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

select * from finish();
rollback;
