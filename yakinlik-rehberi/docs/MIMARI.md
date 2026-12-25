# Mimari

## Kararlar

| Konu       | Karar                                                        | Neden                                                                   |
| ---------- | ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Backend    | Çerçevesiz PHP 8.1+, Composer bağımlılığı yok                | Paylaşımlı hosting dahil her yerde dosya kopyalayarak kurulur           |
| Veritabanı | MySQL 8 / MariaDB 10.5+, PDO, gerçek prepared statement      | SQL enjeksiyonuna kapalı                                                |
| Mesafe     | Haversine, SQL içinde, sınır kutusu ön filtresiyle           | Sıralama ve sayfalama veritabanında yapılır, tüm liste tarayıcıya inmez |
| Arayüz     | Sunucuda üretilen HTML + tek küçük JS dosyası                | SEO ve hızlı ilk açılış; kart şablonu tek yerde (`_kart.php`)           |
| Harita     | Leaflet (sitenin kendi sunucusundan), OpenStreetMap karoları | API anahtarı ve ücret yok; yalnızca harita açılınca yüklenir            |

## Klasörler

```
public/       Web kökü: index.php (tek giriş), assets/, uploads/
app/          Sınıflar, denetleyiciler, görünümler (web'den erişilemez)
database/     schema.sql (tablolar + kategoriler + ilçeler), seed/ (başlangıç mekânları)
bin/          Komut satırı: kur.php, yonetici.php, ornek-veri.php
tests/        calistir.php (birim + veritabanı), uctan-uca.cjs (tarayıcı)
```

## Akış

```
Tarayıcı ── konum izni ──> enlem/boylam (yalnızca cihazda saklanır)
   │ POST /api/mekanlar {lat, lng, mesafe, kategori, ilce, q, sayfa}
   ▼
index.php → Router → ApiController → PlaceRepository
                                        1. sınır kutusu (indeksli lat/lng aralığı)
                                        2. Haversine ile kesin mesafe
                                        3. mesafeye göre sırala, sayfala
   ◀── {toplam, devam, html}  (kartlar sunucuda _kart.php ile çizilir)
```

Koordinatlar bilerek POST gövdesinde gider: adres satırına, dolayısıyla sunucu erişim
kayıtlarına ve tarayıcı geçmişine düşmez. Sunucu ziyaretçi konumunu hiçbir yere yazmaz.

## Tablolar

- `categories`: 10 sabit kategori
- `districts`: 25 ilçe ve merkez koordinatları (elle konum seçimi için)
- `places`: mekânlar; `(is_published, lat, lng)` indeksi yakınlık sorgusu içindir,
  `search_name` Türkçe karakterlerden arındırılmış addır ("anitkabir" → "Anıtkabir")
- `admins`, `login_attempts`: yönetici hesapları ve deneme sınırlaması

## Adresler

| Adres                                    | İş                                             |
| ---------------------------------------- | ---------------------------------------------- |
| `/`, `/kategori/{slug}`, `/ilce/{slug}`  | Liste ve harita                                |
| `/mekan/{slug}`                          | SEO uyumlu detay sayfası (JSON-LD, Open Graph) |
| `POST /api/mekanlar`, `POST /api/harita` | Kart listesi, harita işaretleri                |
| `/sitemap.xml`, `/robots.txt`            | Arama motorları                                |
| `/yonetim/...`                           | Yönetim paneli                                 |

## Güvenlik

- Parolalar `password_hash`; oturum kimliği girişte yenilenir; çerez `HttpOnly`, `SameSite=Strict`,
  HTTPS'te `Secure`; 2 saat hareketsizlikte oturum kapanır; parola değişince diğer oturumlar düşer.
- Tüm yönetim formlarında CSRF anahtarı. 15 dakikada 5 hatalı girişten sonra bekletme.
- Yüklenen fotoğraf olduğu gibi saklanmaz: GD ile yeniden üretilir (gömülü kod ve EXIF konumu gider),
  rastgele ad alır; `uploads/` içinde PHP çalışmaz.
- Sıkı Content-Security-Policy (satır içi betik yok), `X-Frame-Options`, `nosniff`.
