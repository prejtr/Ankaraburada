begin;
select plan(9);

select tests.as_postgres();
select tests.create_user('admin2@test.local', array['admin']) as a \gset
select tests.create_user('aday@test.local') as u \gset

select tests.authenticate_as(:'a');
select lives_ok($$ insert into public.categories (slug) values ('yeni-kategori') $$, 'admin kategori ekler');
select lives_ok(format($$ select public.admin_set_role(%L, 'moderator', true) $$, :'u'), 'admin moderatör atar');
select throws_ok(format($$ select public.admin_set_role(%L, 'admin', false) $$, :'a'), '22023', null, 'admin kendi yetkisini kaldıramaz');
select ok((select count(*) from public.audit_logs where table_name = 'user_roles' and record_id = :'u') >= 1, 'rol değişikliği audit loga düşer');
select ok((select count(*) from public.places) = 6, 'admin taslak dahil tüm mekanları görür');
select lives_ok($$ update public.places set status = 'published' where slug = 'demo-ocakbasi' $$, 'admin mekan yayınlar');
select isnt((select published_at from public.places where slug = 'demo-ocakbasi'), null, 'yayın tarihi otomatik atanır');

-- JWT hook rolleri ekler
select tests.as_postgres();
select ok(
  (public.custom_access_token_hook(jsonb_build_object('user_id', :'u', 'claims', '{}'::jsonb)) #> '{claims,app_roles}')
    @> '["moderator", "user"]'::jsonb,
  'access token hook rolleri ekler');

-- Ödeme kaydı yalnızca billing yetkisiyle
select tests.authenticate_as(:'u');
select throws_ok($$ insert into public.payments (payer_name, purpose, amount) values ('X', 'advertisement', 100) $$, '42501', null, 'moderatör ödeme kaydı giremez');

select * from finish();
rollback;
