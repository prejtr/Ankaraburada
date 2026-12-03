# Abonelik ve ödeme

> **Durum (Aşama 10):** paketler, talepler, abonelik yaşam döngüsü, ödeme ve fatura kayıtları
> **gerçek veriyle çalışır**, ama **online ödeme yoktur**. Ödeme havale/EFT ile panel dışında
> alınır, yönetim panelinde elle işaretlenir. Ödeme sağlayıcısı (ör. iyzico, PayTR, Stripe)
> kullanıcının onayı ve üye işyeri hesabı olmadan bağlanmayacaktır.
>
> **Fiyatlar kullanıcının kararıdır.** Veritabanında yalnızca ücretsiz paket vardır; ücretli
> paketleri yönetim panelinden (`Gelir → Paketler`) siz tanımlarsınız.

## Elle ödeme akışı

```
İşletme sahibi                Yönetim paneli (billing.manage)          Sistem
──────────────                ───────────────────────────────          ──────
Paket → "Bu paketi talep et"  →  Paket talepleri kuyruğu
  (not: fatura bilgisi vb.)      Onayla (süre: ay)                  →  abonelik "active" (hemen)
                                                                       ödeme kaydı "bekliyor"
                                                                       sahibe bildirim
Havale/EFT yapar (panel dışı)  →  Ödemeler → referans + "Ödendi"    →  paid_at, sahibe bildirim
                                  Faturayı e-Arşiv'de keser,
                                  numarasını girer                  →  invoices (issued)
Paket sayfasında ödeme ve
fatura numarasını görür
```

- Tutar = paket fiyatı × ay (aylık) ya da fiyat × başlayan yıl (yıllık). Elle başlatmada tutar
  serbesttir; boş bırakılırsa ödeme kaydı açılmaz (ücretsiz/deneme).
- Talep yalnızca **sahip** tarafından, yalnızca **herkese açık, aktif, ücretli** paket için
  yapılabilir; yeni talep öncekini iptal eder. Gizli paketler yalnızca elle atanır.
- Ödeme ve fatura geçmişini yalnızca sahip görür; yönetici paketi ve süreyi görür.
- Yönetici paneli: elle abonelik başlatma (deneme seçeneğiyle), uzatma, dönem sonunda ya da
  hemen kapatma; ödeme durumları `pending → succeeded | failed`, `succeeded → refunded`.
- Fatura numarası yalnızca ödenmiş kayda girilir; değiştirilirse eski kayıt `cancelled` olur.
  Fatura PDF'i bu sistemde üretilmez (e-Arşiv/e-Fatura entegratörünüzde kesilir).

## Abonelik yaşam döngüsü

| Durum                 | Anlamı                                   | Paket özellikleri |
| --------------------- | ---------------------------------------- | ----------------- |
| `trialing` / `active` | dönem sürüyor                            | açık              |
| `past_due`            | dönem bitti, yenileme yok; 3 gün ek süre | açık              |
| `canceled`            | sahip/admin "dönem sonunda kapat" dedi   | kapalı (ücretsiz) |
| `expired`             | ek süre de bitti                         | kapalı (ücretsiz) |

Geçişleri `ab-expire-promotions` (15 dakikada bir) yapar ve sahibe bildirim gönderir
(`subscription.past_due`, `subscription.ended`, `subscription.expired`). Otomatik çekim yoktur;
uzatma admin tarafından yapılır (`admin_extend_subscription`) ve aboneliği yeniden `active` yapar.

## Sağlayıcı entegrasyon planı (onaydan sonra)

Seçim ve üye işyeri hesabı kullanıcıdan gelecek. Tasarım sağlayıcıdan bağımsızdır:

1. **Ödeme başlatma:** yeni bir Edge Function (`checkout`) sahibin oturumunu doğrular, bekleyen
   ödeme kaydı için sağlayıcıda ödeme formu/oturumu açar. Kart bilgisi hiçbir zaman bizim
   sunucumuza ya da uygulamaya gelmez (sağlayıcının barındırdığı form / 3D Secure).
2. **Webhook:** `payment-webhook` Edge Function'ı imzayı sağlayıcının gizli anahtarıyla doğrular,
   ham olayı `payment_provider_events` tablosuna (`provider`, `event_id` tekil) yazar, ardından
   aynı geçişleri yapan bir `private` fonksiyonla ödemeyi `succeeded/failed` yapar. Tekrarlanan
   olay tekil indeks sayesinde etkisizdir.
3. **Yenileme:** sağlayıcı aboneliği/kart saklama destekliyorsa dönem sonu çekim sonucu webhook ile
   gelir; desteklemiyorsa bugünkü elle akış sürer.
4. **Şema:** `payments.provider` ve `business_subscriptions.provider` kontrol kısıtına sağlayıcı
   adı eklenir; gizli anahtarlar yalnızca Edge Function ortamında (`supabase secrets set`) durur.
5. **Mobil:** uygulamada işletme ödemesi yoktur (işletme paneli web'dedir). Uygulama içi dijital
   içerik satışı planlanmadığı için App Store / Google Play ödeme kuralları bu akışı etkilemez.

## Kullanıcıdan gelmesi gerekenler

- Paket adları, içerikleri ve fiyatları (KDV dahil/hariç kararı dahil).
- Banka hesabı (IBAN) ve havale açıklama formatı; fatura kesen entegratör.
- Online ödeme istenirse sağlayıcı seçimi ve üye işyeri hesabı; mesafeli satış sözleşmesi ve
  ön bilgilendirme formu (hukukçu).
