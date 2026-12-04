begin;
select plan(28);

select tests.as_postgres();
select tests.create_user('reklam-admin@example.com', array['admin']) as admin \gset
select tests.create_user('reklam-mod@example.com', array['moderator']) as moder \gset
select tests.create_user('reklam-sahip@example.com') as owner \gset
select tests.create_user('reklam-uye@example.com') as plain \gset

-- Olay alma yalnızca service_role'e açık
select tests.as_anon();
select throws_ok($$ select public.track_events(repeat('a', 64), '[]') $$, '42501', null, 'misafir olay yazamaz');
select tests.authenticate_as(:'plain');
select throws_ok($$ select public.track_events(repeat('a', 64), '[]') $$, '42501', null, 'kullanıcı olay yazamaz');
select tests.as_postgres();
select throws_ok($$ select public.track_events('kısa', '[]') $$, '22023', null, 'geçersiz cihaz karması reddedilir');

-- Yönetim: moderatör reklam yönetemez, admin yönetir
select tests.authenticate_as(:'moder');
select throws_ok($$ select public.admin_list_promotions() $$, '42501', null, 'moderatör reklam listesine erişemez');
select tests.authenticate_as(:'admin');
select throws_ok($$ select public.admin_save_ad('{"placement_key": "home_feed", "advertiser_name": "Test", "image_path": "ads/a.jpg",
  "link_type": "url", "url": "https://ornek.com", "status": "active", "starts_at": "2026-01-01", "ends_at": "2030-01-01",
  "translations": {"tr": {"title": ""}}}') $$, '22023', null, 'Türkçe başlık zorunlu');
select throws_ok($$ select public.admin_save_ad('{"placement_key": "home_feed", "advertiser_name": "Test", "image_path": "ads/a.jpg",
  "link_type": "url", "url": "http://ornek.com", "status": "active", "starts_at": "2026-01-01", "ends_at": "2030-01-01",
  "translations": {"tr": {"title": "Başlık"}}}') $$, '22023', null, 'https olmayan bağlantı reddedilir');
select throws_ok($$ select public.admin_save_ad('{"placement_key": "home_feed", "advertiser_name": "Test", "image_path": "baska/a.jpg",
  "link_type": "url", "url": "https://ornek.com", "status": "active", "starts_at": "2026-01-01", "ends_at": "2030-01-01",
  "translations": {"tr": {"title": "Başlık"}}}') $$, '22023', null, 'görsel ads/ altında olmalı');

select public.admin_save_ad(jsonb_build_object('placement_key', 'home_feed', 'advertiser_name', 'Test Reklamveren',
  'image_path', 'ads/test.jpg', 'link_type', 'place', 'place_slug', 'demo-kent-muzesi', 'status', 'active',
  'starts_at', now() - interval '1 day', 'ends_at', now() + interval '10 days', 'daily_impression_cap', 2,
  'translations', jsonb_build_object('tr', jsonb_build_object('title', 'Müzeye gelin', 'cta_label', 'Keşfet'),
                                     'en', jsonb_build_object('title', 'Visit the museum')))) as ad \gset
select public.admin_save_ad(jsonb_build_object('placement_key', 'home_feed', 'advertiser_name', 'Taslak',
  'image_path', 'ads/taslak.jpg', 'link_type', 'url', 'url', 'https://ornek.com', 'status', 'draft',
  'starts_at', now() - interval '1 day', 'ends_at', now() + interval '10 days',
  'translations', jsonb_build_object('tr', jsonb_build_object('title', 'Taslak reklam')))) as draft_ad \gset
select is((public.admin_promotion_editor('advertisement', :'ad') #>> '{translations,en,title}'), 'Visit the museum', 'çeviriler kaydedilir');

select throws_ok($$ select public.admin_save_sponsorship('{"place_slug": "demo-ocakbasi", "scope": "home", "status": "active",
  "starts_at": "2026-01-01", "ends_at": "2030-01-01"}') $$, '22023', null, 'yayında olmayan mekan sponsorlanamaz');
select id as cat from public.categories where id = (select primary_category_id from public.places where slug = 'demo-kent-muzesi') \gset
select public.admin_save_sponsorship(jsonb_build_object('place_slug', 'demo-kent-muzesi', 'scope', 'category',
  'category_id', :'cat', 'status', 'active', 'starts_at', now() - interval '1 day', 'ends_at', now() + interval '10 days')) as sp \gset

-- Sunum
select tests.as_anon();
select is((select s -> 'items' -> 0 ->> 'ad_id' from jsonb_array_elements(public.get_home_feed('tr')) s where s ->> 'kind' = 'ad_slot'),
  :'ad', 'ana sayfada aktif reklam gösterilir (taslak gösterilmez)');
select is((select s ->> 'item_type' from jsonb_array_elements(public.get_home_feed('en')) s where s ->> 'kind' = 'ad_slot'),
  'ad', 'reklam bölümü item_type = ad');
select is((select s -> 'items' -> 0 ->> 'title' from jsonb_array_elements(public.get_home_feed('en')) s where s ->> 'kind' = 'ad_slot'),
  'Visit the museum', 'reklam dile göre başlık döndürür');
select is((public.get_sponsored_cards('category', :'cat', null, 'tr') -> 0 ->> 'sponsorship_id'), :'sp', 'kategori sponsorluğu kart verisiyle gelir');
select is(jsonb_array_length(public.get_sponsored_cards('category', gen_random_uuid(), null, 'tr')), 0, 'başka kategoride sponsorlu yok');
select ok((select inline_every from public.get_ad_placements() where key = 'list_inline') > 0, 'liste içi aralık veritabanından gelir');

-- Ölçüm: tekilleştirme, pasif reklam, günlük sınır
select tests.as_postgres();
select tests.place_id('demo-ocakbasi') as draft_place, tests.place_id('demo-kent-muzesi') as museum \gset
set local role service_role;
select is(public.track_events(repeat('b', 64), jsonb_build_array(
  jsonb_build_object('kind', 'impression', 'subject_type', 'advertisement', 'subject_id', :'ad', 'placement_key', 'home_feed'),
  jsonb_build_object('kind', 'impression', 'subject_type', 'advertisement', 'subject_id', :'ad'),
  jsonb_build_object('kind', 'impression', 'subject_type', 'advertisement', 'subject_id', :'draft_ad'),
  jsonb_build_object('kind', 'click', 'subject_type', 'advertisement', 'subject_id', :'ad'),
  jsonb_build_object('kind', 'view', 'place_id', 'bozuk'),
  jsonb_build_object('kind', 'view', 'place_id', :'draft_place'),
  jsonb_build_object('kind', 'phone', 'place_id', :'museum'))), 3,
  'tekrar, taslak reklam, bozuk kimlik ve yayında olmayan mekan sayılmaz');
select is(public.track_events(repeat('c', 64), jsonb_build_array(
  jsonb_build_object('kind', 'impression', 'subject_type', 'advertisement', 'subject_id', :'ad'))), 1, 'başka cihaz ayrı sayılır');
-- Kaynak başına oran sınırı
select throws_ok($$ select public.track_events_limited(repeat('d', 64), '[]', 'bozuk') $$, '22023', null, 'geçersiz kaynak anahtarı reddedilir');
reset role;
insert into private.track_rate values (repeat('e', 64), date_bin('10 minutes', now(), timestamptz '2000-01-01'), 1200);
set local role service_role;
select is(public.track_events_limited(repeat('d', 64), jsonb_build_array(
  jsonb_build_object('kind', 'impression', 'subject_type', 'advertisement', 'subject_id', :'ad')), repeat('e', 64)), 0,
  'sınırı aşan kaynaktan gelen olay sayılmaz');
select is(public.track_events_limited(repeat('d', 64), '[]', repeat('f', 64)), 0, 'boş toplu istek sınır sayacını şişirmez');
reset role;
select is((select impressions from public.ad_stats_daily where subject_id = :'ad'), 2, 'gösterim günlük sayaca anında yazılır');
select is((select phone_clicks from public.place_stats_daily where place_id = tests.place_id('demo-kent-muzesi')
  and day = (now() at time zone 'Europe/Istanbul')::date), 1, 'mekan etkileşimi sayılır');
select tests.as_anon();
select is((select count(*)::int from jsonb_array_elements(public.get_home_feed('tr')) s where s ->> 'kind' = 'ad_slot'), 0,
  'günlük gösterim sınırına ulaşan reklam gizlenir');

-- Favori günlük istatistiği
select tests.authenticate_as(:'plain');
insert into public.favorites (user_id, place_id) values (:'plain', tests.place_id('demo-kent-muzesi'));
select tests.as_postgres();
select is((select favorites from public.place_stats_daily where place_id = tests.place_id('demo-kent-muzesi')
  and day = (now() at time zone 'Europe/Istanbul')::date), 1, 'favori günlük istatistiğe yazılır');

-- İşletme kendi reklam/sponsorluklarını görür
select tests.authenticate_as(:'owner');
select public.create_business_account('Reklam Müze Ltd.') as biz \gset
select tests.as_postgres();
update public.places set business_id = :'biz' where slug = 'demo-kent-muzesi';
update public.advertisements set business_id = :'biz' where id = :'ad';
select tests.authenticate_as(:'owner');
select is((public.business_promotions(:'biz') -> 'advertisements' -> 0 ->> 'impressions')::int, 2, 'işletme reklam sonuçlarını görür');
select is(jsonb_array_length(public.business_promotions(:'biz') -> 'sponsorships'), 1, 'işletme sponsorluğunu görür');
select is((select sum(impressions)::int from public.promotion_stats('advertisement', :'ad', 7)), 2, 'işletme günlük seriyi görür');
select tests.authenticate_as(:'plain');
select is((select sum(impressions)::int from public.promotion_stats('advertisement', :'ad', 7)), 0, 'yabancı reklam istatistiği göremez (RLS)');

select * from finish();
rollback;
