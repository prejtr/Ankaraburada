# Gizlilik etiketleri (App Store "App Privacy" ve Google Play "Data safety")

Cevaplar koddan doğrulandı (2026-12-06). Uygulama değişirse bu dosya, `packages/legal`
metinleri ve `apps/mobile/app.json` içindeki `ios.privacyManifests` birlikte güncellenmelidir.

## Koddaki gerçek durum

| Veri                     | Nerede                                                                     | Hesapla bağlı mı? | Amaç                     |
| ------------------------ | -------------------------------------------------------------------------- | ----------------- | ------------------------ |
| E-posta adresi           | Supabase Auth                                                              | Evet              | Hesap (uygulama işlevi)  |
| Görünen ad               | `profiles.display_name`                                                    | Evet              | Yorumlarda gösterim      |
| Kullanıcı kimliği        | Supabase kullanıcı UUID'si                                                 | Evet              | Uygulama işlevi          |
| Yorumlar, puanlar        | `reviews`                                                                  | Evet              | Uygulama işlevi          |
| Bildirimler (şikayet)    | `reports`                                                                  | Evet              | Moderasyon               |
| Favoriler, engel listesi | `favorites`, `user_blocks`                                                 | Evet              | Uygulama işlevi          |
| Cihaz kimliği (rastgele) | `track` → yalnızca tuzlu karma, 90 gün                                     | **Hayır**         | Analitik (sayım)         |
| Ürün etkileşimi          | Mekan görüntüleme, yol tarifi/arama/web tıklaması, reklam gösterim/tıklama | **Hayır**         | Analitik / reklam ölçümü |
| Konum                    | `search_places` isteğiyle gönderilir, **saklanmaz**                        | —                 | Yakındakileri sıralama   |
| IP adresi                | `track` oran sınırı: günlük tuzlu karma, ≤1 saat                           | Hayır             | Kötüye kullanımı önleme  |

Toplanmayanlar: reklam kimliği (IDFA/AAID), kişiler, fotoğraflar, takvim, sağlık, finans,
arama geçmişi (aramalar sunucuda saklanmaz), tarama geçmişi, çökme günlükleri (Sentry vb. yok),
mikrofon/kamera. Üçüncü taraf reklam/analitik SDK'sı yok.

> İşletme sahiplerinin belge ve telefon bilgileri **web işletme panelinde** toplanır, mobil
> uygulamada değil; mağaza etiketlerine girmez ama gizlilik politikasında yazılıdır.

## App Store Connect → App Privacy

**Veri topluyor musunuz?** Evet.

**Takip (tracking):** Hayır. Veri, başka şirketlerin uygulama/sitelerindeki verilerle
birleştirilmiyor, veri aracısıyla paylaşılmıyor. (ATT izni gerekmez.)

| Apple kategorisi → tür                                 | Kimliğe bağlı | Takip | Amaçlar               |
| ------------------------------------------------------ | ------------- | ----- | --------------------- |
| İletişim Bilgileri → E-posta Adresi                    | Evet          | Hayır | Uygulama İşlevselliği |
| İletişim Bilgileri → Ad                                | Evet          | Hayır | Uygulama İşlevselliği |
| Kullanıcı İçeriği → Diğer Kullanıcı İçeriği (yorumlar) | Evet          | Hayır | Uygulama İşlevselliği |
| Tanımlayıcılar → Kullanıcı Kimliği                     | Evet          | Hayır | Uygulama İşlevselliği |
| Tanımlayıcılar → Cihaz Kimliği                         | **Hayır**     | Hayır | Analiz                |
| Kullanım Verileri → Ürün Etkileşimi                    | **Hayır**     | Hayır | Analiz                |

**Konum:** "Toplanmıyor" olarak işaretlenir — Apple tanımında toplama, verinin isteği
karşılamak için gerekenden uzun süre saklanmasıdır; konum yalnızca o arama isteği için kullanılır
ve kaydedilmez. (Daha temkinli seçmek isterseniz: Konum → Kesin Konum, bağlı değil, Uygulama
İşlevselliği.)

Bu tablo `app.json` → `ios.privacyManifests.NSPrivacyCollectedDataTypes` ile birebir aynıdır.

## Google Play → Data safety

**Uygulama veri topluyor veya paylaşıyor mu?** Evet (topluyor; paylaşmıyor).
**Aktarılan tüm veriler şifreleniyor mu?** Evet (HTTPS/TLS).
**Kullanıcılar veri silme isteyebilir mi?** Evet — uygulama içinden (Profil > Hesabımı sil) ve
web: `https://<alan-adı>/hesap-silme/`.

| Play veri türü                                                                | Toplanıyor | Paylaşılıyor | İsteğe bağlı mı?                       | Amaç                            |
| ----------------------------------------------------------------------------- | ---------- | ------------ | -------------------------------------- | ------------------------------- |
| Kişisel bilgiler → E-posta adresi                                             | Evet       | Hayır        | İsteğe bağlı (hesap açarsa)            | Uygulama işlevi, Hesap yönetimi |
| Kişisel bilgiler → Ad                                                         | Evet       | Hayır        | İsteğe bağlı                           | Uygulama işlevi, Hesap yönetimi |
| Kişisel bilgiler → Kullanıcı kimlikleri                                       | Evet       | Hayır        | İsteğe bağlı                           | Uygulama işlevi, Hesap yönetimi |
| Uygulama etkinliği → Uygulama etkileşimleri                                   | Evet       | Hayır        | Zorunlu (anonim sayım)                 | Analiz                          |
| Uygulama etkinliği → Kullanıcı tarafından oluşturulan diğer içerik (yorumlar) | Evet       | Hayır        | İsteğe bağlı                           | Uygulama işlevi                 |
| Cihaz veya diğer kimlikler                                                    | Evet       | Hayır        | Zorunlu (rastgele, hesaba bağlı değil) | Analiz                          |
| Konum → Yaklaşık / Kesin konum                                                | **Hayır**¹ | Hayır        | —                                      | —                               |

¹ Play'de "geçici olarak işlenen (ephemeral)" veri toplama sayılmaz: konum yalnızca o isteği
karşılamak için bellekte işlenir, saklanmaz. Play Console bunu "Veriler geçici olarak işleniyor"
seçeneğiyle de belirtmenize izin verir; temkinli olmak isterseniz Konum → Yaklaşık ve Kesin
konum, toplanıyor, geçici işleniyor, isteğe bağlı, amaç "Uygulama işlevi" seçin.

**Hizmet sağlayıcılar** (Supabase, Expo, Vercel) adınıza veri işledikleri için Play'de
"paylaşım" sayılmaz.

## iOS "Required Reason API" beyanları

`app.json` → `ios.privacyManifests.NSPrivacyAccessedAPITypes`: UserDefaults (CA92.1),
dosya zaman damgası (0A2A.1, 3B52.1, C617.1), sistem açılış süresi (35F9.1), disk alanı
(E174.1, 85F4.1). React Native / Expo kütüphanelerinin kullandığı API'ler içindir; kendi
manifestosu olan kütüphanelerinkiler derlemede otomatik birleştirilir. İlk TestFlight
yüklemesinde Apple eksik beyan e-postası gönderirse buraya eklenir.
