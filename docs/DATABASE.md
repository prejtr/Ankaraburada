# Veritabanı

Kaynak: `supabase/migrations/` (sıralı SQL). 67 tablo, hepsinde RLS açık.

## ER diyagramı (özet)

```mermaid
erDiagram
  profiles ||--o{ user_roles : has
  roles ||--o{ user_roles : assigned
  roles ||--o{ role_permissions : grants
  permissions ||--o{ role_permissions : in
  profiles ||--o{ user_permission_overrides : has
  profiles ||--|| user_settings : has
  profiles ||--o| user_bans : may_have

  categories ||--o{ category_translations : i18n
  categories ||--o{ attribute_definitions : defines
  districts ||--o{ district_translations : i18n
  amenities ||--o{ amenity_translations : i18n
  tags ||--o{ tag_translations : i18n

  places }o--|| districts : in
  places }o--|| categories : primary
  places ||--o{ place_categories : extra
  places ||--o{ place_tags : tagged
  places ||--o{ place_translations : i18n
  places ||--o{ place_photos : gallery
  places ||--o{ place_attribute_values : attrs
  places ||--o{ place_amenities : has
  places ||--o{ opening_hours : weekly
  places ||--o{ opening_hour_exceptions : holidays
  places ||--o{ place_prices : tickets
  places ||--o{ place_verifications : verified
  places ||--o{ reviews : receives
  places ||--o{ favorites : saved
  places }o--o| business_accounts : owned_by

  reviews ||--o| review_replies : answered
  reviews ||--o{ place_photos : photos

  business_accounts ||--o{ business_members : staff
  business_accounts ||--o{ business_claims : files
  business_accounts ||--o{ place_edit_requests : proposes
  business_accounts ||--o{ business_subscriptions : subscribes
  subscription_plans ||--o{ business_subscriptions : plan
  business_accounts ||--o{ campaigns : publishes
  business_accounts ||--o{ payments : pays

  sponsored_places }o--|| places : promotes
  advertisements }o--|| ad_placements : shown_in
  payments ||--o{ invoices : billed

  events ||--o{ event_translations : i18n
  events }o--o| places : venue
  curated_lists ||--o{ curated_list_items : contains
  home_sections }o--o| curated_lists : shows
```

## Tablo grupları

