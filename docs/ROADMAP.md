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
| 9   | Sponsorlu mekan ve reklam sistemi (istemci + ad-track) | ✅ Tamamlandı (doğrudan satış; ödeme yok)                    |
| 10  | Abonelik ve ödeme entegrasyonu                         | ✅ Elle faturalama (havale/EFT); online ödeme onay bekliyor  |
| 11  | Testler ve güvenlik                                    | ✅ Tamamlandı (cihaz testleri ve k6 burada çalıştırılamadı)  |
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
- Paket limitleri veritabanında uygulanır (fotoğraf sayısı, aylık kampanya, istatistik, yorum yanıtı). Veritabanında yalnızca **ücretsiz paket** var: 5 fotoğraf, kampanya yok, istatistik yok, yorum yanıtı açık. Ücretli paketleri yönetim panelinden siz tanımlarsınız (fiyatlar sizin kararınız).
- Kampanya görseli henüz desteklenmiyor. İşletme paneli yalnızca Türkçedir.
- Onaylanan fotoğraflar `promote-photo` Edge Function'ı ile `user-uploads`'tan herkese açık `place-media`'ya taşınır; canlı Supabase'e bu fonksiyon da yüklenmelidir. Şifre sıfırlama için canlı projede yönlendirme adresi (`/auth/confirm`) tanımlanmalıdır.
- Yönetim panelindeki fotoğraf kuyruğunun hep boş görünmesine yol açan hata (belirsiz ilişki) düzeltildi.
- Panel Vercel'e henüz yayımlanmadı; kullanıcının Vercel hesabı ve canlı Supabase projesi gerekir.
- Kullanıcıların yorumla birlikte fotoğraf yüklemesi henüz yok.
- **Reklam ve sponsorluk (Aşama 9):** yönetim panelinde reklam (görsel, TR/EN başlık, mekan/etkinlik/web hedefi, yerleşim, kategori/ilçe/dil hedefleme, ağırlık, günlük gösterim sınırı) ve sponsorlu mekan (ana sayfa/kategori/ilçe/arama) yönetimi, son 30 günlük sonuçlarla. Uygulamada ana sayfa reklam alanı, kategori üstü reklam, liste içi reklam (her N kartta bir, aralık veritabanında) ve listelerin üstünde sponsorlu mekanlar; her zaman "Reklam" / "Sponsorlu" etiketiyle ve reklamveren adıyla. Aktif reklam yoksa alan hiç görünmez.
- Ölçüm `track` Edge Function'ı ile yapılır: uygulama rastgele bir cihaz kimliği üretir (IDFA/reklam kimliği yok, uygulamalar arası takip yok), sunucu yalnızca tuzlu karmasını saklar; IP ve kullanıcı kimliği tutulmaz. Gösterim/görüntüleme cihaz başına 30 dakikada, tıklama 10 saniyede bir sayılır. İşletme istatistikleri (görüntülenme, yol tarifi, arama, web sitesi, favori) artık gerçek veriyle dolar. Canlıda `TRACK_SALT` gizli değeri tanımlanmalı ve iOS gizlilik etiketi/KVKK metnine bu ölçüm yazılmalıdır (Aşama 12).
- Reklam satışı şimdilik panel dışında yürütülür (ödeme kaydı reklama bağlanabilir ama panelde reklam faturalama ekranı yok). Gösterim başına fiyat, reklam paketleri gibi ticari kararlar kullanıcıdadır.
- Önceki sürümde günlük gösterim sınırı ziyaretçi yetkisiyle sayaçları okuyamadığı için hiç uygulanmıyordu; düzeltildi.
- Harita (react-native-maps) gerçek cihazda/simülatörde henüz denenmedi; bu ortamda yalnızca web önizlemesi çalıştırılabildi. Android yayın derlemesi için Google Maps API anahtarı gerekir (Aşama 12).
- Paylaşım bağlantısı şimdilik `ankaraburada://` uygulama şemasını kullanır; alan adı alınınca evrensel bağlantıya (https) geçilecek.
- Edge Functions: `promote-photo` ve `track` hazır; bildirim gönderimi ilgili aşamada. Hesap silme Edge Function yerine yetkisi sınırlı bir veritabanı fonksiyonuyla (`delete_my_account`) yapıldı.
- İlçe merkez koordinatları/sınırları — admin panelinden girilecek (uydurma koordinat eklenmedi).
- Ücretli paket fiyatları — işletme kararı; admin panelinden tanımlanacak.
- **Abonelik ve ödeme (Aşama 10):** yönetim panelinde paket tanımlama (TR/EN, fiyat, aylık/yıllık, özellikler, gizli/açık), paket talepleri kuyruğu, elle abonelik başlatma/uzatma/kapatma, ödemeleri "ödendi/başarısız/iade" işaretleme ve fatura numarası girme. İşletme panelinde paket karşılaştırma, talep etme/geri çekme, dönem sonunda sonlandırma ve (yalnızca sahibe) ödeme/fatura geçmişi. Süresi dolan abonelik 3 gün ek süreye girer, sonra ücretsiz pakete döner. **Online ödeme yok**; ödeme havale/EFT ile panel dışında alınır, fatura entegratörde kesilir. Ayrıntı ve sağlayıcı planı: [PAYMENTS.md](PAYMENTS.md).
- "Öne çıkan listeleme" paket özelliği kaydedilir ama henüz sıralamayı etkilemiyor.
- Gerçek fotoğraf yok: görseli olmayan mekanlarda markalı yer tutucu (degrade + kategori ikonu) gösterilir.
- Tasarım galerisi (`/dev/design`) yalnızca geliştirme derlemesinde açılır; örnek veriler "Demo içerik" etiketlidir.

