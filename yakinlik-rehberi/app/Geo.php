<?php

declare(strict_types=1);

namespace App;

final class Geo
{
    public const DUNYA_YARICAPI_M = 6371008.8;
    public const MESAFELER_KM = [1, 3, 5, 10];

    /** Ankara ilinin sınır kutusu; yönetimde enlem/boylam karışmasını yakalar. */
    public const ANKARA = ['guney' => 38.6, 'kuzey' => 40.9, 'bati' => 30.7, 'dogu' => 34.2];

    /** İki nokta arası kuş uçuşu mesafe (metre). */
    public static function haversine(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $a = sin(deg2rad($lat2 - $lat1) / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin(deg2rad($lng2 - $lng1) / 2) ** 2;
        return 2 * self::DUNYA_YARICAPI_M * asin(min(1.0, sqrt($a)));
    }

    /**
     * Aynı formülün SQL karşılığı. Yer tutucu sırası: lat, lat, lng.
     */
    public static function haversineSql(string $lat = 'p.lat', string $lng = 'p.lng'): string
    {
        return '(2 * ' . self::DUNYA_YARICAPI_M . " * ASIN(SQRT(LEAST(1,
            POW(SIN(RADIANS($lat - ?) / 2), 2)
            + COS(RADIANS(?)) * COS(RADIANS($lat)) * POW(SIN(RADIANS($lng - ?) / 2), 2)))))";
    }

    /** Verilen yarıçapı tümüyle içeren enlem/boylam kutusu: [güney, kuzey, batı, doğu]. */
    public static function kutu(float $lat, float $lng, float $yaricapM): array
    {
        $dLat = rad2deg($yaricapM / self::DUNYA_YARICAPI_M);
        $dLng = rad2deg($yaricapM / (self::DUNYA_YARICAPI_M * max(0.01, cos(deg2rad($lat)))));
        // Kutunun köşesinde boylam payı biraz daha büyük gerekir; %1 güvenlik payı yeterli.
        return [$lat - $dLat * 1.01, $lat + $dLat * 1.01, $lng - $dLng * 1.01, $lng + $dLng * 1.01];
    }

    /** 847 → "850 m", 3420 → "3,4 km", 27300 → "27 km" (public/assets/app.js ile aynı kural). */
    public static function mesafeMetni(float $metre): string
    {
        $yuvarlak = max(10, (int) (round($metre / 10) * 10));
        if ($yuvarlak < 1000) {
            return $yuvarlak . ' m';
        }
        $km = $metre / 1000;
        return ($km < 9.95 ? str_replace('.', ',', (string) round($km, 1)) : (string) round($km)) . ' km';
    }

    /** Listede mesafe gruplarının başlığı. */
    public static function halka(float $metre): string
    {
        return match (true) {
            $metre <= 1000 => '1 km içinde',
            $metre <= 3000 => '1–3 km',
            $metre <= 5000 => '3–5 km',
            $metre <= 10000 => '5–10 km',
            default => '10 km ve ötesi',
        };
    }

    public static function gecerli(float $lat, float $lng): bool
    {
        return is_finite($lat) && is_finite($lng) && abs($lat) <= 90 && abs($lng) <= 180;
    }

    public static function ankarada(float $lat, float $lng): bool
    {
        return $lat >= self::ANKARA['guney'] && $lat <= self::ANKARA['kuzey']
            && $lng >= self::ANKARA['bati'] && $lng <= self::ANKARA['dogu'];
    }

    /** @return array{google: string, apple: string} */
    public static function yolTarifi(float $lat, float $lng, string $ad): array
    {
        return [
            'google' => "https://www.google.com/maps/dir/?api=1&destination=$lat,$lng",
            'apple' => "https://maps.apple.com/?daddr=$lat,$lng&q=" . rawurlencode($ad),
        ];
    }
}
