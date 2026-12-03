begin;
select plan(9);

select tests.as_anon();

-- Türkçe karakter duyarsız arama
select is((select name from public.search_places(p_query => 'KAHVE EVİ')), 'Demo Kahve Evi', 'büyük harf/Türkçe karakter ile arama');
select is((select name from public.search_places(p_query => 'muzesi')), 'Demo Kent Müzesi', 'ü yerine u ile arama');

-- Çeviri geri düşmesi
select is((select name from public.search_places(p_query => 'kahve', p_locale => 'en')), 'Demo Kahve Evi', 'İngilizce yoksa Türkçe ada düşer');
select is((select translation_status::text from public.search_places(p_query => 'kahve', p_locale => 'en')), 'missing', 'eksik çeviri işaretlenir');
select is((select name from public.search_places(p_query => 'park', p_locale => 'en') limit 1), 'Demo City Park', 'İngilizce çeviri kullanılır');

-- Sanal kategori
select is((select count(*)::int from public.search_places(p_category => (select id from public.categories where slug = 'cocuklarla'))), 2, 'Çocuklarla sanal kategorisi etiketten süzülür');

-- Çalışma saatleri (Türkiye UTC+3). 2026-12-07 Pazartesi.
select is(public.is_place_open(tests.place_id('demo-kent-muzesi'), '2026-12-07 10:00+03'), false, 'müze pazartesi kapalı');
select is(public.is_place_open(tests.place_id('demo-kahve-evi'), '2026-12-13 01:30+03'), true, 'cumartesi gecesi 02:00 a kadar açık (taşma)');
select is(public.is_place_open(tests.place_id('demo-orman-kampi'), now()), null, 'saat bilgisi yoksa bilinmiyor');

select * from finish();
rollback;
