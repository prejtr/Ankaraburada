<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Geo;
use App\Http;
use App\Lookup;
use App\PlaceRepository;

final class SiteController
{
    private const SEMA_TURU = [
        'kahvalti' => 'Restaurant', 'restoran' => 'Restaurant', 'kafe' => 'CafeOrCoffeeShop',
        'muzeler' => 'Museum', 'tarihi-yerler' => 'LandmarksOrHistoricalBuildings', 'parklar' => 'Park',
        'piknik-alanlari' => 'Park', 'etkinlik-alanlari' => 'EventVenue',
    ];

    public function liste(): void
    {
        $this->listele([]);
    }

    public function kategori(string $slug): void
    {
        isset(Lookup::kategoriler()[$slug]) ? $this->listele(['kategori' => $slug]) : self::bulunamadi();
    }

    public function ilce(string $slug): void
    {
        isset(Lookup::ilceler()[$slug]) ? $this->listele(['ilce' => $slug]) : self::bulunamadi();
    }

    private function listele(array $sabit): void
    {
        $suzgec = self::suzgec($sabit + $_GET);
        $sonuc = PlaceRepository::yakindakiler($suzgec, null);
        $baslik = self::baslik($suzgec);
        $asil = $suzgec['kategori'] ? 'kategori/' . $suzgec['kategori'] : ($suzgec['ilce'] ? 'ilce/' . $suzgec['ilce'] : '/');
        $sade = $suzgec['kategori'] === '' && $suzgec['ilce'] === '';
        Http::html(gorunum('public/liste', [
            'suzgec' => $suzgec,
            'sonuc' => $sonuc,
            'baslik' => $baslik,
            'sayfaBasligi' => $sade ? 'Ankara Burada: Yakınındaki yerleri keşfet' : "$baslik | Ankara Burada",
            'aciklama' => $sade
                ? "Ankara'daki kahvaltı mekânları, restoranlar, kafeler, müzeler ve parklar: bulunduğun yere en yakından en uzağa."
                : "$baslik: bulunduğun yere uzaklıkları, harita ve yol tarifi. Ankara Burada yakınlık rehberi.",
            'asilAdres' => tamAdres($asil),
            'dizine' => $sade || ($sonuc['toplam'] > 0 && $suzgec['q'] === ''),
            'harita' => ($_GET['gorunum'] ?? '') === 'harita',
        ]));
    }

    public function mekan(string $slug): void
    {
        $mekan = PlaceRepository::slugIle($slug);
        if (!$mekan) {
            self::bulunamadi('Bu mekân bulunamadı. Kaldırılmış ya da adresi yanlış olabilir.');
            return;
        }
        $lat = (float) $mekan['lat'];
        $lng = (float) $mekan['lng'];
        $adres = tamAdres('mekan/' . $mekan['slug']);
        $gorsel = $mekan['photo'] ? tamAdres("uploads/{$mekan['photo']}-og.jpg") : null;
        $sema = [
            '@context' => 'https://schema.org',
            '@graph' => [
                array_filter([
                    '@type' => self::SEMA_TURU[$mekan['kategori_slug']] ?? 'TouristAttraction',
                    '@id' => "$adres#mekan",
                    'name' => $mekan['name'],
                    'description' => $mekan['summary'],
                    'url' => $adres,
                    'image' => $gorsel,
                    'address' => array_filter([
                        '@type' => 'PostalAddress',
                        'streetAddress' => $mekan['address'],
                        'addressLocality' => $mekan['ilce'],
                        'addressRegion' => 'Ankara',
                        'addressCountry' => 'TR',
                    ]),
                    'geo' => ['@type' => 'GeoCoordinates', 'latitude' => $lat, 'longitude' => $lng],
                ]),
                [
                    '@type' => 'BreadcrumbList',
                    'itemListElement' => [
                        ['@type' => 'ListItem', 'position' => 1, 'name' => 'Ankara Burada', 'item' => tamAdres()],
                        ['@type' => 'ListItem', 'position' => 2, 'name' => $mekan['kategori'], 'item' => tamAdres('kategori/' . $mekan['kategori_slug'])],
                        ['@type' => 'ListItem', 'position' => 3, 'name' => $mekan['name'], 'item' => $adres],
                    ],
                ],
            ],
        ];
        Http::html(gorunum('public/mekan', [
            'mekan' => $mekan,
            'yakinlar' => PlaceRepository::komsular($mekan),
            'tarif' => Geo::yolTarifi($lat, $lng, $mekan['name']),
            'sayfaBasligi' => "{$mekan['name']}, {$mekan['ilce']} | Ankara Burada",
            'aciklama' => $mekan['summary'],
            'asilAdres' => $adres,
            'dizine' => true,
            'ogGorsel' => $gorsel,
            // JSON_HEX_TAG: metindeki "</script>" etiketi kapatamasın.
            'sema' => json_encode($sema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_THROW_ON_ERROR),
        ]));
    }

