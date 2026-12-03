-- =============================================================================
-- Ankara Burada · 0013 · Referans veriler (canlı ortamda da gereklidir)
-- Diller, roller, izinler, Ankara'nın 25 ilçesi, kategoriler, olanaklar, etiketler,
-- kategoriye özel alanlar, reklam yerleşimleri, ana sayfa bölümleri, ücretsiz paket.
-- Hepsi sonradan admin panelinden düzenlenebilir.
-- =============================================================================

insert into public.locales (code, name, is_default, sort_order) values
  ('tr', 'Türkçe', true, 0),
  ('en', 'English', false, 1);

-- -----------------------------------------------------------------------------
-- Roller ve izinler
-- -----------------------------------------------------------------------------
insert into public.roles (key, description) values
  ('user', 'Kayıtlı kullanıcı'),
  ('business', 'İşletme hesabı sahibi/üyesi'),
  ('moderator', 'İçerik moderatörü (izinleri admin tarafından sınırlandırılabilir)'),
  ('admin', 'Tam yetkili yönetici');

insert into public.permissions (key, description, admin_only) values
  ('places.manage',          'Mekan oluşturma ve düzenleme', false),
  ('events.manage',          'Etkinlik yönetimi', false),
  ('curation.manage',        'Ana sayfa ve küratör listeleri', false),
  ('reviews.moderate',       'Yorum denetimi', false),
  ('photos.moderate',        'Fotoğraf denetimi', false),
  ('reports.handle',         'Şikayetleri işleme', false),
  ('suggestions.review',     'Mekan önerilerini değerlendirme', false),
  ('edit_requests.review',   'İşletme düzenleme taleplerini değerlendirme', false),
  ('claims.review',          'Sahiplik başvurularını değerlendirme', false),
  ('campaigns.moderate',     'Kampanya onayı', false),
  ('users.ban',              'Kullanıcı yasaklama (yalnızca sıradan kullanıcılar)', false),
  ('businesses.manage',      'İşletme hesaplarını yönetme', true),
  ('taxonomy.manage',        'Kategori, ilçe, olanak ve özel alan yönetimi', true),
  ('ads.manage',             'Reklam ve sponsorluk yönetimi', true),
  ('billing.manage',         'Paket, abonelik ve ödeme yönetimi', true),
  ('roles.manage',           'Rol ve izin yönetimi', true);

-- Moderatörün varsayılan izinleri (admin kişi bazında kısabilir/genişletebilir)
insert into public.role_permissions (role_key, permission_key) values
  ('moderator', 'reviews.moderate'),
  ('moderator', 'photos.moderate'),
  ('moderator', 'reports.handle'),
  ('moderator', 'suggestions.review'),
  ('moderator', 'edit_requests.review'),
  ('moderator', 'campaigns.moderate'),
  ('moderator', 'users.ban'),
  ('moderator', 'places.manage'),
  ('moderator', 'events.manage');

-- -----------------------------------------------------------------------------
-- Ankara'nın 25 ilçesi (alfabetik). Merkez koordinatları ve sınırlar admin
-- panelinden eklenecek; burada uydurma koordinat girilmemiştir.
-- -----------------------------------------------------------------------------
with d(slug, name, sort) as (values
  ('akyurt', 'Akyurt', 1), ('altindag', 'Altındağ', 2), ('ayas', 'Ayaş', 3),
  ('bala', 'Bala', 4), ('beypazari', 'Beypazarı', 5), ('camlidere', 'Çamlıdere', 6),
  ('cankaya', 'Çankaya', 7), ('cubuk', 'Çubuk', 8), ('elmadag', 'Elmadağ', 9),
  ('etimesgut', 'Etimesgut', 10), ('evren', 'Evren', 11), ('golbasi', 'Gölbaşı', 12),
  ('gudul', 'Güdül', 13), ('haymana', 'Haymana', 14), ('kahramankazan', 'Kahramankazan', 15),
  ('kalecik', 'Kalecik', 16), ('kecioren', 'Keçiören', 17), ('kizilcahamam', 'Kızılcahamam', 18),
  ('mamak', 'Mamak', 19), ('nallihan', 'Nallıhan', 20), ('polatli', 'Polatlı', 21),
  ('pursaklar', 'Pursaklar', 22), ('sincan', 'Sincan', 23), ('sereflikochisar', 'Şereflikoçhisar', 24),
  ('yenimahalle', 'Yenimahalle', 25)
), ins as (
  insert into public.districts (slug, sort_order)
  select slug, sort from d
  returning id, slug
)
insert into public.district_translations (district_id, locale, name)
select ins.id, l.locale, d.name
from ins join d using (slug)
cross join (values ('tr'), ('en')) as l(locale);

