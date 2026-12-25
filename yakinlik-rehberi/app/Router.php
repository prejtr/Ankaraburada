<?php

declare(strict_types=1);

namespace App;

use App\Controllers\AdminController;
use App\Controllers\ApiController;
use App\Controllers\SiteController;

final class Router
{
    /** [yöntem, desen, [sınıf, metot]] */
    private const YOLLAR = [
        ['GET', '#^/$#', [SiteController::class, 'liste']],
        ['GET', '#^/kategori/([a-z0-9-]+)$#', [SiteController::class, 'kategori']],
        ['GET', '#^/ilce/([a-z0-9-]+)$#', [SiteController::class, 'ilce']],
        ['GET', '#^/mekan/([a-z0-9-]+)$#', [SiteController::class, 'mekan']],
        ['GET', '#^/sitemap\.xml$#', [SiteController::class, 'siteHaritasi']],
        ['GET', '#^/robots\.txt$#', [SiteController::class, 'robots']],
        ['POST', '#^/api/mekanlar$#', [ApiController::class, 'mekanlar']],
        ['POST', '#^/api/harita$#', [ApiController::class, 'harita']],
        ['GET', '#^/yonetim$#', [AdminController::class, 'liste']],
        ['GET', '#^/yonetim/giris$#', [AdminController::class, 'girisFormu']],
        ['POST', '#^/yonetim/giris$#', [AdminController::class, 'giris']],
        ['POST', '#^/yonetim/cikis$#', [AdminController::class, 'cikis']],
        ['GET', '#^/yonetim/kurulum$#', [AdminController::class, 'kurulumFormu']],
        ['POST', '#^/yonetim/kurulum$#', [AdminController::class, 'kurulum']],
        ['GET', '#^/yonetim/parola$#', [AdminController::class, 'parolaFormu']],
        ['POST', '#^/yonetim/parola$#', [AdminController::class, 'parola']],
        ['GET', '#^/yonetim/mekan/yeni$#', [AdminController::class, 'yeni']],
        ['POST', '#^/yonetim/mekan/yeni$#', [AdminController::class, 'ekle']],
        ['GET', '#^/yonetim/mekan/(\d{1,9})$#', [AdminController::class, 'duzenle']],
        ['POST', '#^/yonetim/mekan/(\d{1,9})$#', [AdminController::class, 'guncelle']],
        ['POST', '#^/yonetim/mekan/(\d{1,9})/sil$#', [AdminController::class, 'sil']],
    ];

    public static function calistir(): void
    {
        $tam = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
        $yol = taban() !== '' && str_starts_with($tam . '/', taban() . '/') ? substr($tam, strlen(taban())) : $tam;
        $yol = '/' . ltrim($yol, '/');
        $yontem = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $okuma = $yontem === 'GET' || $yontem === 'HEAD';
        $yonetim = $yol === '/yonetim' || str_starts_with($yol, '/yonetim/');
        Http::basliklar($yonetim);

        if (str_starts_with(Env::al('APP_URL'), 'https://') && !Http::guvenli()) {
            header('Location: ' . tamAdres($yol) . (($_SERVER['QUERY_STRING'] ?? '') !== '' ? '?' . $_SERVER['QUERY_STRING'] : ''), true, 301);
            return;
        }
        if ($okuma && $yol !== '/' && str_ends_with($yol, '/')) {
            Http::yonlendir(rtrim($yol, '/'), 301);
            return;
        }

        $baskaYontem = false;
        foreach (self::YOLLAR as [$y, $desen, [$sinif, $metot]]) {
            if (preg_match($desen, $yol, $e)) {
                if ($y === $yontem || ($y === 'GET' && $okuma)) {
                    $denetleyici = new $sinif();
                    if ($denetleyici instanceof AdminController && !$denetleyici->hazirla($metot)) {
                        return;
                    }
                    $denetleyici->$metot(...array_slice($e, 1));
                    return;
                }
                $baskaYontem = true;
            }
        }
        if ($baskaYontem) {
            Http::html('Bu adres bu yöntemi desteklemiyor.', 405);
            return;
        }
        SiteController::bulunamadi();
    }
}
