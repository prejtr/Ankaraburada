-- Uçtan uca (E2E) testlerin YEREL veritabanında bıraktığı kayıtları temizler; pgTAP
-- (`supabase test db`) temiz tohum verisi bekler. Yalnızca yerel/geliştirme ortamında:
--   psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f supabase/scripts/e2e-cleanup.sql
-- Not: taşınan dosyalar Storage'da kalır (doğrudan silinemez); veritabanı kaydı temizlenir.

-- İşletme ve faturalama akışları
update public.places set business_id = null, cover_photo_id = null
 where business_id in (select id from public.business_accounts where display_name like 'E2E%');
delete from public.invoices where payment_id in (select py.id from public.payments py
  join public.business_accounts b on b.id = py.business_id where b.display_name like 'E2E%');
delete from public.payments where business_id in (select id from public.business_accounts where display_name like 'E2E%');
delete from public.business_accounts where display_name like 'E2E%' or id = '00000000-0000-0000-0000-00000000e2b1';
delete from auth.users where email like 'e2e-bill-%@example.com';
delete from public.subscription_plans p where (p.code like 'e2e%')
  and not exists (select 1 from public.business_subscriptions s where s.plan_id = p.id);

-- Reklam akışı (tohumdaki ana sayfa sponsorluğu korunur)
delete from public.ad_stats_daily where subject_id in (
  select id from public.advertisements where advertiser_name like 'E2E%'
  union select id from public.sponsored_places where scope <> 'home');
delete from public.ad_events_raw where subject_id in (
  select id from public.advertisements where advertiser_name like 'E2E%'
  union select id from public.sponsored_places where scope <> 'home');
delete from public.advertisements where advertiser_name like 'E2E%';
delete from public.sponsored_places where scope <> 'home';

-- Yönetim akışı ve E2E kullanıcıları (yorumlar, bildirimler zincirleme silinir)
delete from public.places where slug like 'e2e-%';
delete from public.events where slug like 'e2e-%';
delete from auth.users where email like 'e2e%@example.com';

-- Demo mekanı tohum hâline döndür
delete from public.place_photos where source = 'business' or caption like 'E2E%';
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

-- Ölçüm sayaçları
delete from public.place_stats_daily;
delete from public.place_events_raw;
