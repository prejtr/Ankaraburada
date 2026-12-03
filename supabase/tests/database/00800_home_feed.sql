begin;
select plan(14);

-- Yardımcı: akıştaki bölüm anahtarları (sırayla)
create function pg_temp.feed_keys(p_locale text default 'tr') returns text[] language sql as $$
  select array_agg(s ->> 'key' order by o) from jsonb_array_elements(public.get_home_feed(p_locale)) with ordinality as x(s, o)
$$;
create function pg_temp.section(p_key text, p_locale text default 'tr') returns jsonb language sql as $$
  select s from jsonb_array_elements(public.get_home_feed(p_locale)) s where s ->> 'key' = p_key
$$;

select tests.as_anon();

select is(pg_temp.feed_keys(),
  array['search', 'categories', 'featured', 'today', 'weekend', 'upcoming_events', 'sponsored', 'popular', 'newly_added'],
  'misafir ana sayfa bölümlerini sırasıyla alır; aktif reklam yoksa ad_slot dönmez');

select ok(not (public.get_home_feed('tr')::text like '%demo-ocakbasi%'), 'taslak mekan hiçbir bölümde görünmez');

select is((pg_temp.section('featured', 'en') ->> 'title'), 'Demo: Featured', 'küratör listesi başlığı dile göre gelir');
select is((select array_agg(i ->> 'slug') from jsonb_array_elements(pg_temp.section('featured') -> 'items') i),
  array['demo-kent-muzesi', 'demo-kahve-evi', 'demo-kent-parki'], 'küratör listesi sırası korunur');

select ok((pg_temp.section('sponsored') -> 'items' -> 0 ->> 'sponsorship_id') is not null, 'sponsorlu kart sponsorluk kimliğini taşır');
select is((pg_temp.section('upcoming_events') ->> 'item_type'), 'event', 'etkinlik bölümü etkinlik kartı döndürür');

select is(pg_temp.feed_keys('xx'), pg_temp.feed_keys('tr'), 'bilinmeyen dil Türkçeye düşer');

-- place_cards
select is((select array_agg(slug) from public.place_cards(array[tests.place_id('demo-kahve-evi'), tests.place_id('demo-ocakbasi'), tests.place_id('demo-kent-muzesi')])),
  array['demo-kahve-evi', 'demo-kent-muzesi'], 'place_cards sırayı korur ve taslağı eler');
select is((select count(*)::int from public.place_cards(array_fill(tests.place_id('demo-kahve-evi'), array[101]))), 0,
  'place_cards en fazla 100 kimlik kabul eder');

-- Kapak fotoğrafı: yalnızca onaylı olan döner
select tests.as_postgres();
insert into public.place_photos (place_id, source, storage_path, status, blurhash)
values (tests.place_id('demo-kent-muzesi'), 'editorial', 'places/demo/cover.jpg', 'approved', 'LKO2?U%2Tw=w]~RBVZRi};RPxuwH');
update public.places set cover_photo_id = (select id from public.place_photos where storage_path = 'places/demo/cover.jpg')
where slug = 'demo-kent-muzesi';
select tests.as_anon();
select is((select cover_path from public.search_places(p_query => 'kent muzesi')), 'places/demo/cover.jpg', 'onaylı kapak fotoğrafı yolu döner');
select tests.as_postgres();
update public.place_photos set status = 'rejected' where storage_path = 'places/demo/cover.jpg';
select tests.as_anon();
select is((select cover_path from public.search_places(p_query => 'kent muzesi')), null, 'onayı kaldırılan kapak fotoğrafı gösterilmez');

-- Görünürlük süresi dolan liste, süresi dolan sponsorluk ve kapatılan bölüm akıştan düşer
select tests.as_postgres();
update public.curated_lists set visible_until = now() - interval '1 minute' where slug = 'demo-one-cikanlar';
update public.sponsored_places set ends_at = now() - interval '1 second', starts_at = now() - interval '2 days';
update public.home_sections set is_enabled = false where key = 'popular';
select tests.as_anon();
select ok(not ('featured' = any (pg_temp.feed_keys())), 'görünürlüğü biten küratör listesi gösterilmez');
select ok(not ('sponsored' = any (pg_temp.feed_keys())), 'süresi dolan sponsorluk gösterilmez');
select ok(not ('popular' = any (pg_temp.feed_keys())), 'kapatılan bölüm gösterilmez');

select * from finish();
rollback;