- **Güvenlik (Aşama 11):** RLS/yetki denetimi otomatik testlere bağlandı, açık yönlendirme açığı kapatıldı, panellere CSP/HSTS eklendi, ölçüm uç noktasına kaynak başına sınır kondu, gizli anahtar taraması ve bağımlılık denetimi CI'de. Ayrıntı ve canlı öncesi liste: [SECURITY.md](SECURITY.md).

- **Yayın hazırlığı (Aşama 12):** beyaz–kırmızı marka ve yeni ana sayfa; EAS Update (OTA), izin metinleri, iOS privacy manifest, Android izin daraltma; ortak yasal metinler (`packages/legal`) ve herkese açık site (`apps/web`: gizlilik, koşullar, hesap silme, destek); yorum bildirme + kullanıcı engelleme (App Store 1.2); mağaza metinleri ve gizlilik etiketleri. Kalan adımlar hesap gerektirir: [RELEASE.md](RELEASE.md).

## Kullanıcıdan gelmesi gerekenler

- Supabase (Frankfurt), Apple Developer, Google Play, Vercel hesapları; alan adı.
- Şirket bilgileri ve ödeme sağlayıcısı üye işyeri hesabı.
- KVKK: yurtdışı veri aktarımı ve aydınlatma metinleri için hukuki görüş.
- Gerçek mekan içeriği ve fotoğraf hakları.

## Test planı

| Katman           | Araç                       | Durum                                                                                                                                                                                  |
| ---------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Veritabanı / RLS | pgTAP (`supabase test db`) | ✅ 278 test                                                                                                                                                                            |
| Ortak paketler   | Vitest                     | ✅ 36 test (+ panel 28, işletme 11)                                                                                                                                                    |
| Mobil bileşen    | jest-expo + RNTL           | ✅ 51 test                                                                                                                                                                             |
| Mobil uçtan uca  | Playwright (web önizleme)  | ✅ kayıt → favori → yorum → bildirim → hesap silme (`apps/mobile/e2e/web-account.cjs`; cihazda Maestro Aşama 11)                                                                       |
| Web uçtan uca    | Playwright                 | ✅ yönetim (`admin-flow.cjs`), reklam (`ads-flow.cjs`), işletme (`business-flow.cjs`) ve faturalama (`billing-flow.cjs`) akışları; CI'de üretim derlemesiyle (`scripts/e2e-panels.sh`) |
| Yük              | k6                         | Betik hazır (`tests/load/public-api.js`, elle tetiklenen CI işi); bu ortamda **çalıştırılmadı**, canlı öncesi koşulmalı                                                                |
