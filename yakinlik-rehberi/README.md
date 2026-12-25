# Yakınlık Rehberi

Yönetim panelinden eklenen mekânları, ziyaretçinin GPS konumuna göre en yakından en uzağa sıralayan
web uygulaması. PHP 8.1+ ve MySQL 8 / MariaDB 10.5+; başka bağımlılığı yoktur.
Mimari ve güvenlik kararları: [docs/MIMARI.md](docs/MIMARI.md)

## Sunucuya kurulum

**Kolay yol:** `bash bin/paketle.sh` bir zip ve tek kullanımlık kurulum anahtarı üretir. Zip'i site
klasöründe açın, `https://siteniz/kur.php` sayfasını doldurun. Aşağıdaki adımlar elle kurulum içindir.

Gereken PHP eklentileri: `pdo_mysql`, `mbstring`, `gd` (WebP destekli), `exif`, `fileinfo`.
Konum izni tarayıcılarda yalnızca **https** ile çalışır; alan adının SSL sertifikası açık olmalıdır.

1. Bu klasörün tamamını sunucuya yükleyin. Mümkünse alan adının kök klasörünü `public/` yapın.
   Değiştiremiyorsanız (paylaşımlı hosting) dosyaları doğrudan `public_html` içine koyun;
   `.htaccess` istekleri `public/` klasörüne yönlendirir, diğer dosyalar web'den açılamaz.
2. Hosting panelinden bir MySQL veritabanı ve kullanıcı oluşturun.
3. `.env.example` dosyasını `.env` adıyla kopyalayıp `APP_URL` ve `DB_...` değerlerini yazın.
4. Tabloları kurun: `php bin/kur.php`. SSH yoksa phpMyAdmin'de `database/schema.sql` dosyasını içe aktarın.
5. `public/uploads/` klasörünün yazılabilir olduğunu denetleyin.
6. Yöneticiyi oluşturun:
   - SSH ile: `php bin/yonetici.php kullanici-adi`
   - Tarayıcıdan: `.env` içindeki `KURULUM_ANAHTARI` satırına rastgele uzun bir metin yazıp
     `https://siteniz/yonetim/kurulum` adresini açın. Hesap oluşunca sayfa kapanır.
7. İsteğe bağlı: `php bin/ornek-veri.php` 27 gerçek Ankara noktasını ekler (aşağıya bakın).

Yönetim paneli: `/yonetim`. Parolayı unutursanız `php bin/yonetici.php kullanici-adi` yeniden belirler.

Nginx kullanıyorsanız `.htaccess` okunmaz; kök klasör `public/` olmalı ve şu kurallar eklenmelidir:

```nginx
client_max_body_size 16m;
location / { try_files $uri /index.php$is_args$args; }
location /uploads/ { location ~ \.php$ { return 403; } }
location = /index.php { include fastcgi_params; fastcgi_param SCRIPT_FILENAME $document_root/index.php; fastcgi_pass unix:/run/php/php-fpm.sock; }
```

## Başlangıç mekânları

`database/seed/mekanlar.json` gerçek yerlerdir. Koordinatlar OpenStreetMap'ten alınmıştır; büyük
parklarda nokta giriş kapısı değil alanın ortasıdır, yayına almadan önce panelden denetleyin.
Dokuzunun Wikimedia Commons'tan açık lisanslı fotoğrafı vardır; lisans gereği fotoğrafçı adı detay
sayfasında yazar, silmeyin. Kahvaltı, restoran ve kafe kategorileri bilerek boştur: hangi işletmenin önerileceği editoryal karardır.

## Yerelde çalıştırma

```bash
cp .env.example .env      # DB_USER ve DB_PASS değerlerini yazın
php bin/kur.php && php bin/ornek-veri.php && php bin/yonetici.php yonetici
PHP_CLI_SERVER_WORKERS=4 php -S localhost:8080 -t public public/index.php
```

## Testler

Testler `places` tablosunu boşaltır; bu yüzden yalnızca adı `_test` ile biten veritabanıyla çalışır.

```bash
TEST_DB_NAME=yakinlik_test php tests/calistir.php

# Uçtan uca (Playwright gerekir; veritabanı boş olmalı)
DB_NAME=yakinlik_test APP_URL=http://localhost:8081 KURULUM_ANAHTARI=test-kurulum-anahtari \
  php -S localhost:8081 -t public public/index.php &
KURULUM_ANAHTARI=test-kurulum-anahtari node tests/uctan-uca.cjs
```

## Harita karoları

Varsayılan karolar OpenStreetMap'in ücretsiz sunucusundan gelir; düşük trafikte uygundur. Ziyaretçi
sayısı artınca `.env` içindeki `HARITA_KARO_URL` satırına ücretli bir sağlayıcının adresini yazın.
