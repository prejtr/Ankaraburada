begin;
select plan(20);

select tests.create_user('yonetici@example.com', array['admin']) as admin \gset
select tests.create_user('moderator@example.com', array['moderator']) as moder \gset
select tests.create_user('sade@example.com') as plain \gset
select id as cat from public.categories where virtual_filter is null order by sort_order limit 1 \gset
select id as dist from public.districts order by sort_order limit 1 \gset

-- Personel bağlamı
select tests.authenticate_as(:'plain');
select is((public.get_my_staff_context() -> 'permissions'), '[]'::jsonb, 'sıradan kullanıcının izni yok');
select throws_ok($$ select * from public.admin_list_places() $$, '42501', null, 'sıradan kullanıcı mekan listesini göremez');
select throws_ok($$ select public.admin_save_place('{}'::jsonb) $$, '42501', null, 'sıradan kullanıcı mekan kaydedemez');
select throws_ok($$ select * from public.admin_list_users() $$, '42501', null, 'sıradan kullanıcı kullanıcı listesini göremez');
select is((public.admin_dashboard_counts() ->> 'pending_reviews')::int, 0, 'sayaçlar RLS ile süzülür');

select tests.authenticate_as(:'moder');
select ok((public.get_my_staff_context() -> 'permissions') ? 'reviews.moderate', 'moderatör yorum moderasyonu iznine sahip');
select ok(not ((public.get_my_staff_context() -> 'permissions') ? 'roles.manage'), 'moderatör rol yönetemez');
select is((public.get_my_staff_context() ->> 'is_admin')::boolean, false, 'moderatör yönetici değil');

-- Yönetici mekan oluşturur
select tests.authenticate_as(:'admin');
select ok((public.get_my_staff_context() ->> 'is_admin')::boolean, 'yönetici bağlamı');
select throws_ok(format($$ select public.admin_save_place(jsonb_build_object('primary_category_id', %L, 'district_id', %L,
  'lat', 41.5, 'lng', 32.8, 'address', 'Bir adres 1', 'translations', '{"tr": {"name": "Uzak Yer"}}'::jsonb)) $$, :'cat', :'dist'),
  '22023', null, 'Ankara dışı konum reddedilir');
select throws_ok(format($$ select public.admin_save_place(jsonb_build_object('primary_category_id', %L, 'district_id', %L,
  'lat', 39.9, 'lng', 32.8, 'address', 'Bir adres 1', 'translations', '{"en": {"name": "Only English"}}'::jsonb)) $$, :'cat', :'dist'),
  '22023', null, 'Türkçe ad zorunlu');

select public.admin_save_place(jsonb_build_object(
  'primary_category_id', :'cat', 'district_id', :'dist', 'status', 'draft',
  'lat', 39.93, 'lng', 32.85, 'address', 'Atatürk Bulvarı No: 1', 'phone', '+90 312 000 00 00',
  'translations', jsonb_build_object('tr', jsonb_build_object('name', 'Test Çay Bahçesi', 'short_description', 'Kısa'),
                                      'en', jsonb_build_object('name', 'Test Tea Garden')),
  'hours', '[{"weekday": 1, "opens": "09:00", "closes": "24:00"}, {"weekday": 2, "opens": "22:00", "closes": "02:00"}]'::jsonb,
  'verify', '{"method": "phone_call", "note": "Telefonla doğrulandı"}'::jsonb
)) as pid \gset

select is((select slug from public.places where id = :'pid'), 'test-cay-bahcesi', 'slug Türkçe addan üretilir');
select is((select count(*)::int from public.opening_hours where place_id = :'pid'), 2, 'saatler kaydedilir (24:00 desteklenir)');
select ok((select last_verified_at is not null from public.places where id = :'pid'), 'doğrulama kaydı mekana yansır');
select is((public.admin_place_editor(:'pid') -> 'translations' -> 'en' ->> 'name'), 'Test Tea Garden', 'editör çevirileri döndürür');

-- Güncelle: İngilizceyi kaldır, yayımla
select public.admin_save_place(jsonb_build_object(
  'id', :'pid', 'primary_category_id', :'cat', 'district_id', :'dist', 'status', 'published',
  'lat', 39.93, 'lng', 32.85, 'address', 'Atatürk Bulvarı No: 1',
  'translations', jsonb_build_object('tr', jsonb_build_object('name', 'Test Çay Bahçesi'), 'en', jsonb_build_object('name', ''))
));
select is((select count(*)::int from public.place_translations where place_id = :'pid'), 1, 'boş ad o dili siler');
select ok((select published_at is not null from public.places where id = :'pid'), 'yayımlanınca yayım tarihi atanır');
select is((select count(*)::int from public.admin_list_places('çay bahçesi')), 1, 'listede Türkçe duyarsız arama');

-- Etkinlik
select public.admin_save_event(jsonb_build_object(
  'place_id', :'pid', 'starts_at', now() + interval '2 days', 'status', 'published', 'is_free', true,
  'translations', '{"tr": {"title": "Test Konseri"}}'::jsonb)) as eid \gset
select is((select district_id from public.events where id = :'eid'), :'dist'::uuid, 'etkinlik ilçesi mekandan gelir');

-- Kullanıcı listesi e-posta içerir
select ok(exists (select 1 from public.admin_list_users('sade@') where email = 'sade@example.com'), 'yönetici kullanıcıları e-postayla arar');

select * from finish();
rollback;
