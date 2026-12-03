# Yetki Matrisi ve RLS

Roller birikimlidir (BUSINESS ve MODERATOR aynı zamanda USER'dır). ◐ = izin anahtarına bağlı; admin moderatör başına açıp kapatabilir.

| İşlem                                            | GUEST | USER |        BUSINESS        |                MODERATOR                 | ADMIN |
| ------------------------------------------------ | :---: | :--: | :--------------------: | :--------------------------------------: | :---: |
| Yayındaki mekan/etkinlik, arama, harita          |  ✅   |  ✅  |           ✅           |                    ✅                    |  ✅   |
| Favori                                           |  ❌   |  ✅  |           ✅           |                    ✅                    |  ✅   |
| Yorum + puan (mekan başına 1)                    |  ❌   |  ✅  | ✅ (kendi mekanına ❌) |                    ✅                    |  ✅   |
| Fotoğraf yükleme (onay sonrası yayın)            |  ❌   |  ✅  |           ✅           |                    ✅                    |  ✅   |
| Mekan önerme, şikayet                            |  ❌   |  ✅  |           ✅           |                    ✅                    |  ✅   |
| İşletme hesabı açma, sahiplik başvurusu          |  ❌   |  ✅  |           ✅           |                    ✅                    |  ✅   |
| Kendi mekanında telefon/web/saat/fiyat/olanak    |  ❌   |  ❌  |           ✅           |                    —                     |  ✅   |
| Kendi mekanında ad/adres/konum/kategori/açıklama |  ❌   |  ❌  |      talep → onay      |                    —                     |  ✅   |
| Kampanya                                         |  ❌   |  ❌  |      ✅ (onaylı)       |          ◐ `campaigns.moderate`          |  ✅   |
| Yoruma işletme yanıtı                            |  ❌   |  ❌  |           ✅           |                    ❌                    |  ✅   |
| Yorum / fotoğraf denetimi                        |  ❌   |  ❌  |           ❌           | ◐ `reviews.moderate` / `photos.moderate` |  ✅   |
| Şikayet işleme                                   |  ❌   |  ❌  |           ❌           |            ◐ `reports.handle`            |  ✅   |
| Mekan / etkinlik yönetimi                        |  ❌   |  ❌  |           ❌           |   ◐ `places.manage` / `events.manage`    |  ✅   |
| Sahiplik başvurusu onayı                         |  ❌   |  ❌  |           ❌           |  ◐ `claims.review` (varsayılan kapalı)   |  ✅   |
| Kullanıcı yasaklama                              |  ❌   |  ❌  |           ❌           |      ◐ `users.ban` (personel hariç)      |  ✅   |
| Kategori/ilçe, reklam, ödeme, rol yönetimi       |  ❌   |  ❌  |           ❌           |             ❌ (admin_only)              |  ✅   |
| Audit log                                        |  ❌   |  ❌  |           ❌           |                    ❌                    |  ✅   |

İşletme içi roller (`business_members.role`): `owner` > `manager` > `editor`. Ödemeleri ve sahiplik başvurularını yalnızca owner görür/yapar.

## Uygulama

- Yardımcılar: `private.has_role`, `private.has_permission`, `private.is_business_member`, `private.owns_place`, `private.is_banned`.
- Politikalarda fonksiyonlar `(select ...)` içinde çağrılır (satır başına değil, sorgu başına bir kez değerlendirilir).
- Moderatör izni = `role_permissions` + kişi bazlı `user_permission_overrides` (granted=false ile kaldırılır). `admin_only` izinler moderatöre hiçbir şekilde verilemez.

## Testler

`supabase/tests/database/` — her rol için izin **ve** ret senaryoları (78 test):
misafir, kullanıcı, işletme (sahiplik akışı dahil), moderatör (izin kısıtlama dahil), admin, arama/çalışma saatleri ve şema güvenliği.