-- -----------------------------------------------------------------------------
-- Kategoriler (ikon adları Lucide/Phosphor ile uyumlu)
-- -----------------------------------------------------------------------------
with c(slug, icon, color, sort, tr_name, en_name, filter) as (values
  ('gezilecek-yerler',   'compass',        '#B5584A', 1,  'Gezilecek Yerler',                    'Places to Visit',            null::jsonb),
  ('tarihi-yerler',      'landmark',       '#7D3830', 2,  'Tarihi Yerler',                       'Historic Sites',             null),
  ('muzeler',            'building-2',     '#2E406B', 3,  'Müzeler',                             'Museums',                    null),
  ('parklar-bahceler',   'trees',          '#2F7D5B', 4,  'Parklar ve Bahçeler',                 'Parks & Gardens',            null),
  ('piknik-alanlari',    'sandwich',       '#5E8C3A', 5,  'Piknik Alanları',                     'Picnic Areas',               null),
  ('mesire-alanlari',    'tent-tree',      '#4C7A3F', 6,  'Mesire Alanları',                     'Recreation Areas',           null),
  ('kamp-alanlari',      'tent',           '#73511A', 7,  'Kamp Alanları',                       'Campsites',                  null),
  ('goller-doga',        'waves',          '#2E6CA8', 8,  'Göller ve Doğal Güzellikler',         'Lakes & Nature',             null),
  ('kafeler',            'coffee',         '#986C22', 9,  'Kafeler',                             'Cafés',                      null),
  ('restoranlar',        'utensils',       '#B8372B', 10, 'Restoranlar',                         'Restaurants',                null),
  ('alisveris-merkezleri','shopping-bag',  '#4F618D', 11, 'Alışveriş Merkezleri',                'Shopping Malls',             null),
  ('eglence',            'party-popper',   '#C97464', 12, 'Eğlence Mekanları',                   'Entertainment',              null),
  ('cocuklarla',         'baby',           '#D9A441', 13, 'Çocuklarla Yapılabilecek Aktiviteler', 'Things to Do with Kids',    '{"tag": "cocuklarla"}'::jsonb),
  ('ucretsiz',           'badge-check',    '#2F7D5B', 14, 'Ücretsiz Gezilecek Yerler',           'Free Places to Visit',       '{"is_free": true}'::jsonb),
  ('etkinlikler',        'calendar-days',  '#9A463A', 15, 'Etkinlikler ve Festivaller',          'Events & Festivals',         null),
  ('spor-aktivite',      'bike',           '#223155', 16, 'Spor ve Aktivite Alanları',           'Sports & Activities',        null)
), ins as (
  insert into public.categories (slug, icon, color, sort_order, virtual_filter)
  select slug, icon, color, sort, filter from c
  returning id, slug
)
insert into public.category_translations (category_id, locale, name)
select ins.id, 'tr', c.tr_name from ins join c using (slug)
union all
select ins.id, 'en', c.en_name from ins join c using (slug);

