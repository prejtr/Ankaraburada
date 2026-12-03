begin;
select plan(18);

select tests.as_postgres();
select tests.create_user('isletme@test.local') as owner \gset
select tests.create_user('rakip@test.local') as rival \gset
select tests.create_user('mod@test.local', array['moderator']) as moderator \gset

-- İşletme hesabı açma
select tests.authenticate_as(:'owner');
select public.create_business_account('Demo Kahve Ltd.') as biz \gset
select ok((select exists (select 1 from public.user_roles where user_id = auth.uid() and role_key = 'business')), 'işletme hesabı açınca business rolü verilir');

-- Sahiplik başvurusu
select lives_ok(format($$ insert into public.business_claims (business_id, place_id, submitted_by, contact_name, contact_phone)
  values (%L, tests.place_id('demo-kahve-evi'), auth.uid(), 'Ali Demo', '+90 312 000 00 04') $$, :'biz'), 'sahip başvuru yapar');
select id as claim from public.business_claims where business_id = :'biz' \gset
update public.places set phone = '+90 312 111 11 11' where id = tests.place_id('demo-kahve-evi');
select tests.as_postgres();
select is((select phone from public.places where slug = 'demo-kahve-evi'), '+90 312 000 00 04', 'onaysız işletme mekanı düzenleyemez (RLS satırı süzer)');
select tests.authenticate_as(:'owner');
select tests.as_postgres();
select is((select business_id from public.places where slug = 'demo-kahve-evi'), null, 'onay öncesi mekan sahipsiz');

-- Başvuruyu moderatör onaylar
select tests.authenticate_as(:'moderator');
select throws_ok(format($$ select public.review_claim(%L, true, 'phone_callback', 'Arandı') $$, :'claim'),
  '42501', null, 'claims.review izni olmayan moderatör onaylayamaz');
select tests.as_postgres();
insert into public.user_permission_overrides (user_id, permission_key, granted) values (:'moderator', 'claims.review', true);
select tests.authenticate_as(:'moderator');
select lives_ok(format($$ select public.review_claim(%L, true, 'phone_callback', 'Arandı') $$, :'claim'),
  'izin verilen moderatör başvuruyu onaylar');

-- Onay sonrası işletme yetkileri
select tests.as_postgres();
select is((select business_id from public.places where slug = 'demo-kahve-evi'), :'biz'::uuid, 'onaydan sonra mekan işletmeye bağlanır');
select tests.authenticate_as(:'owner');
select lives_ok($$ update public.places set phone = '+90 312 111 11 11' where id = tests.place_id('demo-kahve-evi') $$, 'işletme telefonu doğrudan günceller');
select lives_ok($$ insert into public.opening_hours (place_id, weekday, opens, closes) values (tests.place_id('demo-kahve-evi'), 7, '22:30', '23:30') $$,
  'işletme çalışma saati ekler');
select throws_ok($$ update public.places set address = 'Başka bir adres, Çankaya' where id = tests.place_id('demo-kahve-evi') $$,
  '42501', null, 'adres değişikliği onaya gitmeli (doğrudan yapılamaz)');
select throws_ok($$ insert into public.place_translations (place_id, locale, name) values (tests.place_id('demo-kahve-evi'), 'en', 'Hack Cafe') $$,
  '42501', null, 'ad/açıklama doğrudan değiştirilemez');
select lives_ok(format($$ insert into public.place_edit_requests (place_id, business_id, requested_by, changes)
  values (tests.place_id('demo-kahve-evi'), %L, auth.uid(), '{"translations": {"en": {"name": "Demo Coffee House"}}}') $$, :'biz'),
  'işletme düzenleme talebi oluşturur');
update public.places set phone = '+90 312 999 99 99' where id = tests.place_id('demo-kent-muzesi');
select tests.as_postgres();
select is((select phone from public.places where slug = 'demo-kent-muzesi'), '+90 312 000 00 01', 'işletme başkasının mekanını düzenleyemez');

-- Düzenleme talebini moderatör onaylar → değişiklik uygulanır
select tests.authenticate_as(:'moderator');
select lives_ok($$ select public.review_edit_request(id, true, 'Uygun') from public.place_edit_requests where place_id = tests.place_id('demo-kahve-evi') $$,
  'moderatör düzenleme talebini onaylar');
select tests.as_postgres();
select is((select name from public.place_translations where place_id = tests.place_id('demo-kahve-evi') and locale = 'en'),
  'Demo Coffee House', 'onaylanan değişiklik mekana uygulanır');
select is((select count(*)::int from public.notifications where user_id = :'owner' and type = 'edit_request.approved'), 1,
  'işletmeye bildirim gönderilir');

-- Rakip işletme
select tests.authenticate_as(:'rival');
select is((select count(*)::int from public.business_claims), 0, 'rakip başkasının başvurularını göremez');
select is((select count(*)::int from public.place_edit_requests), 0, 'rakip başkasının düzenleme taleplerini göremez');

select * from finish();
rollback;
