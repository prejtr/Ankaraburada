# Mimari ve Teknik Kararlar

## Genel bakış

```
Mobil (Expo RN)      Admin (Next.js)       İşletme (Next.js)
  publishable key      SSR + Server Actions  SSR + Server Actions
        │                    │ secret key YALNIZCA sunucuda
        └──────────────┬─────┴──────────────┘
                       ▼
                   SUPABASE
  Auth · PostgREST + RPC · Storage · Edge Functions · pg_cron
  PostgreSQL 17: PostGIS, pg_trgm, RLS, pgTAP
```

## Kararlar (2026-12-03)

| Konu                      | Karar                                                                                                                                  | Gerekçe                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Monorepo                  | pnpm workspaces + Turborepo                                                                                                            | Ortak tip, i18n ve doğrulama tek yerde; artımlı derleme. Expo için `node-linker=hoisted`.                 |
| Mobil                     | Expo SDK 58, Expo Router, TypeScript                                                                                                   | Dosya tabanlı rota + deep link; EAS Build/Submit.                                                         |
| Paneller                  | İki ayrı Next.js uygulaması                                                                                                            | Ayrı alan adı ve saldırı yüzeyi; işletme panelindeki hata admin rotalarını açamaz.                        |
| Harita                    | react-native-maps (iOS Apple Maps, Android Google)                                                                                     | En düşük maliyet; gerekirse Mapbox'a geçilebilir.                                                         |
| Arama                     | Postgres `pg_trgm` + `ab_normalize` (Türkçe karakter normalizasyonu)                                                                   | Harici servis gerekmez; "kizilay" → "Kızılay".                                                            |
| Coğrafi                   | PostGIS `geography(Point)` + GiST                                                                                                      | Yakındakiler ve mesafe sıralaması.                                                                        |
| "Ücretsiz" / "Çocuklarla" | Sanal kategori (`categories.virtual_filter`) + `is_free` / etiket                                                                      | Aynı mekanı iki kez girmeye gerek kalmaz.                                                                 |
| İşletme düzenlemeleri     | Karma: ad, adres, konum, kategori, açıklama onaya gider; telefon, web, saat, fiyat, olanaklar doğrudan                                 | Hız ile güvenilirlik dengesi. Tüm değişiklikler audit log'a düşer.                                        |
| Sahiplik doğrulama        | Belge + kayıtlı numaranın aranması (manuel)                                                                                            | `review_claim` RPC'si doğrulama yöntemini zorunlu tutar.                                                  |
| Yorumlar                  | Hemen yayın; link veya yasaklı ifade varsa onaya düşer; işletme yanıt verebilir                                                        |                                                                                                           |
| Fotoğraflar               | Her zaman moderasyon; EXIF/GPS temizleme Edge Function'da                                                                              | Kullanıcı konum gizliliği.                                                                                |
| Ödeme                     | Sağlayıcıdan bağımsız; şimdilik yalnızca `manual` (havale/EFT kaydı)                                                                   | Gerçek sağlayıcı (öneri: iyzico) **ayrı onayla** entegre edilecek. Satış yalnızca web işletme panelinden. |
| Reklam                    | Yalnızca doğrudan satış (AdMob yok)                                                                                                    | Premium görünüm; ATT/rıza yükü yok.                                                                       |
| Giriş                     | E-posta + şifre, Google, Apple                                                                                                         | Apple ile giriş, Google sunulduğu için zorunlu.                                                           |
| Veri bölgesi              | Supabase Frankfurt                                                                                                                     | Türkiye'ye en yakın bölge. **KVKK yurtdışı aktarım için hukuki görüş gereklidir.**                        |
| Barındırma                | Paneller Vercel                                                                                                                        |                                                                                                           |
| Marka                     | Beyaz zemin, Kırmızı `#E30A17` (ana vurgu), nötr gri `#18181B`, Bozkır Altını `#D9A441` (puan/sponsorlu); Plus Jakarta Sans + Fraunces | `packages/design-tokens`                                                                                  |

## Güvenlik ilkeleri

1. Her tabloda RLS açık. Bir test (`00100_schema_safety.sql`) RLS'i kapalı tablo kalırsa CI'ı kırar.
2. Mobilde/tarayıcıda yalnızca publishable key. Secret key yalnızca Edge Functions ve Next.js sunucu tarafında.
3. Yetki fonksiyonları `private` şemasında (API'ye açık değil), `SECURITY DEFINER` ve sabit `search_path`.
4. Durum değişiklikleri (moderasyon, sahiplik onayı, düzenleme talebi) yalnızca RPC'lerle yapılır ve `moderation_logs`'a yazılır.
5. Kolon düzeyinde koruma: kullanıcıların değiştirebileceği kolonlar `GRANT UPDATE (kolonlar)` ile sınırlıdır; işletme için `guard_place_update` trigger'ı.
6. JWT'ye roller Custom Access Token Hook ile eklenir (arayüz için); asıl yetki kararı her zaman veritabanında verilir.

## İçerik dili

- Arayüz metinleri: `packages/i18n/src/locales/{tr,en}.json` (eksik anahtar derleme/test hatası verir).
- İçerik: her varlığın `*_translations` tablosu; geri düşme sırası istenen dil → `tr`.
  `translation_status` = `missing | machine | reviewed`; makine çevirisi uygulamada belirtilir.
- Yeni dil: `locales` tablosuna satır + JSON dosyası. Şema değişmez.

## Reklam ve sponsorluk

- Sunum: `get_ads()` ve `get_sponsored_places()` RPC'leri; tarih, durum, hedefleme ve günlük gösterim sınırını sunucu uygular. İstemci neyin gösterileceğine karar vermez.
- Organik sıralama asla değiştirilmez; sponsorlu içerik ayrı slotlarda ve "Sponsorlu" etiketiyle gösterilir.
- Ölçüm: istemci → `ad-track` Edge Function (Aşama 9) → `ad_events_raw` (yalnızca service_role yazar) → gece `aggregate_ad_events()` ile `ad_stats_daily`.
- Süresi dolanlar her 15 dakikada `expire_promotions()` ile kapatılır (pg_cron).