-- -----------------------------------------------------------------------------
-- Olanaklar
-- -----------------------------------------------------------------------------
with a(key, icon, sort, tr_name, en_name) as (values
  ('parking',            'square-parking', 1,  'Otopark',                   'Parking'),
  ('toilet',             'toilet',         2,  'Tuvalet',                   'Toilets'),
  ('drinking_water',     'droplet',        3,  'İçme suyu',                 'Drinking water'),
  ('wheelchair_access',  'accessibility',  4,  'Engelli erişimi',           'Wheelchair accessible'),
  ('wifi',               'wifi',           5,  'Wi-Fi',                     'Wi-Fi'),
  ('baby_changing',      'baby',           6,  'Bebek bakım odası',         'Baby changing room'),
  ('prayer_room',        'moon',           7,  'Mescit',                    'Prayer room'),
  ('food_service',       'utensils',       8,  'Yeme-içme',                 'Food & drinks'),
  ('playground',         'blocks',         9,  'Çocuk oyun alanı',          'Playground'),
  ('pet_friendly',       'dog',            10, 'Evcil hayvan dostu',        'Pet friendly'),
  ('public_transport',   'bus',            11, 'Toplu taşımayla ulaşım',    'Public transport access'),
  ('outdoor_seating',    'armchair',       12, 'Açık oturma alanı',         'Outdoor seating')
), ins as (
  insert into public.amenities (key, icon, sort_order) select key, icon, sort from a returning id, key
)
insert into public.amenity_translations (amenity_id, locale, name)
select ins.id, 'tr', a.tr_name from ins join a using (key)
union all
select ins.id, 'en', a.en_name from ins join a using (key);

-- -----------------------------------------------------------------------------
-- Etiketler
-- -----------------------------------------------------------------------------
with t(key, sort, tr_name, en_name) as (values
  ('cocuklarla',   1, 'Çocuklarla',      'Kid friendly'),
  ('manzarali',    2, 'Manzaralı',       'Scenic view'),
  ('romantik',     3, 'Romantik',        'Romantic'),
  ('kapali-alan',  4, 'Kapalı alan',     'Indoor'),
  ('gece-acik',    5, 'Gece açık',       'Open late'),
  ('hafta-sonu',   6, 'Hafta sonu için', 'Weekend pick')
), ins as (
  insert into public.tags (key, sort_order) select key, sort from t returning id, key
)
insert into public.tag_translations (tag_id, locale, name)
select ins.id, 'tr', t.tr_name from ins join t using (key)
union all
select ins.id, 'en', t.en_name from ins join t using (key);

-- -----------------------------------------------------------------------------
-- Kategoriye özel alanlar
-- -----------------------------------------------------------------------------
with f(cat, key, type, opts, minv, maxv, filterable, sort, tr_label, en_label) as (values
  ('piknik-alanlari', 'bbq_allowed',        'boolean', null::text[], null::numeric, null::numeric, true,  1, 'Mangal izni',              'BBQ allowed'),
  ('piknik-alanlari', 'picnic_tables',      'boolean', null, null, null, true,  2, 'Piknik masası',            'Picnic tables'),
  ('piknik-alanlari', 'entry_vehicle_fee',  'boolean', null, null, null, false, 3, 'Araç giriş ücreti var',     'Vehicle entry fee'),
  ('mesire-alanlari', 'bbq_allowed',        'boolean', null, null, null, true,  1, 'Mangal izni',              'BBQ allowed'),
  ('mesire-alanlari', 'walking_trail',      'boolean', null, null, null, true,  2, 'Yürüyüş parkuru',          'Walking trail'),
  ('kamp-alanlari',   'tent_allowed',       'boolean', null, null, null, true,  1, 'Çadır',                    'Tents'),
  ('kamp-alanlari',   'caravan_allowed',    'boolean', null, null, null, true,  2, 'Karavan',                  'Caravans'),
  ('kamp-alanlari',   'electricity',        'boolean', null, null, null, true,  3, 'Elektrik',                 'Electricity'),
  ('kamp-alanlari',   'shower',             'boolean', null, null, null, false, 4, 'Duş',                      'Showers'),
  ('muzeler',         'museum_card_valid',  'boolean', null, null, null, true,  1, 'Müzekart geçerli',         'Museum Card accepted'),
  ('muzeler',         'guided_tour',        'boolean', null, null, null, false, 2, 'Rehberli tur',             'Guided tours'),
  ('muzeler',         'audio_guide',        'boolean', null, null, null, false, 3, 'Sesli rehber',             'Audio guide'),
  ('muzeler',         'photography',        'enum',    array['allowed', 'no_flash', 'forbidden'], null, null, false, 4, 'Fotoğraf çekimi', 'Photography'),
  ('goller-doga',     'swimming_allowed',   'boolean', null, null, null, true,  1, 'Yüzme izni',               'Swimming allowed'),
  ('goller-doga',     'fishing_allowed',    'boolean', null, null, null, true,  2, 'Balık tutma izni',         'Fishing allowed'),
  ('restoranlar',     'price_level',        'integer', null, 1, 4,  true,  1, 'Fiyat seviyesi (1–4)',     'Price level (1–4)'),
  ('restoranlar',     'reservation',        'boolean', null, null, null, false, 2, 'Rezervasyon',              'Reservations'),
  ('restoranlar',     'cuisine',            'text',    null, null, null, false, 3, 'Mutfak',                   'Cuisine'),
  ('kafeler',         'price_level',        'integer', null, 1, 4,  true,  1, 'Fiyat seviyesi (1–4)',     'Price level (1–4)'),
  ('kafeler',         'work_friendly',      'boolean', null, null, null, true,  2, 'Çalışmaya uygun',          'Laptop friendly'),
  ('spor-aktivite',   'activity_type',      'enum',    array['walking', 'cycling', 'running', 'climbing', 'water_sports', 'winter_sports', 'other'], null, null, true, 1, 'Aktivite türü', 'Activity type')
), ins as (
  insert into public.attribute_definitions (category_id, key, type, enum_options, min_value, max_value, is_filterable, sort_order)
  select c.id, f.key, f.type::public.attribute_type, f.opts, f.minv, f.maxv, f.filterable, f.sort
  from f join public.categories c on c.slug = f.cat
  returning id, category_id, key
)
insert into public.attribute_definition_translations (attribute_id, locale, label)
select ins.id, l.locale, case l.locale when 'tr' then f.tr_label else f.en_label end
from ins
join public.categories c on c.id = ins.category_id
join f on f.cat = c.slug and f.key = ins.key
cross join (values ('tr'), ('en')) as l(locale);

