begin;
select plan(36);

select tests.as_postgres();
select tests.create_user('sahip@isletme.test') as owner \gset
select tests.create_user('editor@isletme.test') as editor \gset
select tests.create_user('yabanci@isletme.test') as stranger \gset
select tests.create_user('yorumcu@isletme.test') as reviewer \gset

select tests.authenticate_as(:'owner');
select public.create_business_account('Panel Kahve Ltd.') as biz \gset

-- İşletmelerim ve özet
select is(jsonb_array_length(public.get_my_businesses()), 1, 'sahip kendi işletmesini görür');
select is(public.get_my_businesses() -> 0 ->> 'role', 'owner', 'rol owner döner');
select is((public.business_dashboard(:'biz') ->> 'role'), 'owner', 'özet sahibe açılır');
select is((public.business_dashboard(:'biz') #>> '{features,max_photos}')::int, 5, 'abonelik yokken free paket özellikleri geçerli');
select tests.authenticate_as(:'stranger');
select throws_ok(format($$ select public.business_dashboard(%L) $$, :'biz'), '42501', null, 'yabancı özeti göremez');
select is(jsonb_array_length(public.get_my_businesses()), 0, 'yabancının işletmesi yok');

-- Sahiplik başvurusu
select tests.authenticate_as(:'owner');
select ok((select count(*) from public.business_search_places(:'biz', 'kahve')) >= 1, 'mekan arama sonuç döner');
select is((select count(*)::int from public.business_search_places(:'biz', 'k')), 0, 'tek harfle arama yapılmaz');
select lives_ok(format($$ select public.business_submit_claim(%L, tests.place_id('demo-kahve-evi'), 'Ayşe Sahip', '+90 312 000 00 00', 'Kurucu', null, array[%L]) $$,
  :'biz', :'biz' || '/vergi-levhasi.pdf'), 'sahip başvuru yapar');
select throws_ok(format($$ select public.business_submit_claim(%L, tests.place_id('demo-ocakbasi'), 'Ayşe Sahip', '+90 312 000 00 00', null, null, array['baska/yol.pdf']) $$, :'biz'),
  '22023', null, 'belge başka klasörden gösterilemez');
select is((select my_claim_status::text from public.business_search_places(:'biz', 'kahve evi') limit 1), 'pending', 'aramada kendi başvuru durumu görünür');

-- Mekanı işletmeye bağla (onay simülasyonu) ve editör ekle
select tests.as_postgres();
update public.places set business_id = :'biz' where slug = 'demo-kahve-evi';
select tests.authenticate_as(:'owner');
select lives_ok(format($$ select public.business_add_member(%L, 'editor@isletme.test', 'editor') $$, :'biz'), 'sahip e-postayla editör ekler');
select throws_ok(format($$ select public.business_add_member(%L, 'olmayan@isletme.test', 'editor') $$, :'biz'), '22023', null, 'kayıtsız e-posta eklenemez');
select throws_ok(format($$ select public.business_remove_member(%L, %L) $$, :'biz', :'owner'), '55000', null, 'son sahip ekipten çıkamaz');
select is((select count(*)::int from public.business_list_members(:'biz') where email is not null), 2, 'sahip ekip e-postalarını görür');

select tests.authenticate_as(:'editor');
select is((select count(*)::int from public.business_list_members(:'biz') where email is not null), 1, 'editör yalnızca kendi e-postasını görür');
select throws_ok(format($$ select public.business_add_member(%L, 'yabanci@isletme.test', 'editor') $$, :'biz'), '42501', null, 'editör ekip yönetemez');

-- Serbest alanlar
select lives_ok($$ select public.business_save_place(jsonb_build_object('id', tests.place_id('demo-kahve-evi'),
  'phone', '+90 312 222 22 22', 'website', 'https://kahve.example', 'instagram', 'panelkahve', 'is_free', false,
  'hours', jsonb_build_array(jsonb_build_object('weekday', 1, 'opens', '08:00', 'closes', '24:00')),
  'amenity_ids', '[]'::jsonb)) $$, 'editör iletişim ve saatleri kaydeder');
select tests.as_postgres();
select is((select phone from public.places where slug = 'demo-kahve-evi'), '+90 312 222 22 22', 'telefon güncellendi');
select is((select count(*)::int from public.opening_hours where place_id = tests.place_id('demo-kahve-evi')), 1, 'saatler değiştirildi');
select tests.authenticate_as(:'editor');
select throws_ok($$ select public.business_save_place(jsonb_build_object('id', tests.place_id('demo-ocakbasi'), 'phone', '1')) $$,
  '42501', null, 'başka mekan kaydedilemez');

-- Onaylı alan talepleri
select throws_ok($$ select public.business_request_edit(tests.place_id('demo-kahve-evi'),
  jsonb_build_object('address', (select address from public.places where slug = 'demo-kahve-evi'))) $$,
  '22023', null, 'değişmeyen değer talep oluşturmaz');
select throws_ok($$ select public.business_request_edit(tests.place_id('demo-kahve-evi'),
  '{"location": {"lat": 41.0, "lng": 29.0}}') $$, '22023', null, 'Ankara dışı konum reddedilir');
select public.business_request_edit(tests.place_id('demo-kahve-evi'),
  '{"address": "Yeni Adres Sokak No: 3, Çankaya", "translations": {"en": {"name": "Panel Coffee"}}}') as req1 \gset
select public.business_request_edit(tests.place_id('demo-kahve-evi'),
  '{"address": "Daha Yeni Adres Sokak No: 4, Çankaya"}') as req2 \gset
select is((select status::text from public.place_edit_requests where id = :'req1'), 'cancelled', 'yeni talep öncekini iptal eder');
select is((select changes from public.place_edit_requests where id = :'req2'), '{"address": "Daha Yeni Adres Sokak No: 4, Çankaya"}'::jsonb,
  'talepte yalnızca değişen alanlar tutulur');

-- Yorum yanıtı
select tests.authenticate_as(:'reviewer');
insert into public.reviews (place_id, user_id, rating, body, locale)
values (tests.place_id('demo-kahve-evi'), :'reviewer', 4, 'Kahveleri güzel, servis biraz yavaş.', 'tr');
select tests.authenticate_as(:'editor');
select is((select count(*)::int from public.business_list_reviews(:'biz', true)), 1, 'yanıtsız yorum listelenir');
select lives_ok($$ select public.business_reply_review((select id from public.business_list_reviews(
  (select business_id from public.places where slug = 'demo-kahve-evi'), true) limit 1), 'Geri bildiriminiz için teşekkürler!') $$, 'editör yanıt verir');
select lives_ok($$ select public.business_reply_review((select id from public.reviews where body like 'Kahveleri güzel%'), 'Teşekkürler, servisi hızlandırdık.') $$,
  'yanıt güncellenebilir');
select tests.as_postgres();
select is((select count(*)::int from public.notifications where user_id = :'reviewer' and type = 'review.replied'), 2, 'yorum sahibine bildirim gider');

-- Paket kotaları
select tests.authenticate_as(:'editor');
select throws_ok(format($$ select public.business_save_campaign(jsonb_build_object('business_id', %L, 'place_id', tests.place_id('demo-kahve-evi'),
  'starts_at', now(), 'ends_at', now() + interval '7 days', 'translations', '{"tr": {"title": "İndirim"}}'::jsonb)) $$, :'biz'),
  '54000', null, 'free pakette kampanya açılamaz');
select throws_ok(format($$ select * from public.business_stats(%L) $$, :'biz'), '42501', null, 'editör istatistik göremez (yönetici+)');
select tests.authenticate_as(:'owner');
select throws_ok(format($$ select * from public.business_stats(%L) $$, :'biz'), '54000', null, 'free pakette ayrıntılı istatistik yok');

select tests.as_postgres();
insert into public.subscription_plans (code, price, billing_interval, features, is_public)
values ('test_pro', 0, 'month', '{"max_photos": 1, "campaigns_per_month": 2, "analytics": true, "review_replies": true}', false);
insert into public.business_subscriptions (business_id, plan_id, status, current_period_start, current_period_end)
select :'biz', id, 'active', now() - interval '1 day', now() + interval '29 days' from public.subscription_plans where code = 'test_pro';
select tests.authenticate_as(:'owner');
select lives_ok(format($$ select public.business_save_campaign(jsonb_build_object('business_id', %L, 'place_id', tests.place_id('demo-kahve-evi'),
  'starts_at', now(), 'ends_at', now() + interval '7 days', 'translations', '{"tr": {"title": "Hafta içi %%10"}, "en": {"title": "10%% off"}}'::jsonb)) $$, :'biz'),
  'pakette hak varsa kampanya oluşur');
select is((select count(*)::int from public.business_stats(:'biz', 7)), 7, 'istatistik her gün için satır döner');
select lives_ok(format($$ select public.business_add_photo(tests.place_id('demo-kahve-evi'), %L || '/a.jpg') $$, :'owner'), 'fotoğraf eklenir');
select throws_ok(format($$ select public.business_add_photo(tests.place_id('demo-kahve-evi'), %L || '/b.jpg') $$, :'owner'),
  '54000', null, 'fotoğraf kotası aşılamaz');

select * from finish();
rollback;