    public function siteHaritasi(): void
    {
        header('Content-Type: application/xml; charset=utf-8');
        echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
        $yaz = static function (string $yol, ?string $tarih = null): void {
            echo '<url><loc>' . e(tamAdres($yol)) . '</loc>' . ($tarih ? '<lastmod>' . substr($tarih, 0, 10) . '</lastmod>' : '') . "</url>\n";
        };
        $yaz('/');
        foreach (['kategori' => Lookup::kategoriler(), 'ilce' => Lookup::ilceler()] as $tur => $liste) {
            foreach ($liste as $slug => $kayit) {
                if ($kayit['adet'] > 0) {
                    $yaz("$tur/$slug");
                }
            }
        }
        foreach (PlaceRepository::siteHaritasi() as $mekan) {
            $yaz('mekan/' . $mekan['slug'], $mekan['updated_at']);
        }
        echo '</urlset>';
    }

    public function robots(): void
    {
        header('Content-Type: text/plain; charset=utf-8');
        echo "User-agent: *\nDisallow: " . yol('yonetim') . "\nDisallow: " . yol('api/') . "\n\nSitemap: " . tamAdres('sitemap.xml') . "\n";
    }

    public static function bulunamadi(string $mesaj = 'Aradığın sayfa bulunamadı.'): void
    {
        Http::html(gorunum('public/bulunamadi', [
            'mesaj' => $mesaj, 'sayfaBasligi' => 'Sayfa bulunamadı | Ankara Burada', 'aciklama' => $mesaj, 'asilAdres' => null, 'dizine' => false,
        ]), 404);
    }

    /** Dışarıdan gelen süzgeci doğrular; tanınmayan değerler yok sayılır. */
    public static function suzgec(array $ham): array
    {
        $kategori = Http::metin($ham, 'kategori', 60);
        $ilce = Http::metin($ham, 'ilce', 60);
        $mesafe = (int) Http::metin($ham, 'mesafe', 5);
        return [
            'kategori' => isset(Lookup::kategoriler()[$kategori]) ? $kategori : '',
            'ilce' => isset(Lookup::ilceler()[$ilce]) ? $ilce : '',
            'q' => Http::metin($ham, 'q', 80),
            'mesafe' => in_array($mesafe, Geo::MESAFELER_KM, true) ? $mesafe : 0,
        ];
    }

    public static function baslik(array $suzgec): string
    {
        $kategori = Lookup::kategoriler()[$suzgec['kategori']]['title'] ?? null;
        $ilce = Lookup::ilceler()[$suzgec['ilce']]['name'] ?? null;
        return match (true) {
            $kategori && $ilce => "$ilce: " . mb_strtolower(strtr($kategori, ['İ' => 'i', 'I' => 'ı'])),
            (bool) $kategori => $kategori,
            (bool) $ilce => "$ilce ilçesindeki yerler",
            default => 'Yakınındaki yerler',
        };
    }
}
