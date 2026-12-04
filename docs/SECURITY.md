# Güvenlik

Aşama 11 denetiminin sonucu ve sürekli çalışan güvenlik kontrolleri. Canlıya geçmeden önce
"Canlı öncesi yapılacaklar" listesi tamamlanmalıdır.

## Mimari ilkeler

- **Tüm yetki veritabanında.** Her `public` tablosunda RLS açık; istemciler (mobil uygulama,
  yönetim ve işletme panelleri) yalnızca **publishable** anahtarla ve kullanıcının oturumuyla
  çalışır. Panel, gizli anahtar tanımlanırsa açılmayı reddeder.
- **Gizli anahtar yalnızca Edge Function ortamında** (`promote-photo`, `track`). Mobil
  uygulamaya gömülen `EXPO_PUBLIC_*` değişkenleri yalnızca herkese açık değerlerdir.
- Yetki gerektiren işlemler `SECURITY DEFINER` RPC'lerdir; hepsinin `search_path`'i sabittir
  ve gövdesinde bir yetki kontrolü (`require_*`, `has_permission`, `auth.uid()` …) bulunur.
- Personel işlemleri ve ödeme kayıtları değişmez işlem kayıtlarına (`moderation_logs`,
  `audit_logs`) yazılır.

## Otomatik kontroller (CI'de her push'ta)

| Kontrol                    | Nerede                                             | Ne yakalar                                                                                                                                                         |
| -------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Şema güvenliği (pgTAP)     | `supabase/tests/database/00100_schema_safety.sql`  | RLS'siz tablo, sabitlenmemiş `search_path`, anon'un tablo yazma yetkisi, TRUNCATE, yetki kontrolsüz DEFINER fonksiyon, açık tetikleyici fonksiyonu, açık kova      |
| Kiracılar arası erişim     | `supabase/tests/database/01500_cross_tenant.sql`   | Başkasının bildirim/favori/jeton/dosya/profilini okuma-değiştirme, kendine rol/izin verme, başka işletmenin ekip/ödeme/belge/faturalamasına erişim                 |
| Özellik bazlı RLS testleri | `supabase/tests/database/*.sql` (toplam 267 test)  | Rol ve paket kuralları, moderasyon, faturalama, ölçüm                                                                                                              |
| Gizli anahtar taraması     | `pnpm check:secrets` (`scripts/check-secrets.mjs`) | Supabase gizli anahtarı, service_role JWT, özel anahtar, bulut/ödeme jetonları, `EXPO_PUBLIC_`/`NEXT_PUBLIC_` önekli gizli değişken, istemci kodunda gizli anahtar |
| Bağımlılık denetimi        | `pnpm audit:deps`                                  | Üretim bağımlılıklarında yüksek/kritik açık                                                                                                                        |
| Panel uçtan uca            | `scripts/e2e-panels.sh` (üretim derlemesi)         | Dört akış: yönetim, işletme, reklam, faturalama; CSP ihlalleri konsol hatası olarak testi düşürür                                                                  |

## Aşama 11'de düzeltilenler

- **Açık yönlendirme:** girişten sonraki `next` adresi `/\evil.com` biçimini kabul ediyordu
  (tarayıcılar `\`'ı `/` sayar → başka siteye yönlendirme, oltalama). Ortak
  `safeRedirectPath` (`@ab/utils`, birim testli) ile her iki panelde ve e-posta doğrulama
  dönüşünde düzeltildi.
- **E-posta bağlantılarında köken:** şifre sıfırlama/doğrulama bağlantıları isteğin `Origin`
  başlığı yerine yapılandırılmış `NEXT_PUBLIC_SITE_URL` ile kurulur (Supabase yönlendirme izin
  listesi ayrıca korur).
- **Tablo yetkileri:** anon rolünden tüm tablo yazma yetkileri, istemci rollerinden TRUNCATE
  (RLS'e tabi değildir) kaldırıldı; gelecekteki tablolar için varsayılanlar da değiştirildi.
  Tetikleyici fonksiyonlarının doğrudan çağrılması kapatıldı. (Önceden de RLS bu yazmaları
  engelliyordu; bu, savunma derinliğidir.)
- **Ölçüm sahtekârlığı:** cihaz kimliğini her istekte değiştirerek tekilleştirmeyi atlatmaya
  karşı `track` uç noktasına kaynak başına sınır (10 dakikada 1.200 olay). IP saklanmaz: günlük
  değişen gizli tuzla karmalanır, sayaç en fazla 1 saat tutulur. Mobil operatörlerin ortak IP
  kullanımı (CGNAT) nedeniyle sınır geniştir. Gövde boyutu okunmadan önce denetlenir.
- **Güvenlik başlıkları:** panellerde Content-Security-Policy (`frame-ancestors 'none'`,
  `object-src 'none'`, `form-action 'self'`, bağlantılar yalnızca Supabase'e), HSTS,
  Cross-Origin-Opener-Policy eklendi (`@ab/config/next-security`).

## Bilinen ve kabul edilen durumlar

- **CSP `'unsafe-inline'` betik izni** içerir (Next.js hidrasyon betikleri). Nonce tabanlı CSP
  her sayfayı dinamik yapar; paneller zaten dinamik olduğu için ileride geçilebilir. XSS'e karşı
  asıl koruma React'in kaçışlaması ve `dangerouslySetInnerHTML` kullanılmamasıdır.
- **Profiller herkese açık** (görünen ad, avatar, kısa tanıtım; e-posta yok) — yorumlarda
  gösterildiği için.
- **Orta seviye bağımlılık bulguları** (6 adet: `glob`, `minimatch`) yalnızca derleme/test
  araçlarında (jest, Expo fingerprint); uygulama paketine girmez. Expo SDK güncellemesiyle
  kapanacak.
- Panel girişinde kaba kuvvet koruması Supabase Auth oran sınırlarıyla sağlanır
  (5 dakikada IP başına 30 giriş/kayıt); ayrıca CAPTCHA canlıda açılabilir.

## Canlı öncesi yapılacaklar (Aşama 12 ile)

- [ ] Canlı Supabase: e-posta doğrulamayı aç, SMTP'yi ayarla, Auth > URL Configuration'a yalnızca
      gerçek alan adlarını ekle; panellerde `NEXT_PUBLIC_SITE_URL` tanımla.
- [ ] `supabase secrets set TRACK_SALT=<rastgele 32+ bayt>` (yoksa service key tuz olarak kullanılır).
- [ ] Supabase Auth'ta sızdırılmış şifre kontrolünü (HaveIBeenPwned) ve CAPTCHA'yı (Turnstile/hCaptcha) aç.
- [ ] Yönetici hesapları için MFA zorunluluğu (Supabase TOTP) — panele eklenecek.
- [ ] Kullanılmıyorsa GraphQL uç noktasını kapat (Dashboard > API) — uygulama yalnızca REST/RPC kullanır.
- [ ] Veritabanı yedeklemesi (PITR) ve geri yükleme denemesi.
- [ ] Yük testini (`.github/workflows/load.yml`) canlıya planlı bir zamanda çalıştır.
- [ ] Bağımsız sızma testi (önerilir; özellikle işletme belgeleri ve ödeme akışı için).
