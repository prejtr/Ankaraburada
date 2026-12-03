begin;
select plan(12);

select tests.as_postgres();
select tests.create_user('kullanici@test.local') as u \gset
select tests.create_user('moderator@test.local', array['moderator']) as m \gset
select tests.create_user('admin@test.local', array['admin']) as a \gset

select tests.authenticate_as(:'u');
insert into public.reviews (place_id, user_id, rating, body, locale)
  values (tests.place_id('demo-kent-parki'), auth.uid(), 1, 'Bu yorum moderasyon testi içindir.', 'tr');
select id as review_id from public.reviews where user_id = auth.uid() \gset
insert into public.reports (reporter_id, target_type, target_id, reason) values (auth.uid(), 'review', :'review_id', 'spam');

-- Kullanıcı moderasyon yapamaz
select throws_ok(format($$ select public.moderate_review(%L, 'hidden', 'deneme') $$, :'review_id'), '42501', null, 'kullanıcı yorum gizleyemez');

-- Moderatör yorum gizler, log düşer, puan güncellenir
select tests.authenticate_as(:'m');
select lives_ok(format($$ select public.moderate_review(%L, 'hidden', 'Hakaret içeriyor') $$, :'review_id'), 'moderatör yorumu gizler');
select is((select count(*)::int from public.moderation_logs where target_id = :'review_id' and action = 'review.hidden'), 1, 'moderasyon loglanır');
select tests.as_postgres();
select is((select rating_count from public.places where slug = 'demo-kent-parki'), 0, 'gizlenen yorum puana sayılmaz');

-- Kullanıcı düzenleyerek gizlenmiş yorumu geri açamaz
select tests.authenticate_as(:'u');
update public.reviews set body = 'Yorumu düzenledim, artık uygun.' where id = :'review_id';
select tests.as_postgres();
select is((select status::text from public.reviews where id = :'review_id'), 'hidden', 'düzenleme moderasyon kararını geri almaz');

-- Şikayet işleme
select tests.authenticate_as(:'m');
select lives_ok(format($$ select public.handle_report(id, 'resolved', 'Yorum gizlendi') from public.reports where target_id = %L $$, :'review_id'), 'moderatör şikayeti çözer');

-- Admin moderatörün iznini kısıtlar
select tests.authenticate_as(:'a');
select lives_ok(format($$ select public.admin_set_permission_override(%L, 'reviews.moderate', false) $$, :'m'), 'admin moderatör iznini kaldırır');
select tests.authenticate_as(:'m');
select throws_ok(format($$ select public.moderate_review(%L, 'published', null) $$, :'review_id'), '42501', null, 'izni kaldırılan moderatör yorum denetleyemez');

-- Moderatör admin-only işlemleri yapamaz
select throws_ok($$ insert into public.categories (slug) values ('mod-kategori') $$, '42501', null, 'moderatör kategori ekleyemez');
select throws_ok(format($$ select public.moderate_ban_user(%L, 'deneme') $$, :'a'), '42501', null, 'moderatör admini yasaklayamaz');

-- Yasaklı kullanıcı yorum yapamaz
select lives_ok(format($$ select public.moderate_ban_user(%L, 'Spam') $$, :'u'), 'moderatör kullanıcıyı yasaklar');
select tests.authenticate_as(:'u');
select throws_ok($$ insert into public.reviews (place_id, user_id, rating, body, locale)
  values (tests.place_id('demo-kent-muzesi'), auth.uid(), 5, 'Yasaklıyken yorum denemesi.', 'tr') $$, '42501', null, 'yasaklı kullanıcı yorum yapamaz');

select * from finish();
rollback;