| Grup           | Tablolar                                                                                                                                                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kimlik & yetki | `profiles`, `user_settings`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_permission_overrides`, `user_bans`                                                                                                                                   |
| Sınıflandırma  | `locales`, `districts`(+tr), `categories`(+tr), `amenities`(+tr), `tags`(+tr), `attribute_definitions`(+tr)                                                                                                                                                       |
| Mekan          | `places`, `place_translations`, `place_categories`, `place_tags`, `place_amenities`, `place_attribute_values`, `opening_hours`, `opening_hour_exceptions`, `place_prices`(+tr), `place_photos`, `place_verifications`, `place_suggestions`, `place_edit_requests` |
| Topluluk       | `reviews`, `review_replies`, `favorites`, `reports`, `blocked_terms`, `notifications`, `push_tokens`, `account_deletion_requests`                                                                                                                                 |
| İçerik         | `events`(+tr), `curated_lists`(+tr, items), `home_sections`, `campaigns`(+tr)                                                                                                                                                                                     |
| İşletme        | `business_accounts`, `business_members`, `business_claims`                                                                                                                                                                                                        |
| Gelir          | `subscription_plans`(+tr), `business_subscriptions`, `plan_requests`, `payments`, `payment_provider_events`, `invoices`, `ad_placements`, `advertisements`(+tr), `sponsored_places`, `ad_events_raw`, `ad_stats_daily`, `place_stats_daily`                       |
| Kayıt          | `audit_logs`, `moderation_logs`                                                                                                                                                                                                                                   |

## Önemli RPC'ler

| Fonksiyon                                                                                                         | Kim                           | Ne yapar                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search_places(...)`                                                                                              | herkes                        | Metin (Türkçe duyarsız), kategori (sanal dahil), ilçe, etiket, ücretsiz, şu an açık, yakınlık; dil geri düşmeli; onaylı kapak fotoğrafı yolunu da döndürür                   |
| `get_home_feed(locale)`                                                                                           | herkes                        | Ana sayfa bölümleri (`home_sections` sırasıyla) tek JSON olarak; boş bölümler dönmez, `ad_slot` Aşama 9'da etkinleşir                                                        |
| `place_cards(ids[], locale)`                                                                                      | herkes                        | Mekan id listesini sırasını koruyarak kart verisine çevirir (en fazla 100)                                                                                                   |
| `get_place_detail(slug, locale)`                                                                                  | herkes                        | Detay ekranı: çeviri, saatler, özel günler, geçerli fiyatlar, olanaklar, özellikler, onaylı fotoğraflar, son 3 yayımlanmış yorum, yaklaşan etkinlikler; yayımda değilse null |
| `get_event_detail(slug, locale)`                                                                                  | herkes                        | Etkinlik detayı (yayımdaki mekana bağlantı)                                                                                                                                  |
| `get_upcoming_events(...)`                                                                                        | herkes                        | Yaklaşan/devam eden etkinlikler; ücretsiz, ilçe, tarih sınırı; sayfalı                                                                                                       |
| `get_my_favorites(locale)`                                                                                        | kullanıcı                     | Kendi favorileri (kart verisi + eklenme zamanı, yeniden eskiye)                                                                                                              |
| `delete_my_account(reason)`                                                                                       | kullanıcı                     | Hesabı kalıcı siler (auth kullanıcısı → profil ve bağlı veriler zincirleme); işletme sahibiyse `ERR_BUSINESS_OWNER`; anonim moderasyon kaydı bırakır                         |
| `is_place_open(place, at)`                                                                                        | herkes                        | Europe/Istanbul saatine göre; gece yarısı taşması ve tatil istisnaları; bilgi yoksa `null`                                                                                   |
| `get_ads`, `get_sponsored_places`                                                                                 | herkes                        | Reklam/sponsorluk sunumu                                                                                                                                                     |
| `create_business_account`                                                                                         | kullanıcı                     | İşletme açar, owner yapar, `business` rolü verir                                                                                                                             |
| `review_claim`, `review_edit_request`, `review_suggestion`                                                        | izinli personel               | Başvuru/talep sonuçlandırma + bildirim + log                                                                                                                                 |
| `moderate_review`, `moderate_photo`, `moderate_campaign`, `handle_report`                                         | izinli personel               | Moderasyon + log                                                                                                                                                             |
| `moderate_ban_user`, `moderate_unban_user`                                                                        | `users.ban`                   | Moderatör yalnızca sıradan kullanıcıları yasaklar                                                                                                                            |
| `admin_set_role`, `admin_set_permission_override`                                                                 | admin                         | Rol ve kişi bazlı izin yönetimi (audit'li)                                                                                                                                   |
| `get_my_staff_context()`                                                                                          | oturumlu                      | Panel için kendi rolleri ve izinleri                                                                                                                                         |
| `admin_dashboard_counts()`                                                                                        | personel                      | Bekleyen kuyruk ve içerik sayıları (RLS'ten geçer; yetkisi olmadığı kuyruk 0 görünür)                                                                                        |
| `admin_list_places`, `admin_place_editor`, `admin_save_place`                                                     | `places.manage`               | Mekan listesi/düzenleyici verisi; kaydetme tek işlemde mekan + çeviriler + kategoriler + etiketler + olanaklar + saatler + doğrulama; Ankara sınırı ve TR ad zorunlu         |
| `admin_list_events`, `admin_event_editor`, `admin_save_event`                                                     | `events.manage`               | Etkinlik yönetimi; mekan seçilirse ilçe ve konum mekandan alınır                                                                                                             |
| `admin_list_users`                                                                                                | `users.ban` / `roles.manage`  | Kullanıcı arama (e-posta dahil), roller ve yasak durumu                                                                                                                      |
| `get_my_businesses()`, `business_dashboard(business)`                                                             | işletme üyesi                 | Üyelikler; özet (rol, paket özellikleri, abonelik, mekanlar, bekleyen sayılar)                                                                                               |
| `business_search_places`, `business_submit_claim`                                                                 | işletme sahibi                | Yayındaki mekanı arama (sahipli mi, kendi başvurusu); belgesi kendi klasöründe olan sahiplik başvurusu                                                                       |
| `business_place_editor`, `business_save_place`, `business_add_photo`                                              | editör+                       | Serbest alanlar (iletişim, saat, olanak, ücretsiz); fotoğraf ekleme (paket kotası, moderasyona düşer)                                                                        |
| `business_request_edit`, `business_cancel_edit_request`                                                           | editör+                       | Onaylı alanlar için talep; yalnızca değişen alanlar tutulur, Ankara sınırı denetlenir, önceki bekleyen talep iptal olur                                                      |
| `business_list_reviews`, `business_reply_review`                                                                  | editör+                       | Yorumlar ve yanıt (paket özelliği); yorum sahibine bildirim                                                                                                                  |
| `business_save_campaign`                                                                                          | editör+                       | Kampanya oluşturma/düzenleme; aylık kota tetikleyicisi (İstanbul saati)                                                                                                      |
| `business_list_members`, `business_add_member`, `business_set_member_role`, `business_remove_member`              | sahip (çıkma: kendisi)        | Ekip yönetimi; son sahip çıkarılamaz (`ERR_LAST_OWNER`)                                                                                                                      |
| `business_stats(business, days)`                                                                                  | yönetici+ (istatistik paketi) | `place_stats_daily`'den günlük seri                                                                                                                                          |
| `get_ads_json`, `get_sponsored_cards`, `get_ad_placements`                                                        | herkes                        | Reklam (hedefi yayında olanlar) ve sponsorlu mekan kartları; liste içi aralık; `get_home_feed` `ad_slot` bölümleri `item_type = 'ad'` döner                                  |
| `track_events_limited(device_hash, events, rate_key)`                                                             | yalnızca service_role         | `track` Edge Function'ının girişi: kaynak (IP karması) başına 10 dakikada 1.200 olay sınırı, sonra `track_events`                                                            |
| `track_events(device_hash, events)`                                                                               | yalnızca service_role         | `track` Edge Function'ının çağırdığı alım: doğrulama, tekilleştirme, ham kayıt ve günlük sayaçlara anında ekleme                                                             |
| `admin_list_promotions`, `admin_promotion_editor`, `admin_save_ad`, `admin_save_sponsorship`                      | `ads.manage`                  | Reklam/sponsorluk yönetimi; toplam gösterim/tıklama                                                                                                                          |
| `promotion_stats(kind, id, days)`                                                                                 | personel / ilgili işletme     | Günlük gösterim/tıklama serisi (RLS)                                                                                                                                         |
| `business_promotions(business)`                                                                                   | yönetici+                     | İşletmenin reklam ve sponsorluk sonuçları                                                                                                                                    |
| `admin_list_plans`, `admin_save_plan`                                                                             | `billing.manage`              | Paket yönetimi; özellik anahtarları doğrulanır; ücretsiz paketin kodu/fiyatı kilitli; kullanılmış paketin kodu değişmez                                                      |
| `business_billing(business)`                                                                                      | yönetici+ (ödemeler: sahip)   | Paketler, abonelik, bekleyen/son talep, ödeme ve fatura geçmişi                                                                                                              |
| `business_request_plan`, `business_cancel_plan_request`, `business_set_cancel_at_period_end`                      | sahip                         | Ücretli, açık paket talebi (önceki bekleyen iptal olur); dönem sonunda sonlandırma                                                                                           |
| `admin_list_plan_requests`, `admin_review_plan_request`                                                           | `billing.manage`              | Talep kuyruğu; onay = abonelik + bekleyen ödeme (fiyat × süre) + bildirim                                                                                                    |
| `admin_list_subscriptions`, `admin_assign_subscription`, `admin_extend_subscription`, `admin_cancel_subscription` | `billing.manage`              | Elle abonelik; atama mevcut canlı aboneliği kapatır; uzatma yeniden etkinleştirir                                                                                            |
| `admin_list_payments`, `admin_mark_payment`, `admin_record_invoice`                                               | `billing.manage`              | Ödeme durumu (`pending→succeeded/failed`, `succeeded→refunded`), referans; ödenmiş kayda fatura numarası                                                                     |

Paket özellikleri `private.business_features(business)` ile okunur: `trialing/active` dönem sonuna kadar, `past_due` 3 günlük ek süre boyunca geçerlidir; yoksa `free` paketi. Yaşam döngüsü: [PAYMENTS.md](PAYMENTS.md). Fotoğraf ve kampanya kotası tetikleyicilerle `ERR_PLAN_LIMIT` hatası verir.

## Edge Functions

- `promote-photo` — onaylanan işletme fotoğrafını `user-uploads`'tan `place-media/places/{mekan}/{foto}`'ya taşır. Çağıranın `photos.moderate` izni kendi oturumuyla denetlenir; service role anahtarı yalnızca fonksiyon ortamındadır.
- `track` — reklam gösterim/tıklama ve mekan etkileşim olaylarını toplu alır (en fazla 50). Oturum gerektirmez (`verify_jwt = false`); cihaz kimliğini `TRACK_SALT` ile SHA-256 karmalar, yalnızca `track_events`'i çağırır. Günlük gösterim sınırı `private.impressions_today` ile (sayaç tablosu ziyaretçiye kapalıyken) uygulanır.

## Zamanlanmış işler (pg_cron)

- `ab-expire-promotions` — 15 dakikada bir: süresi dolan reklam/sponsorluk/kampanya ve abonelikleri kapatır.
- `ab-purge-track-rate` — saatte bir: 1 saatten eski oran sınırı sayaçlarını siler.
- `ab-aggregate-ad-events` — her gece 00:15: önceki günün reklam ve mekan sayaçlarını ham olaylardan yeniden kurar (uzlaştırma; sayaçlar gün içinde anında güncellenir), 90 günden eski ham veriyi siler. Favoriler tetikleyiciyle sayılır.
