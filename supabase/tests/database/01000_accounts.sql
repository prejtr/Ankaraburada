begin;
select plan(13);

-- Kayıt: koşul onayı meta veriden sunucu zamanıyla kaydedilir
select tests.as_postgres();
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'onayli@example.com', '', '{}', '{"display_name": "Onaylı", "locale": "en", "terms_accepted": true, "kvkk_notice_accepted": true}', now(), now());
select ok((select terms_accepted_at is not null and kvkk_notice_accepted_at is not null and locale = 'en'
           from public.user_settings where user_id = '00000000-0000-0000-0000-0000000000a1'),
          'koşul ve KVKK onayı ile dil kayıtta saklanır');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Onaylı', 'görünen ad meta veriden gelir');

select tests.create_user('fav1@example.com') as u1 \gset
select tests.create_user('fav2@example.com') as u2 \gset
select tests.create_user('sahip@example.com') as owner \gset

-- Favoriler
select tests.authenticate_as(:'u1');
insert into public.favorites (user_id, place_id) values (:'u1', tests.place_id('demo-kent-muzesi'));
insert into public.favorites (user_id, place_id, created_at) values (:'u1', tests.place_id('demo-kahve-evi'), now() + interval '1 second');
select is((select array_agg(slug) from public.get_my_favorites()), array['demo-kahve-evi', 'demo-kent-muzesi'],
  'favoriler en yeni önce listelenir');
select throws_ok($$ insert into public.favorites (user_id, place_id) values (tests.place_id('demo-ocakbasi'), tests.place_id('demo-ocakbasi')) $$,
  '42501', null, 'başkası adına favori eklenemez');
select throws_ok(format($$ insert into public.favorites (user_id, place_id) values (%L, %L) $$, :'u1', tests.place_id('demo-ocakbasi')),
  '42501', null, 'yayımda olmayan mekan favorilenemez');

select tests.authenticate_as(:'u2');
select is((select count(*)::int from public.get_my_favorites()), 0, 'başkasının favorileri görünmez');

select tests.as_anon();
select throws_ok($$ select * from public.get_my_favorites() $$, '42501', null, 'misafir favori listesi çağıramaz');
select throws_ok($$ select public.delete_my_account() $$, '42501', null, 'misafir hesap silme çağıramaz');

-- Yorumu olan kullanıcı hesabını siler → yorum ve favoriler gider, puan yeniden hesaplanır
select tests.authenticate_as(:'u1');
insert into public.reviews (place_id, user_id, rating, body, locale)
values (tests.place_id('demo-kent-muzesi'), :'u1', 4, 'Demo yorum: hesap silme testi.', 'tr');
select tests.as_postgres();
select is((select rating_count from public.places where slug = 'demo-kent-muzesi'), 1, 'yorum puana yansır');

select tests.authenticate_as(:'u1');
select lives_ok($$ select public.delete_my_account('test') $$, 'kullanıcı kendi hesabını silebilir');
select tests.as_postgres();
select ok(not exists (select 1 from auth.users where id = :'u1') and not exists (select 1 from public.favorites where user_id = :'u1'),
  'hesap ve favoriler silinir');
select is((select rating_count from public.places where slug = 'demo-kent-muzesi'), 0, 'silinen kullanıcının yorumu puandan düşer');

-- İşletme sahibi önce sahipliği devretmeli
insert into public.business_accounts (id, display_name) values ('00000000-0000-0000-0000-0000000000b1', 'Demo İşletme');
insert into public.business_members (business_id, user_id, role) values ('00000000-0000-0000-0000-0000000000b1', :'owner', 'owner');
select tests.authenticate_as(:'owner');
select throws_like($$ select public.delete_my_account() $$, '%ERR_BUSINESS_OWNER%', 'işletme sahibi hesabını doğrudan silemez');

select * from finish();
rollback;
