<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Geo;
use App\Http;
use App\PlaceRepository;

final class ApiController
{
    /** Kart listesi. Kartlar ilk açılıştaki şablonla sunucuda çizilir. */
    public function mekanlar(): void
    {
        [$suzgec, $konum, $ham] = $this->oku();
        $sayfa = min(1000, max(1, (int) Http::metin($ham, 'sayfa', 5)));
        $sonuc = PlaceRepository::yakindakiler($suzgec, $konum, $sayfa);
        Http::json([
            'toplam' => $sonuc['toplam'],
            'devam' => $sayfa * PlaceRepository::SAYFA_BOYU < $sonuc['toplam'],
            'baslik' => SiteController::baslik($suzgec),
            'enYakinM' => $sayfa === 1 && $konum && $sonuc['kayitlar'] ? (int) $sonuc['kayitlar'][0]['mesafe_m'] : null,
            'html' => gorunum('public/_kartlar', [
                'kayitlar' => $sonuc['kayitlar'],
                'oncekiHalka' => Http::metin($ham, 'halka', 30),
                'ilkSayfa' => $sayfa === 1,
            ]),
        ]);
    }

    public function harita(): void
    {
        [$suzgec, $konum] = $this->oku();
        Http::json(['mekanlar' => array_map(static fn (array $m) => [
            'ad' => $m['name'],
            'adres' => yol('mekan/' . $m['slug']),
            'kategori' => $m['kategori'],
            'ikon' => $m['ikon'],
            'ilce' => $m['ilce'],
            'ozet' => $m['summary'],
            'foto' => foto($m['photo'], 's'),
            'lat' => (float) $m['lat'],
            'lng' => (float) $m['lng'],
            'mesafe' => $m['mesafe_m'] === null ? null : Geo::mesafeMetni((float) $m['mesafe_m']),
        ], PlaceRepository::haritadakiler($suzgec, $konum))]);
    }

    /** @return array{0: array, 1: array{lat: float, lng: float}|null, 2: array} */
    private function oku(): array
    {
        $ham = json_decode((string) file_get_contents('php://input', length: 4096), true);
        $ham = is_array($ham) ? $ham : [];
        $lat = filter_var($ham['lat'] ?? null, FILTER_VALIDATE_FLOAT);
        $lng = filter_var($ham['lng'] ?? null, FILTER_VALIDATE_FLOAT);
        $konum = is_float($lat) && is_float($lng) && Geo::gecerli($lat, $lng) ? ['lat' => $lat, 'lng' => $lng] : null;
        return [SiteController::suzgec($ham), $konum, $ham];
    }
}
