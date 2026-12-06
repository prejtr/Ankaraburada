# Yayın rehberi (Aşama 12)

Ankara Burada'yı App Store ve Google Play'e çıkarmak, sonra güncel tutmak için adım adım rehber.
Uygulama **şahıs** adına yayımlanır (şirket yok; D-U-N-S gerekmez).

İşaretler: 👤 = senin yapman gereken (hesap, ödeme, kişisel bilgi) · 🤖 = Claude yapabilir
(hesap bağlandıktan sonra) · ✅ = depoda hazır.

---

## 0. Depoda hazır olanlar ✅

| Ne                                                | Nerede                                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Sürüm 1.0.0, paket adı `com.ankaraburada.app`     | `apps/mobile/app.json`                                                                      |
| EAS Build/Submit profilleri                       | `apps/mobile/eas.json` (development, preview, production)                                   |
| OTA güncelleme (EAS Update)                       | `expo-updates`, `runtimeVersion: appVersion`, kanallar                                      |
| Hesaba bağlı ayarlar ortamdan                     | `apps/mobile/app.config.ts` (`EAS_PROJECT_ID`, `EXPO_OWNER`, `GOOGLE_MAPS_ANDROID_API_KEY`) |
| iOS izin metinleri (TR/EN), privacy manifest      | `app.json` + `apps/mobile/locales/*.json`                                                   |
| Android izinleri: yalnızca konum + internet       | `app.json` → `android.permissions` / `blockedPermissions`                                   |
| Gizlilik, koşullar, hesap silme, destek sayfaları | `apps/web` (statik) + `packages/legal`                                                      |
| Yorum bildirme + kullanıcı engelleme (Apple 1.2)  | Mekan sayfası yorum kartı, Profil > Engellenen kullanıcılar                                 |
| Mağaza metinleri (TR/EN)                          | [store/LISTING.md](store/LISTING.md)                                                        |
| Gizlilik etiketi cevapları                        | [store/PRIVACY-LABELS.md](store/PRIVACY-LABELS.md)                                          |

---

## 1. Hesaplar 👤

| Hesap                   | Ücret                                                                       | Not                                                                             |
| ----------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Expo** (expo.dev)     | Ücretsiz                                                                    | Build ve OTA güncellemeler. Kullanıcı adını bana söyle.                         |
| **Supabase**            | Ücretsiz plan ile başlanabilir (Pro ~25 $/ay önerilir: yedekleme, uyku yok) | Bölge: **Frankfurt (eu-central-1)**.                                            |
| **Apple Developer**     | 99 $/yıl                                                                    | Bireysel (Individual). Onay 1–2 gün. Satıcı adı = adın soyadın.                 |
| **Google Play Console** | 25 $ tek sefer                                                              | Kişisel hesap. Kimlik doğrulaması birkaç gün sürebilir.                         |
| **Vercel**              | Ücretsiz (Hobby)                                                            | Web sitesi + paneller. Paneller ticari kullanımda Pro (20 $/ay) gerektirebilir. |
| **Google Cloud**        | Ücretsiz kota                                                               | Yalnızca Android harita anahtarı için.                                          |
| Alan adı (isteğe bağlı) | ~300–600 ₺/yıl                                                              | Şart değil; `*.vercel.app` adresi mağazalarca kabul edilir.                     |
| Destek e-postası        | Ücretsiz                                                                    | Ör. Gmail adresi; mağazalarda ve gizlilik metninde görünür.                     |

Hesapları açınca şifre ya da anahtar **sohbete yapıştırma**. Gerekirse güvenli form açarım ya da
sen panelden girersin.

---

## 2. Yasal metinleri doldur 👤 (+ avukat/mali müşavir)

`packages/legal/src/index.ts` → `OPERATOR`:

```ts
name: 'Ad Soyad', email: 'destek@...', address: 'Yazışma adresi'
```

