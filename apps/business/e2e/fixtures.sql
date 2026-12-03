-- İşletme paneli uçtan uca test verisi (yalnızca yerel). Tekrar çalıştırılabilir.
--   psql "$DB_URL" -f apps/business/e2e/fixtures.sql
-- Önceki koşunun kalıntılarını temizle
update public.places set business_id = null, cover_photo_id = null
 where business_id in (select id from public.business_accounts where display_name like 'E2E İşletme%');
delete from public.business_accounts where display_name like 'E2E İşletme%';
delete from auth.users where email like 'e2e-biz-%@example.com';
delete from public.subscription_plans where code = 'e2e_pro'
  and not exists (select 1 from public.business_subscriptions s where s.plan_id = subscription_plans.id);

-- Yorum yazacak kullanıcı ve demo-kent-muzesi'na yayımlanmış bir yorum
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-00000000b201', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'e2e-biz-reviewer@example.com', '', '{}', '{"display_name": "E2E Misafir"}', now(), now());
insert into public.reviews (place_id, user_id, rating, body, locale)
select id, '00000000-0000-0000-0000-00000000b201', 5, 'E2E: Sergiler çok iyiydi, tekrar geleceğiz.', 'tr'
from public.places where slug = 'demo-kent-muzesi';

-- Kampanya testinde atanacak gizli paket
insert into public.subscription_plans (code, price, billing_interval, features, is_public)
values ('e2e_pro', 0, 'month', '{"max_photos": 3, "campaigns_per_month": 2, "analytics": true, "review_replies": true}', false)
on conflict (code) do nothing;

-- demo-kent-muzesi'nı tohum (seed) hâline döndür (önceki koşu değiştirmiş olabilir)
delete from public.place_photos where caption like 'E2E%';
delete from public.place_edit_requests where place_id = (select id from public.places where slug = 'demo-kent-muzesi');
update public.places set
  address = 'Demo Mahallesi, Örnek Sokak No:1, Altındağ', phone = '+90 312 000 00 01',
  instagram = null, location = 'SRID=4326;POINT(32.8600 39.9400)'
 where slug = 'demo-kent-muzesi';
update public.place_translations set short_description = 'Kurgusal örnek müze – demo içerik.'
 where locale = 'tr' and place_id = (select id from public.places where slug = 'demo-kent-muzesi');
delete from public.opening_hours where place_id = (select id from public.places where slug = 'demo-kent-muzesi');
insert into public.opening_hours (place_id, weekday, opens, closes)
select p.id, d, '09:00', '17:30' from public.places p, generate_series(2, 7) d where p.slug = 'demo-kent-muzesi';
