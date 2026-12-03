# Yol Haritası

| #   | Aşama                                                  | Durum                                                        |
| --- | ------------------------------------------------------ | ------------------------------------------------------------ |
| 1   | Teknik mimari ve proje yapısı                          | ✅ Tamamlandı                                                |
| 2   | Supabase ve veritabanı                                 | ✅ Tamamlandı (yerel; canlı Supabase projesi henüz yok)      |
| 3   | Mobil uygulama tasarımı                                | ✅ Tamamlandı (tasarım sistemi, bileşenler, logo/ikon)       |
| 4   | Ana sayfa ve kategoriler                               | ✅ Tamamlandı (gerçek veri: yerel Supabase)                  |
| 5   | Mekan detayları ve harita                              | ✅ Tamamlandı (harita yalnızca iOS/Android'de; web'de liste) |
| 6   | Kullanıcı hesapları ve favoriler                       | ⏳                                                           |
| 7   | Admin ve moderatör paneli                              | ⏳                                                           |
| 8   | İşletme paneli                                         | ⏳                                                           |
| 9   | Sponsorlu mekan ve reklam sistemi (istemci + ad-track) | ⏳ (veritabanı hazır)                                        |
| 10  | Abonelik ve ödeme entegrasyonu                         | ⏳ — gerçek sağlayıcı ayrı onay gerektirir                   |
| 11  | Testler ve güvenlik                                    | ⏳                                                           |
| 12  | Android ve iOS yayın hazırlığı                         | ⏳ (`eas.json` temel profilleri hazır)                       |

## Henüz yapılmayanlar (bilinçli olarak)

- Keşfet, kategoriler, arama, mekan/etkinlik detayı, harita ve etkinlikler gerçek veriyle çalışır. Favoriler ve profil sekmeleri Aşama 6'ya kadar yer tutucudur.
- Yorum yazma, fotoğraf ekleme ve "Bilgi hatalı mı?" bildirimi üyelik gerektirir (Aşama 6). Reklam yerleşimleri (ad_slot) Aşama 9'da.
- Harita (react-native-maps) gerçek cihazda/simülatörde henüz denenmedi; bu ortamda yalnızca web önizlemesi çalıştırılabildi. Android yayın derlemesi için Google Maps API anahtarı gerekir (Aşama 12).
- Paylaşım bağlantısı şimdilik `ankaraburada://` uygulama şemasını kullanır; alan adı alınınca evrensel bağlantıya (https) geçilecek.
- Edge Functions (fotoğraf işleme, reklam ölçümü, hesap silme, bildirim gönderimi) — ilgili aşamalarda.
- İlçe merkez koordinatları/sınırları — admin panelinden girilecek (uydurma koordinat eklenmedi).
- Ücretli paket fiyatları — işletme kararı; admin panelinden tanımlanacak.
- Gerçek fotoğraf yok: görseli olmayan mekanlarda markalı yer tutucu (degrade + kategori ikonu) gösterilir.
- Tasarım galerisi (`/dev/design`) yalnızca geliştirme derlemesinde açılır; örnek veriler "Demo içerik" etiketlidir.

## Kullanıcıdan gelmesi gerekenler

- Supabase (Frankfurt), Apple Developer, Google Play, Vercel hesapları; alan adı.
- Şirket bilgileri ve ödeme sağlayıcısı üye işyeri hesabı.
- KVKK: yurtdışı veri aktarımı ve aydınlatma metinleri için hukuki görüş.
- Gerçek mekan içeriği ve fotoğraf hakları.

## Test planı

| Katman           | Araç                       | Durum       |
| ---------------- | -------------------------- | ----------- |
| Veritabanı / RLS | pgTAP (`supabase test db`) | ✅ 107 test |
| Ortak paketler   | Vitest                     | ✅ 24 test  |
| Mobil bileşen    | jest-expo + RNTL           | ✅ 33 test  |
| Mobil uçtan uca  | Maestro                    | Aşama 6     |
| Web uçtan uca    | Playwright                 | Aşama 7     |
| Yük              | k6                         | Aşama 11    |
