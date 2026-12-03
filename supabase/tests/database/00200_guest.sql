begin;
select plan(9);

select tests.as_anon();

select is((select count(*)::int from public.places), 5, 'misafir yalnızca yayındaki 5 demo mekanı görür');
select is((select count(*)::int from public.places where status <> 'published'), 0, 'misafir taslak mekan göremez');
select ok((select count(*) from public.categories) = 16, 'misafir kategorileri görür');
select is((select count(*)::int from public.payments), 0, 'misafir ödemeleri göremez');
select is((select count(*)::int from public.user_roles), 0, 'misafir rolleri göremez');

select throws_ok(
  $$ insert into public.favorites (user_id, place_id) values (gen_random_uuid(), tests.place_id('demo-kent-parki')) $$,
  '42501', null, 'misafir favori ekleyemez');
select throws_ok(
  $$ insert into public.reviews (place_id, user_id, rating, body, locale)
     values (tests.place_id('demo-kent-parki'), gen_random_uuid(), 5, 'Misafir yorumu denemesi', 'tr') $$,
  '42501', null, 'misafir yorum yapamaz');
select throws_ok(
  $$ insert into public.categories (slug) values ('hack') $$,
  '42501', null, 'misafir kategori ekleyemez');
select ok((select count(*) from public.search_places(p_locale => 'tr')) = 5, 'misafir arama yapabilir');

select * from finish();
rollback;
