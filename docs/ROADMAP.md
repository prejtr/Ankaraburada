# Yol Haritası

| #   | Aşama                                                  | Durum                                                   |
| --- | ------------------------------------------------------ | ------------------------------------------------------- |
| 1   | Teknik mimari ve proje yapısı                          | ✅ Tamamlandı                                           |
| 2   | Supabase ve veritabanı                                 | ✅ Tamamlandı (yerel; canlı Supabase projesi henüz yok) |
| 3   | Mobil uygulama tasarımı                                | ⏳                                                      |
| 4   | Ana sayfa ve kategoriler                               | ⏳                                                      |
| 5   | Mekan detayları ve harita                              | ⏳                                                      |
| 6   | Kullanıcı hesapları ve favoriler                       | ⏳                                                      |
| 7   | Admin ve moderatör paneli                              | ⏳                                                      |
| 8   | İşletme paneli                                         | ⏳                                                      |
| 9   | Sponsorlu mekan ve reklam sistemi (istemci + ad-track) | ⏳ (veritabanı hazır)                                   |
| 10  | Abonelik ve ödeme entegrasyonu                         | ⏳ — gerçek sağlayıcı ayrı onay gerektirir              |
| 11  | Testler ve güvenlik                                    | ⏳                                                      |
| 12  | Android ve iOS yayın hazırlığı                         | ⏳ (`eas.json` temel profilleri hazır)                  |

## Henüz yapılmayanlar (bilinçli olarak)

- Uygulama ekranları yer tutucudur ("Geliştirme aşamasında · Aşama N" rozetiyle).
- Edge Functions (fotoğraf işleme, reklam ölçümü, hesap silme, bildirim gönderimi) — ilgili aşamalarda.
- İlçe merkez koordinatları/sınırları — admin panelinden girilecek (uydurma koordinat eklenmedi).
- Ücretli paket fiyatları — işletme kararı; admin panelinden tanımlanacak.
- Web fontları (Plus Jakarta Sans, Fraunces) — Aşama 3'te self-host edilecek.

## Kullanıcıdan gelmesi gerekenler

- Supabase (Frankfurt), Apple Developer, Google Play, Vercel hesapları; alan adı.
- Şirket bilgileri ve ödeme sağlayıcısı üye işyeri hesabı.
- KVKK: yurtdışı veri aktarımı ve aydınlatma metinleri için hukuki görüş.
- Gerçek mekan içeriği ve fotoğraf hakları.

## Test planı

| Katman           | Araç                       | Durum      |
| ---------------- | -------------------------- | ---------- |
| Veritabanı / RLS | pgTAP (`supabase test db`) | ✅ 78 test |
| Ortak paketler   | Vitest                     | ✅ 18 test |
| Mobil bileşen    | jest-expo + RNTL           | Aşama 4    |
| Mobil uçtan uca  | Maestro                    | Aşama 6    |
| Web uçtan uca    | Playwright                 | Aşama 7    |
| Yük              | k6                         | Aşama 11   |
