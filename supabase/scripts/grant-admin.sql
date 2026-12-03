-- İlk yöneticiyi atamak için (kayıtlı bir kullanıcıya 'admin' rolü verir).
-- Panelden ilk admin atanamayacağı için bir kez veritabanı üzerinden çalıştırılır:
--   psql "$DATABASE_URL" -v email='kisi@ornek.com' -f supabase/scripts/grant-admin.sql
-- Sonraki rol değişiklikleri panelden (Kullanıcılar) yapılır ve kayıt altına alınır.
insert into public.user_roles (user_id, role_key)
select u.id, 'admin' from auth.users u where lower(u.email) = lower(:'email')
on conflict do nothing
returning user_id;
