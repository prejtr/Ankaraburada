begin;
select plan(16);

select tests.as_postgres();
select tests.create_user('ayse@test.local') as u1 \gset
select tests.create_user('mehmet@test.local') as u2 \gset

-- Kayıt tetikleyicisi
select is((select display_name from public.profiles where id = :'u1'), 'ayse', 'kayıtta profil oluşur');
select is((select array_agg(role_key) from public.user_roles where user_id = :'u1'), array['user'], 'kayıtta yalnızca user rolü verilir');

select tests.authenticate_as(:'u1');

-- Favoriler
select lives_ok($$ insert into public.favorites (user_id, place_id) values (auth.uid(), tests.place_id('demo-kent-parki')) $$, 'kullanıcı favori ekler');
select throws_ok(
  format($$ insert into public.favorites (user_id, place_id) values (%L, tests.place_id('demo-kent-parki')) $$, :'u2'),
  '42501', null, 'başkası adına favori eklenemez');
select throws_ok($$ insert into public.favorites (user_id, place_id) values (auth.uid(), tests.place_id('demo-ocakbasi')) $$,
  '42501', null, 'yayında olmayan mekan favorilenemez');

-- Yorumlar
select lives_ok($$ insert into public.reviews (place_id, user_id, rating, body, locale)
  values (tests.place_id('demo-kent-parki'), auth.uid(), 4, 'Çocuklarla gitmek için çok güzel bir park.', 'tr') $$, 'kullanıcı yorum yapar');
select is((select status::text from public.reviews where user_id = auth.uid()), 'published', 'temiz yorum hemen yayınlanır');
select throws_ok($$ insert into public.reviews (place_id, user_id, rating, body, locale)
  values (tests.place_id('demo-kent-parki'), auth.uid(), 5, 'İkinci yorum denemesi yapıyorum.', 'tr') $$,
  '23505', null, 'aynı mekana ikinci yorum yapılamaz');
select lives_ok($$ insert into public.reviews (place_id, user_id, rating, body, locale)
  values (tests.place_id('demo-kent-muzesi'), auth.uid(), 5, 'Detaylar için www.ornek-spam.com adresine bakın', 'tr') $$, 'linkli yorum kabul edilir');
select is((select status::text from public.reviews where user_id = auth.uid() and place_id = tests.place_id('demo-kent-muzesi')),
  'pending', 'linkli yorum otomatik olarak onaya düşer');
select throws_ok($$ update public.reviews set status = 'published' where user_id = auth.uid() $$,
  '42501', null, 'kullanıcı yorum durumunu değiştiremez');

select tests.as_postgres();
select is((select rating_count from public.places where slug = 'demo-kent-parki'), 1, 'puan sayısı güncellenir');
select tests.authenticate_as(:'u1');

-- Yetki yükseltme denemeleri
select throws_ok(format($$ insert into public.user_roles (user_id, role_key) values (%L, 'admin') $$, :'u1'),
  '42501', null, 'kullanıcı kendine rol veremez');
select throws_ok(format($$ select public.admin_set_role(%L, 'admin', true) $$, :'u1'),
  '42501', null, 'kullanıcı admin RPC çağıramaz');

-- Başkasının verisi
select tests.authenticate_as(:'u2');
select is((select count(*)::int from public.favorites), 0, 'başkasının favorileri görünmez');
select is((select count(*)::int from public.reviews where status = 'pending'), 0, 'başkasının bekleyen yorumu görünmez');

select * from finish();
rollback;
