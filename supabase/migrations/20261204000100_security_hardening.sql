-- Aşama 11: savunma derinliği. RLS zaten her tabloda açık ve politikalar anon'a yazma izni
-- vermiyor; burada ayrıca tablo düzeyindeki gereksiz yetkiler kaldırılır.

-- 1) Ziyaretçi (anon) hiçbir tabloya doğrudan yazamaz; yazmalar oturumlu kullanıcı ya da
--    service_role (Edge Function) üzerinden yapılır.
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon;
revoke usage, update on all sequences in schema public from anon;

-- 2) TRUNCATE satır güvenliğine (RLS) tabi değildir; istemci rollerinden tamamen kaldırılır.
revoke truncate, references, trigger on all tables in schema public from authenticated;

-- 3) Bundan sonra oluşturulacak tablolar için de aynı varsayılanlar
alter default privileges for role postgres in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from authenticated;
alter default privileges for role postgres in schema public
  revoke usage, update on sequences from anon;

-- 4) Tetikleyici fonksiyonları doğrudan çağrılamaz (tetikleyici olarak çalışmaları için
--    EXECUTE yetkisi gerekmez).
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as fn
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.fn);
  end loop;
end $$;
