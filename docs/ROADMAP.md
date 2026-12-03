# Yol Haritası

| #   | Aşama                                                  | Durum                                                   |
| --- | ------------------------------------------------------ | ------------------------------------------------------- |
| 1   | Teknik mimari ve proje yapısı                          | ✅ Tamamlandı                                           |
| 2   | Supabase ve veritabanı                                 | ✅ Tamamlandı (yerel; canlı Supabase projesi henüz yok) |
| 3   | Mobil uygulama tasarımı                                | ✅ Tamamlandı (tasarım sistemi, bileşenler, logo/ikon)  |
| 4   | Ana sayfa ve kategoriler                               | ✅ Tamamlandı (gerçek veri: yerel Supabase)             |
| 5   | Mekan detayları ve harita                              | ⏳                                                      |
| 6   | Kullanıcı hesapları ve favoriler                       | ⏳                                                      |
| 7   | Admin ve moderatör paneli                              | ⏳                                                      |
| 8   | İşletme paneli                                         | ⏳                                                      |
| 9   | Sponsorlu mekan ve reklam sistemi (istemci + ad-track) | ⏳ (veritabanı hazır)                                   |
| 10  | Abonelik ve ödeme entegrasyonu                         | ⏳ — gerçek sağlayıcı ayrı onay gerektirir              |
| 11  | Testler ve güvenlik                                    | ⏳                                                      |
| 12  | Android ve iOS yayın hazırlığı                         | ⏳ (`eas.json` temel profilleri hazır)                  |

## Henüz yapılmayanlar (bilinçli olarak)

- Keşfet, kategoriler, kategori listesi ve arama gerçek veriyle çalışır. Harita, etkinlikler, favoriler, profil ile mekan/etkinlik detayı hâlâ yer tutucudur ("yapım aşamasında" ekranı).
- Mesafe/yakınımdakiler konum izniyle Aşama 5'te gelecek; reklam yerleşimleri (ad_slot) Aşama 9'da.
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

| Katman           | Araç                       | Durum      |
| ---------------- | -------------------------- | ---------- |
| Veritabanı / RLS | pgTAP (`supabase test db`) | ✅ 92 test |
| Ortak paketler   | Vitest                     | ✅ 24 test |
| Mobil bileşen    | jest-expo + RNTL           | ✅ 19 test |
| Mobil uçtan uca  | Maestro                    | Aşama 6    |
| Web uçtan uca    | Playwright                 | Aşama 7    |
| Yük              | k6                         | Aşama 11   |
