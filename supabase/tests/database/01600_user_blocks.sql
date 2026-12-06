-- Aşama 12: kullanıcı engelleme (App Store 1.2). Engellenen kişinin yorumları engelleyene
-- gösterilmez; engel listesi yalnızca sahibine açıktır; kimlikler istemciye sızmaz.
begin;
select plan(11);

select tests.as_postgres();
select tests.create_user('engelleyen@example.com') as me \gset
select tests.create_user('trol@example.com') as troll \gset
select tests.create_user('ucuncu@example.com') as other \gset
update public.profiles set display_name = 'Trol' where id = :'troll';
insert into public.reviews (place_id, user_id, rating, body, locale, status)
values (tests.place_id('demo-kent-muzesi'), :'troll', 1, 'Kötü niyetli bir yorum metni.', 'tr', 'published')
returning id as troll_review \gset
insert into public.reviews (place_id, user_id, rating, body, locale, status)
values (tests.place_id('demo-kent-muzesi'), :'me', 5, 'Kendi yorumum, güzel bir yer.', 'tr', 'published')
returning id as my_review \gset

select tests.authenticate_as(:'me');
select ok(public.get_place_detail('demo-kent-muzesi')->'reviews' @> jsonb_build_array(jsonb_build_object('id', :'troll_review')),
  'engellemeden önce yorum görünür');
select lives_ok(format($$ select public.block_review_author(%L) $$, :'troll_review'), 'yorum sahibi engellenebilir');
select lives_ok(format($$ select public.block_review_author(%L) $$, :'troll_review'), 'tekrar engellemek hata vermez');
select ok(not (public.get_place_detail('demo-kent-muzesi')->'reviews' @> jsonb_build_array(jsonb_build_object('id', :'troll_review'))),
  'engellenen kişinin yorumu gizlenir');
select is((select display_name from public.get_my_blocks()), 'Trol', 'engel listesinde görünen ad var');
select throws_ok(format($$ select public.block_review_author(%L) $$, :'my_review'), '22023', null, 'kendini engelleyemez');

select tests.authenticate_as(:'other');
select ok(public.get_place_detail('demo-kent-muzesi')->'reviews' @> jsonb_build_array(jsonb_build_object('id', :'troll_review')),
  'başka kullanıcılar yorumu görmeye devam eder');
select is((select count(*)::int from public.user_blocks), 0, 'başkasının engel listesi okunamaz');
select is((select count(*)::int from public.get_my_blocks()), 0, 'get_my_blocks yalnızca kendi listesini döner');

select tests.authenticate_as(:'me');
select lives_ok(format($$ select public.unblock_user(%L) $$, :'troll'), 'engel kaldırılabilir');
select ok(public.get_place_detail('demo-kent-muzesi')->'reviews' @> jsonb_build_array(jsonb_build_object('id', :'troll_review')),
  'engel kalkınca yorum yeniden görünür');

select * from finish();
rollback;
