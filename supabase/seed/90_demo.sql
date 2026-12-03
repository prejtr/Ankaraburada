-- =============================================================================
-- DEMO VERİLER — YALNIZCA YEREL GELİŞTİRME İÇİN
-- Bu dosya `supabase db reset` ile yerelde yüklenir; canlı ortama ASLA yüklenmez.
-- Tüm mekanlar KURGUSALDIR (gerçek işletme değildir), is_demo = true ve
-- source_type = 'demo' olarak işaretlidir; uygulamada "Demo içerik" rozetiyle görünür.
-- =============================================================================

do $$
declare
  v_cat_muze uuid := (select id from public.categories where slug = 'muzeler');
  v_cat_park uuid := (select id from public.categories where slug = 'parklar-bahceler');
  v_cat_piknik uuid := (select id from public.categories where slug = 'piknik-alanlari');
  v_cat_kafe uuid := (select id from public.categories where slug = 'kafeler');
  v_cat_rest uuid := (select id from public.categories where slug = 'restoranlar');
  v_cat_kamp uuid := (select id from public.categories where slug = 'kamp-alanlari');
  v_cankaya uuid := (select id from public.districts where slug = 'cankaya');
  v_altindag uuid := (select id from public.districts where slug = 'altindag');
  v_golbasi uuid := (select id from public.districts where slug = 'golbasi');
  v_kizilcahamam uuid := (select id from public.districts where slug = 'kizilcahamam');
  v_tag_kids uuid := (select id from public.tags where key = 'cocuklarla');
  p1 uuid; p2 uuid; p3 uuid; p4 uuid; p5 uuid; p6 uuid;
  pr uuid;
  d int;
