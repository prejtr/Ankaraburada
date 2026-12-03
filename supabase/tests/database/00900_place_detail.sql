begin;
select plan(15);

select tests.create_user('yorumcu@example.com') as u1 \gset
select tests.create_user('bekleyen@example.com') as u2 \gset

-- Yorumlar: biri yayında, biri moderasyonda
select tests.as_postgres();
insert into public.reviews (place_id, user_id, rating, body, locale, status) values
  (tests.place_id('demo-kent-muzesi'), :'u1', 5, 'Demo yorum: çok güzel bir yer.', 'tr', 'published'),
  (tests.place_id('demo-kent-muzesi'), :'u2', 1, 'Demo yorum: moderasyonda bekliyor.', 'tr', 'published');
-- Otomatik filtre temiz yorumu yayımlar; moderatör kararını simüle etmek için durumu sonradan değiştir.
update public.reviews set status = 'pending' where user_id = :'u2';
insert into public.place_photos (place_id, source, storage_path, status) values
  (tests.place_id('demo-kent-muzesi'), 'user', 'places/demo/onaysiz.jpg', 'pending'),
  (tests.place_id('demo-kent-muzesi'), 'editorial', 'places/demo/onayli.jpg', 'approved');

select tests.as_anon();

select is(public.get_place_detail('demo-ocakbasi'), null, 'taslak mekanın detayı dönmez');
select is(public.get_place_detail('olmayan-mekan'), null, 'olmayan mekan için null döner');

select is(public.get_place_detail('demo-kent-muzesi', 'en') ->> 'name', 'Demo City Museum', 'İngilizce ad gelir');
select is(public.get_place_detail('demo-kahve-evi', 'en') ->> 'translation_status', 'missing', 'çeviri yoksa missing işaretlenir');
select is(public.get_place_detail('demo-kahve-evi', 'en') ->> 'name', 'Demo Kahve Evi', 'çeviri yoksa Türkçeye düşer');
select is(public.get_place_detail('demo-kent-muzesi', 'xx') ->> 'name', 'Demo Kent Müzesi', 'bilinmeyen dil Türkçeye düşer');

select is(jsonb_array_length(public.get_place_detail('demo-kent-muzesi') -> 'hours'), 6, 'çalışma saatleri gelir (pazartesi kapalı)');
select is((select array_agg(x ->> 'label') from jsonb_array_elements(public.get_place_detail('demo-kent-muzesi') -> 'prices') x),
  array['Tam', 'Öğrenci'], 'fiyatlar sıralı ve Türkçe etiketli');
select is(public.get_place_detail('demo-kent-muzesi') -> 'attributes' -> 0 ->> 'label', 'Müzekart geçerli', 'özellik etiketi dile göre gelir');

select is((select array_agg(x ->> 'path') from jsonb_array_elements(public.get_place_detail('demo-kent-muzesi') -> 'photos') x),
  array['places/demo/onayli.jpg'], 'yalnızca onaylı fotoğraflar gelir');

select is(jsonb_array_length(public.get_place_detail('demo-kent-muzesi') -> 'reviews'), 1, 'yalnızca yayımlanmış yorumlar gelir');
select is(public.get_place_detail('demo-kent-muzesi') -> 'reviews' -> 0 ->> 'author', 'yorumcu', 'yorum sahibinin görünen adı gelir');

-- Bekleyen yorumun sahibi bile detayda kendi bekleyen yorumunu görmez (herkese açık görünüm)
select tests.authenticate_as(:'u2');
select is(jsonb_array_length(public.get_place_detail('demo-kent-muzesi') -> 'reviews'), 1, 'bekleyen yorum sahibine de detayda gösterilmez');

-- Etkinlikler
select tests.as_anon();
select is(public.get_event_detail('demo-acik-hava-konseri') ->> 'place_slug', 'demo-kent-parki', 'etkinlik mekanına bağlanır');
select is(jsonb_array_length(public.get_upcoming_events(p_free_only => true)), 1, 'ücretsiz yaklaşan etkinlik listelenir');

select * from finish();
rollback;
