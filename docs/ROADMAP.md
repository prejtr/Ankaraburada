# Yol Haritası

| #   | Aşama                                                  | Durum                                                        |
| --- | ------------------------------------------------------ | ------------------------------------------------------------ |
| 1   | Teknik mimari ve proje yapısı                          | ✅ Tamamlandı                                                |
| 2   | Supabase ve veritabanı                                 | ✅ Tamamlandı (yerel; canlı Supabase projesi henüz yok)      |
| 3   | Mobil uygulama tasarımı                                | ✅ Tamamlandı (tasarım sistemi, bileşenler, logo/ikon)       |
| 4   | Ana sayfa ve kategoriler                               | ✅ Tamamlandı (gerçek veri: yerel Supabase)                  |
| 5   | Mekan detayları ve harita                              | ✅ Tamamlandı (harita yalnızca iOS/Android'de; web'de liste) |
| 6   | Kullanıcı hesapları ve favoriler                       | ✅ Tamamlandı (e-posta ile; Google/Apple girişi kapalı)      |
| 7   | Admin ve moderatör paneli                              | ✅ Tamamlandı (yerel; Vercel yayını hesap bekliyor)          |
| 8   | İşletme paneli                                         | ✅ Tamamlandı (yerel; ödeme yok, yalnızca ücretsiz paket)    |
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
- **Yönetim paneli (Aşama 7):** özet; mekan ve etkinlik ekleme/düzenleme/yayımlama/arşivleme (TR/EN içerik, makine çevirisi işareti, haftalık saatler, etiket/olanak, kaynak ve doğrulama kaydı); yorum, şikayet, fotoğraf, mekan önerisi, sahiplik başvurusu, düzenleme talebi ve kampanya kuyrukları; kullanıcı yasaklama ve rol verme; ana sayfa düzeni ve küratörlü listeler; değişmez işlem kayıtları. Her işlem veritabanında izinle denetlenir (RLS + `admin_*` RPC'leri); panel yalnızca publishable anahtar kullanır, gizli anahtar tanımlanırsa açılmaz.
- Panel yalnızca Türkçedir. İlk yönetici hesabı `supabase/scripts/grant-admin.sql` ile atanır (`psql -v email=... -f`).
- Küratörlü listeler temel düzeyde (sürükle-bırak yok, sıra numarasıyla). Yönetim panelinde yayımlanmış ama taşınamamış fotoğraflar için "Yayına taşı" düğmesi var.
- **İşletme paneli (Aşama 8):** kayıt/giriş/şifre sıfırlama, işletme hesabı açma, mekan arayıp belgeyle sahiplik başvurusu, iletişim/saat/olanak gibi serbest alanları doğrudan güncelleme, ad/adres/konum/kategori/açıklama için onaylı düzenleme talebi (yalnızca değişen alanlar), fotoğraf yükleme (moderasyon sonrası yayına taşınır) ve kapak seçme, yorumlara yanıt, kampanya, ekip (sahip/yönetici/editör), istatistik, paket ve işletme bilgileri.
- Paket limitleri veritabanında uygulanır (fotoğraf sayısı, aylık kampanya, istatistik, yorum yanıtı). Şu an yalnızca **ücretsiz paket** var: 5 fotoğraf, kampanya yok, istatistik yok, yorum yanıtı açık. Ücretli paketler ve ödeme Aşama 10'da, sağlayıcı onayından sonra; panelde "şu an ücret alınmaz" diye açıkça yazar.
- İstatistik sayfası gösterim/tıklama ölçümü (Aşama 9) gelene kadar boş kalır. Kampanya görseli henüz desteklenmiyor. İşletme paneli yalnızca Türkçedir.
- Onaylanan fotoğraflar `promote-photo` Edge Function'ı ile `user-uploads`'tan herkese açık `place-media`'ya taşınır; canlı Supabase'e bu fonksiyon da yüklenmelidir. Şifre sıfırlama için canlı projede yönlendirme adresi (`/auth/confirm`) tanımlanmalıdır.
- Yönetim panelindeki fotoğraf kuyruğunun hep boş görünmesine yol açan hata (belirsiz ilişki) düzeltildi.
- Panel Vercel'e henüz yayımlanmadı; kullanıcının Vercel hesabı ve canlı Supabase projesi gerekir.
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
| Veritabanı / RLS | pgTAP (`supabase test db`) | ✅ 176 test                                                                                                      |
| Ortak paketler   | Vitest                     | ✅ 24 test (+ panel 18, işletme 11)                                                                              |
| Mobil bileşen    | jest-expo + RNTL           | ✅ 43 test                                                                                                       |
| Mobil uçtan uca  | Playwright (web önizleme)  | ✅ kayıt → favori → yorum → bildirim → hesap silme (`apps/mobile/e2e/web-account.cjs`; cihazda Maestro Aşama 11) |
| Web uçtan uca    | Playwright                 | ✅ yönetim akışı (`apps/admin/e2e/admin-flow.cjs`) ve işletme akışı (`apps/business/e2e/business-flow.cjs`)      |
| Yük              | k6                         | Aşama 11                                                                                                         |