begin
  insert into public.places (slug, primary_category_id, district_id, status, location, address, phone, website, is_free, source_type, is_demo)
  values ('demo-kent-muzesi', v_cat_muze, v_altindag, 'published',
          'SRID=4326;POINT(32.8600 39.9400)', 'Demo Mahallesi, Örnek Sokak No:1, Altındağ', '+90 312 000 00 01',
          'https://example.com/demo-kent-muzesi', false, 'demo', true)
  returning id into p1;
  insert into public.place_translations (place_id, locale, name, short_description, description) values
    (p1, 'tr', 'Demo Kent Müzesi', 'Kurgusal örnek müze – demo içerik.', 'Bu kayıt geliştirme amaçlı kurgusal bir örnektir. Gerçek bir müzeyi temsil etmez.'),
    (p1, 'en', 'Demo City Museum', 'Fictional sample museum – demo content.', 'This record is a fictional sample for development. It does not represent a real museum.');
  for d in 2..7 loop
    insert into public.opening_hours (place_id, weekday, opens, closes) values (p1, d, '09:00', '17:30');
  end loop;
  insert into public.place_prices (place_id, amount, sort_order) values (p1, 100, 0) returning id into pr;
  insert into public.place_price_translations (price_id, locale, label) values (pr, 'tr', 'Tam'), (pr, 'en', 'Adult');
  insert into public.place_prices (place_id, amount, sort_order) values (p1, 50, 1) returning id into pr;
  insert into public.place_price_translations (price_id, locale, label) values (pr, 'tr', 'Öğrenci'), (pr, 'en', 'Student');
  insert into public.place_attribute_values (place_id, attribute_id, value)
    select p1, id, 'true'::jsonb from public.attribute_definitions where category_id = v_cat_muze and key = 'museum_card_valid';

  insert into public.places (slug, primary_category_id, district_id, status, location, address, is_free, source_type, is_demo)
  values ('demo-kent-parki', v_cat_park, v_cankaya, 'published',
          'SRID=4326;POINT(32.8540 39.9200)', 'Demo Bulvarı, Çankaya', true, 'demo', true)
  returning id into p2;
  insert into public.place_translations (place_id, locale, name, short_description) values
    (p2, 'tr', 'Demo Kent Parkı', 'Kurgusal örnek park – demo içerik.'),
    (p2, 'en', 'Demo City Park', 'Fictional sample park – demo content.');
  for d in 1..7 loop
    insert into public.opening_hours (place_id, weekday, opens, closes) values (p2, d, '00:00', '24:00');
  end loop;
  insert into public.place_tags (place_id, tag_id) values (p2, v_tag_kids);
  insert into public.place_amenities (place_id, amenity_id)
    select p2, id from public.amenities where key in ('toilet', 'playground', 'drinking_water');

  insert into public.places (slug, primary_category_id, district_id, status, location, address, is_free, source_type, is_demo)
  values ('demo-gol-piknik-alani', v_cat_piknik, v_golbasi, 'published',
          'SRID=4326;POINT(32.8200 39.8000)', 'Demo Göl Yolu, Gölbaşı', true, 'demo', true)
  returning id into p3;
  insert into public.place_translations (place_id, locale, name, short_description) values
    (p3, 'tr', 'Demo Göl Piknik Alanı', 'Kurgusal örnek piknik alanı – demo içerik.'),
    (p3, 'en', 'Demo Lakeside Picnic Area', 'Fictional sample picnic area – demo content.');
  insert into public.place_attribute_values (place_id, attribute_id, value)
    select p3, id, 'true'::jsonb from public.attribute_definitions where category_id = v_cat_piknik and key in ('bbq_allowed', 'picnic_tables');
  insert into public.place_tags (place_id, tag_id) values (p3, v_tag_kids);

  insert into public.places (slug, primary_category_id, district_id, status, location, address, phone, source_type, is_demo)
  values ('demo-kahve-evi', v_cat_kafe, v_cankaya, 'published',
          'SRID=4326;POINT(32.8650 39.9050)', 'Demo Caddesi No:5, Çankaya', '+90 312 000 00 04', 'demo', true)
  returning id into p4;
  insert into public.place_translations (place_id, locale, name, short_description) values
    (p4, 'tr', 'Demo Kahve Evi', 'Kurgusal örnek kafe – demo içerik.');  -- İngilizce çevirisi bilerek eksik (geri düşme testi)
  for d in 1..5 loop
    insert into public.opening_hours (place_id, weekday, opens, closes) values (p4, d, '08:00', '23:00');
  end loop;
  insert into public.opening_hours (place_id, weekday, opens, closes) values (p4, 6, '10:00', '02:00'), (p4, 7, '10:00', '22:00');

  insert into public.places (slug, primary_category_id, district_id, status, location, address, source_type, is_demo)
  values ('demo-ocakbasi', v_cat_rest, v_cankaya, 'draft',
          'SRID=4326;POINT(32.8500 39.9100)', 'Demo Sokak No:9, Çankaya', 'demo', true)
  returning id into p5;
  insert into public.place_translations (place_id, locale, name) values (p5, 'tr', 'Demo Ocakbaşı (taslak)');

  insert into public.places (slug, primary_category_id, district_id, status, location, address, source_type, is_demo)
  values ('demo-orman-kampi', v_cat_kamp, v_kizilcahamam, 'published',
          'SRID=4326;POINT(32.6500 40.4700)', 'Demo Orman Yolu, Kızılcahamam', 'demo', true)
  returning id into p6;
  insert into public.place_translations (place_id, locale, name, short_description) values
    (p6, 'tr', 'Demo Orman Kampı', 'Kurgusal örnek kamp alanı – demo içerik.'),
    (p6, 'en', 'Demo Forest Camp', 'Fictional sample campsite – demo content.');

  insert into public.events (slug, place_id, district_id, starts_at, ends_at, is_free, status, source_type, is_demo)
  values ('demo-acik-hava-konseri', p2, v_cankaya, now() + interval '5 days', now() + interval '5 days 3 hours', true, 'published', 'demo', true);
  insert into public.event_translations (event_id, locale, title, summary)
  select id, 'tr', 'Demo Açık Hava Konseri', 'Kurgusal örnek etkinlik – demo içerik.' from public.events where slug = 'demo-acik-hava-konseri'
  union all
  select id, 'en', 'Demo Open-Air Concert', 'Fictional sample event – demo content.' from public.events where slug = 'demo-acik-hava-konseri';

  insert into public.curated_lists (slug, status, is_demo) values ('demo-hafta-sonu', 'published', true);
  insert into public.curated_list_translations (list_id, locale, title)
  select id, 'tr', 'Demo: Hafta sonu önerileri' from public.curated_lists where slug = 'demo-hafta-sonu'
  union all
  select id, 'en', 'Demo: Weekend picks' from public.curated_lists where slug = 'demo-hafta-sonu';
  insert into public.curated_list_items (list_id, place_id, sort_order)
  select l.id, x.pid, x.ord from public.curated_lists l, (values (p2, 1), (p3, 2), (p6, 3)) as x(pid, ord)
  where l.slug = 'demo-hafta-sonu';

  insert into public.curated_lists (slug, status, is_demo) values ('demo-one-cikanlar', 'published', true);
  insert into public.curated_list_translations (list_id, locale, title)
  select id, 'tr', 'Demo: Öne çıkanlar' from public.curated_lists where slug = 'demo-one-cikanlar'
  union all
  select id, 'en', 'Demo: Featured' from public.curated_lists where slug = 'demo-one-cikanlar';
  insert into public.curated_list_items (list_id, place_id, sort_order)
  select l.id, x.pid, x.ord from public.curated_lists l, (values (p1, 1), (p4, 2), (p2, 3)) as x(pid, ord)
  where l.slug = 'demo-one-cikanlar';

  -- Ana sayfa bölümlerini demo listelere bağla (canlıda admin panelinden yapılır)
  update public.home_sections set curated_list_id = (select id from public.curated_lists where slug = 'demo-one-cikanlar')
  where key = 'featured';
  update public.home_sections set curated_list_id = (select id from public.curated_lists where slug = 'demo-hafta-sonu')
  where key = 'weekend';

  -- Demo sponsorlu yerleşim (ödeme kaydı yok; yalnızca arayüzde "Sponsorlu" etiketini görmek için)
  insert into public.sponsored_places (place_id, scope, starts_at, ends_at, priority, status)
  values (p4, 'home', now() - interval '1 day', now() + interval '365 days', 1, 'active');
end;
$$;