-- -----------------------------------------------------------------------------
-- Reklam yerleşimleri ve ana sayfa bölümleri
-- -----------------------------------------------------------------------------
insert into public.ad_placements (key, description, format, max_active, inline_every) values
  ('home_hero',     'Ana sayfa üst büyük alan',          'hero',   3, null),
  ('home_feed',     'Ana sayfa bölümler arası',          'banner', 5, null),
  ('category_top',  'Kategori listesi üstü',             'banner', 5, null),
  ('list_inline',   'Liste içi (her N kartta bir)',      'card',   10, 8),
  ('event_list',    'Etkinlik listesi içi',              'card',   5, 6);

insert into public.home_sections (key, kind, sort_order, item_limit, ad_placement_key) values
  ('search',          'search',          1,  1,  null),
  ('categories',      'categories',      2,  16, null),
  ('featured',        'featured',        3,  6,  null),
  ('today',           'today',           4,  10, null),
  ('ad_top',          'ad_slot',         5,  1,  'home_feed'),
  ('weekend',         'weekend',         6,  10, null),
  ('upcoming_events', 'upcoming_events', 7,  10, null),
  ('sponsored',       'sponsored',       8,  3,  null),
  ('popular',         'popular',         9,  10, null),
  ('newly_added',     'newly_added',     10, 10, null);

-- -----------------------------------------------------------------------------
-- Ücretsiz paket. Ücretli paketlerin fiyat ve özellikleri işletme kararıdır;
-- admin panelinden tanımlanacak (burada uydurma fiyat yoktur).
-- -----------------------------------------------------------------------------
with p as (
  insert into public.subscription_plans (code, price, billing_interval, features, sort_order)
  values ('free', 0, 'month',
    '{"max_photos": 5, "campaigns_per_month": 0, "analytics": false, "review_replies": true, "priority_listing": false}', 0)
  returning id
)
insert into public.subscription_plan_translations (plan_id, locale, name, description)
select p.id, 'tr', 'Ücretsiz', 'Mekanınızı sahiplenin, temel bilgileri güncel tutun ve yorumlara yanıt verin.' from p
union all
select p.id, 'en', 'Free', 'Claim your place, keep basic info up to date and reply to reviews.' from p;
