# Yol Haritası

| #   | Aşama                                                  | Durum                                                        |
| --- | ------------------------------------------------------ | ------------------------------------------------------------ |
| 1   | Teknik mimari ve proje yapısı                          | ✅ Tamamlandı                                                |
| 2   | Supabase ve veritabanı                                 | ✅ Tamamlandı (yerel; canlı Supabase projesi henüz yok)      |
| 3   | Mobil uygulama tasarımı                                | ✅ Tamamlandı (tasarım sistemi, bileşenler, logo/ikon)       |
| 4   | Ana sayfa ve kategoriler                               | ✅ Tamamlandı (gerçek veri: yerel Supabase)                  |
| 5   | Mekan detayları ve harita                              | ✅ Tamamlandı (harita yalnızca iOS/Android'de; web'de liste) |
| 6   | Kullanıcı hesapları ve favoriler                       | ✅ Tamamlandı (e-posta ile; Google/Apple girişi kapalı)      |
| 7   | Admin ve moderatör paneli                              | ⏳                                                           |
| 8   | İşletme paneli                                         | ⏳                                                           |
| 9   | Sponsorlu mekan ve reklam sistemi (istemci + ad-track) | ⏳ (veritabanı hazır)                                        |
| 10  | Abonelik ve ödeme entegrasyonu                         | ⏳ — gerçek sağlayıcı ayrı onay gerektirir                   |
| 11  | Testler ve güvenlik                                    | ⏳                                                           |
| 12  | Android ve iOS yayın hazırlığı                         | ⏳ (`eas.json` temel profilleri hazır)                       |

## Henüz yapılmayanlar (bilinçli olarak)

- Tüm sekmeler gerçek veriyle çalışır. Üyelik: e-posta + şifre ile kayıt/giriş, şifre sıfırlama, profil, dil, favoriler, yorum yazma/düzenleme/silme, "Bilgi hatalı mı?" bildirimi, uygulama içinden kalıcı hesap silme.
- **Google / Apple ile giriş:** kod hazır ama gizli (`EXPO_PUBLIC_AUTH_PROVIDERS` boş). Sağlayıcı kimlik bilgileri (Google Cloud OAuth, Apple Services ID) gelmeden açılmayacak ve henüz denenmedi. iOS'ta başka bir sosyal giriş sunulursa Apple ile giriş de zorunludur.
- **E-posta doğrulama** yerelde kapalı; canlı Supabase projesinde açılmalı ve SMTP (ör. kurumsal alan adı) ayarlanmalı.
- **Koşullar ve KVKK aydınlatma metni TASLAKTIR** (uygulamada "Taslak" bandıyla gösterilir). Şirket unvanı, adres, VERBİS, yurtdışı aktarım bilgileri hukukçu tarafından doldurulmalı.
- Hesap silindiğinde veritabanındaki kişisel veriler (profil, favoriler, yorumlar, bildirimler) silinir; kullanıcının yüklediği dosyaların Storage'dan temizlenmesi fotoğraf yükleme ile birlikte (Aşama 7–8) eklenecek. İşletme sahibi hesabını silemez, önce sahipliği devretmelidir.
- Fotoğraf yükleme (yorumla birlikte) henüz yok. Reklam yerleşimleri (ad_slot) Aşama 9'da.
- Harita (react-native-maps) gerçek cihazda/simülatörde henüz denenmedi; bu ortamda yalnızca web önizlemesi çalıştırılabildi. Android yayın derlemesi için Google Maps API anahtarı gerekir (Aşama 12).
- Paylaşım bağlantısı şimdilik `ankaraburada://` uygulama şemasını kullanır; alan adı alınınca evrensel bağlantıya (https) geçilecek.
- Edge Functions (fotoğraf işleme, reklam ölçümü, bildirim gönderimi) — ilgili aşamalarda. Hesap silme Edge Function yerine yetkisi sınırlı bir veritabanı fonksiyonuyla (`delete_my_account`) yapıldı.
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

| Katman           | Araç                       | Durum                                                                                                            |
| ---------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Veritabanı / RLS | pgTAP (`supabase test db`) | ✅ 120 test                                                                                                      |
| Ortak paketler   | Vitest                     | ✅ 24 test                                                                                                       |
| Mobil bileşen    | jest-expo + RNTL           | ✅ 43 test                                                                                                       |
| Mobil uçtan uca  | Playwright (web önizleme)  | ✅ kayıt → favori → yorum → bildirim → hesap silme (`apps/mobile/e2e/web-account.cjs`; cihazda Maestro Aşama 11) |
| Web uçtan uca    | Playwright                 | Aşama 7                                                                                                          |
| Yük              | k6                         | Aşama 11                                                                                                         |