Metinlerdeki diğer `[...]` yer tutucular (saklama süresi, yurt dışı aktarım dayanağı) hukuki
görüşle doldurulur. Kalanları görmek için:

```bash
grep -o "\[[^]]*\]" packages/legal/src/index.ts | sort -u
```

İnceleme bitince `isDraft: false` yapılır ve "TASLAK" uyarısı uygulamadan ve siteden kalkar.

> Ücretli paket ve reklam satışı için vergi durumu (şahıs, istisna belgesi, fatura) mali müşavirle
> netleştirilmeli. Uygulama içinde satın alma yok; satış web işletme panelinden B2B yapılır.

---

## 3. Canlı Supabase 🤖 (proje açıldıktan sonra)

```bash
npx supabase link --project-ref <ref>
npx supabase db push                     # tüm migration'lar
npx supabase functions deploy track promote-photo
npx supabase secrets set TRACK_SALT=$(openssl rand -hex 32)
```

Dashboard'da:

- Auth → e-posta doğrulama **açık**, SMTP (ör. Resend/Brevo) ayarlı.
- Auth → URL Configuration: site adresi + panel adresleri + `ankaraburada://` yönlendirmesi.
- Auth → Google ve Apple sağlayıcıları (istemci kimlikleri Google Cloud / Apple Developer'dan).
- Auth → sızdırılmış şifre kontrolü, CAPTCHA.
- Seed'deki **demo içerik canlıya yüklenmez** (`supabase db push` seed çalıştırmaz). Gerçek
  mekanlar yönetim panelinden girilir.
- İlk yönetici: kayıt ol → `supabase/scripts/grant-admin.sql` ile admin yap.
- Diğer maddeler: [SECURITY.md → Canlı öncesi yapılacaklar](SECURITY.md).

---

## 4. Web: site + paneller (Vercel) 🤖

Üç ayrı Vercel projesi, aynı depo:

| Proje                  | Kök dizin       | Ortam değişkenleri                                                                         |
| ---------------------- | --------------- | ------------------------------------------------------------------------------------------ |
| `ankaraburada-web`     | `apps/web`      | `NEXT_PUBLIC_SITE_URL`                                                                     |
| `ankaraburada-admin`   | `apps/admin`    | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` |
| `ankaraburada-isletme` | `apps/business` | aynı üçü                                                                                   |

Gizli (service role) anahtar **hiçbir** Vercel projesine konmaz. `main` dalına her gönderim
otomatik yayına çıkar.

---

## 5. Expo / EAS kurulumu 🤖

```bash
cd apps/mobile
npx eas-cli login
npx eas-cli init                 # proje kimliği üretir → EAS_PROJECT_ID
npx eas-cli update:configure     # gerekirse
```

EAS ortam değişkenleri (expo.dev → Proje → Environment variables), **production** ve
**preview** için:

| Değişken                               | Görünürlük | Değer                                                                       |
| -------------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`             | Plain      | Canlı Supabase adresi                                                       |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Plain      | Publishable anahtar (gizli değil, RLS korur)                                |
| `EAS_PROJECT_ID`                       | Plain      | `eas init` çıktısı                                                          |
| `EXPO_OWNER`                           | Plain      | Expo kullanıcı adı                                                          |
| `GOOGLE_MAPS_ANDROID_API_KEY`          | Sensitive  | Google Cloud → Maps SDK for Android; **paket adı + imza SHA-1 ile kısıtlı** |

SHA-1 parmak izi: `npx eas-cli credentials` → Android → Keystore. Play App Signing kullanılıyorsa
Play Console → Uygulama bütünlüğü'ndeki SHA-1 de anahtar kısıtlamasına eklenir.

---

## 6. İlk derleme ve test 🤖 + 👤

```bash
# Kendi telefonunda denemek için (Android APK / iOS cihaz kaydı)
npx eas-cli build --profile preview --platform android
npx eas-cli build --profile preview --platform ios     # cihaz UDID kaydı ister

# Mağaza derlemesi
npx eas-cli build --profile production --platform all
```

Derlemeler Expo'nun bulut makinelerinde yapılır; Mac gerekmez. İmza anahtarlarını EAS üretir
ve saklar.

Telefonda kontrol listesi (bu ortamda yapılamadı, gerçek cihaz şart):

- [ ] Harita iOS'ta (Apple Haritalar) ve Android'de (Google Haritalar) açılıyor, işaretler doğru
- [ ] Konum izni metni Türkçe/İngilizce doğru görünüyor; izin reddedilince uygulama çalışıyor
- [ ] Google ve Apple ile giriş, e-posta doğrulama ve şifre sıfırlama bağlantıları uygulamayı açıyor
- [ ] Hesap silme, yorum bildirme, kullanıcı engelleme
- [ ] Açık/koyu tema, Türkçe/İngilizce
- [ ] Maestro akışları: `apps/mobile/.maestro/` (`maestro test .maestro`)

---

## 7. Google Play 👤 + 🤖

1. Play Console → Uygulama oluştur: ad "Ankara Burada", varsayılan dil Türkçe, ücretsiz, uygulama.
2. **Uygulama içeriği** bölümleri:
   - Gizlilik politikası adresi → `/gizlilik/`
   - Reklamlar → **Evet** (sponsorlu içerik)
   - Uygulama erişimi → "Bazı işlevler giriş gerektirir" + inceleme hesabı
   - İçerik derecelendirmesi (IARC) → [LISTING.md](store/LISTING.md#yaş-derecelendirmesi)
   - Hedef kitle → 13+ (çocuklara yönelik değil)
   - Veri güvenliği → [PRIVACY-LABELS.md](store/PRIVACY-LABELS.md#google-play--data-safety)
   - Hesap silme → uygulama içi + `/hesap-silme/` adresi
   - Haber uygulaması → Hayır · Devlet uygulaması → Hayır · Finansal özellikler → Yok
3. Mağaza girişi: metinler LISTING.md'den; ikon 512×512 (`packages/brand` üretir), öne çıkan görsel
   1024×500, en az 2 telefon ekran görüntüsü.
4. Gönderim: `npx eas-cli submit --platform android --profile production` → **dahili test**
   kanalına taslak olarak gider. İlk yüklemede Google bir hizmet hesabı JSON anahtarı ister
   (Play Console → Kurulum → API erişimi); dosya EAS'e yüklenir, depoya **konmaz**.

### Kişisel hesaplar için zorunlu kapalı test (12 kişi / 14 gün)

13 Kasım 2023'ten sonra açılan **kişisel** Play hesaplarında üretime çıkmadan önce:

1. **Kapalı test** kanalı oluştur, en az **12 test kullanıcısı** ekle (Gmail adresleri ya da
   Google Grubu).
2. Testçiler katılım bağlantısından uygulamayı yükler ve **14 gün boyunca kesintisiz** testte
   kalır (uygulamayı arada açmaları önerilir).
3. 14 gün dolunca Play Console → Kontrol paneli → **Üretime erişim başvurusu**: test süreci,
   alınan geri bildirimler ve uygulamanın hazır olduğuna dair sorular cevaplanır.
4. Google birkaç gün içinde onaylar; sonra üretim sürümü incelemeye gönderilir.

👤 Senden: 12 testçinin Gmail adresi (aile, arkadaşlar). Testçi bırakırsa sayı 12'nin altına
düşmesin diye 14–15 kişi eklemek iyi olur.

---

## 8. App Store 👤 + 🤖

1. App Store Connect → Uygulamalar → Yeni: platform iOS, ad "Ankara Burada", birincil dil
   Türkçe, Bundle ID `com.ankaraburada.app`, SKU `ankaraburada-ios`.
2. **App Privacy** → [PRIVACY-LABELS.md](store/PRIVACY-LABELS.md#app-store-connect--app-privacy).
   Gizlilik politikası adresi `/gizlilik/`.
3. Yaş derecelendirmesi, kategori, metinler, anahtar kelimeler → LISTING.md.
4. Ekran görüntüleri: 6,9" (1320×2868) zorunlu; iPad desteklenmiyor (`supportsTablet: false`).
5. İnceleme bilgileri: demo hesap + notlar (LISTING.md'de hazır).
6. Gönderim: `npx eas-cli submit --platform ios --profile production` → TestFlight → incelemeye gönder.

Apple incelemesi genelde 1–3 gün sürer. Ret gelirse sebebi bana ilet, düzeltip yeniden göndeririz.

---

## 9. Ekran görüntüleri

Gerçek içerik girildikten sonra, **gerçek cihaz ya da simülatör derlemesinden** alınır (web
önizlemesinde sekme çubuğu üstte görünür, mağazaya uygun değil).

| Mağaza                       | Boyut                     | Adet |
| ---------------------------- | ------------------------- | ---- |
| App Store iPhone 6,9"        | 1320×2868 (dikey)         | 3–10 |
| Google Play telefon          | 1080×1920 veya üstü, 9:16 | 2–8  |
| Google Play öne çıkan görsel | 1024×500                  | 1    |

Önerilen sıra: ana sayfa → kategori/arama → mekan detayı → harita → etkinlikler → favoriler.
Üstüne kısa başlık eklenebilir ("Ankara'yı keşfet", "Şu an açık olanlar"...).

---

## 10. Yayından sonra: güncellemeler

| Değişiklik                                              | Yol                            | Süre      |
| ------------------------------------------------------- | ------------------------------ | --------- |
| Mekan, etkinlik, fotoğraf, ana sayfa, reklam            | Yönetim paneli                 | Anında    |
| Tasarım, metin, hata düzeltme, yeni ekran (yalnızca JS) | **EAS Update**                 | Dakikalar |
| Yeni izin, yerel kütüphane, ikon, Expo SDK yükseltmesi  | Yeni mağaza sürümü             | 1–3 gün   |
| Paneller, web sitesi                                    | `main`'e gönder → Vercel       | Dakikalar |
| Veritabanı                                              | Migration → `supabase db push` | Dakikalar |

### OTA güncelleme

```bash
cd apps/mobile
npx eas-cli update --channel preview    --message "Ana sayfa düzeltmesi"   # önce test
npx eas-cli update --channel production --message "Ana sayfa düzeltmesi"   # herkese
npx eas-cli update:rollback                                                # sorun çıkarsa
```

- `runtimeVersion` = uygulama sürümü (`appVersion`). Yerel değişiklik yapıldığında `version`
  artırılır (ör. 1.0.0 → 1.1.0) ve yeni mağaza sürümü çıkılır; eski sürümdeki kullanıcılar
  uyumsuz OTA almaz.
- Uygulama açılışta güncellemeyi arka planda indirir, bir sonraki açılışta uygular. Profil
  ekranındaki sürüm satırında çalışan güncellemenin kısa kimliği görünür (destek için).
- Ücretsiz planda aylık 1.000 güncelleme alan kullanıcıya kadar; aşınca Starter planı (~19 $/ay).

### Mağaza sürümü

```bash
# app.json → "version" artır (ör. 1.1.0); derleme numarası otomatik artar (autoIncrement)
npx eas-cli build --profile production --platform all
npx eas-cli submit --platform all --profile production
```

---

## 11. Yayın sonrası düzenli işler

- **Yorum bildirimlerine 24 saat içinde bak** (yönetim paneli → Şikayetler). Apple inceleme
  notlarında bu söz verildi.
- Bilgisi 180 günden eski mekanları doğrula (panel özetinde sayısı görünür).
- Supabase yedeklerini ve kullanım kotasını ayda bir kontrol et.
- Expo SDK yükseltmeleri yılda 2–3 kez; her biri yeni mağaza sürümü demek.
