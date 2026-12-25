<?php

declare(strict_types=1);

namespace App;

final class Http
{
    public static function guvenli(): bool
    {
        return (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off')
            || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    }

    public static function basliklar(bool $yonetim): void
    {
        $karo = parse_url(Env::al('HARITA_KARO_URL', 'https://tile.openstreetmap.org'));
        // "{s}.ornek.com" gibi alt alan adlı karo adresleri için joker
        $karoKonak = ($karo['scheme'] ?? 'https') . '://' . str_replace('{s}', '*', $karo['host'] ?? '');
        header('Content-Security-Policy: ' . implode('; ', [
            "default-src 'self'",
            "img-src 'self' data: blob: $karoKonak",
            "connect-src 'self'" . ($yonetim ? ' https://nominatim.openstreetmap.org' : ''),
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        ]));
        header('X-Frame-Options: DENY');
        header('X-Content-Type-Options: nosniff');
        // Karo sunucusu geçerli bir Referer ister; yalnızca alan adı gider, sayfa yolu gitmez.
        header('Referrer-Policy: strict-origin-when-cross-origin');
        header('Permissions-Policy: geolocation=(self), camera=(), microphone=()');
        if (self::guvenli()) {
            header('Strict-Transport-Security: max-age=31536000');
        }
        header_remove('X-Powered-By');
        if ($yonetim) {
            header('Cache-Control: no-store');
            header('X-Robots-Tag: noindex, nofollow');
        }
    }

    public static function html(string $govde, int $kod = 200): void
    {
        http_response_code($kod);
        header('Content-Type: text/html; charset=utf-8');
        echo $govde;
    }

    /** @param array<string, mixed> $veri */
    public static function json(array $veri, int $kod = 200): void
    {
        http_response_code($kod);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($veri, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    public static function yonlendir(string $yol, int $kod = 303): void
    {
        header('Location: ' . yol($yol), true, $kod);
    }

    /** Dizi gönderilse bile her zaman metin döner. */
    public static function metin(array $kaynak, string $ad, int $enCok = 5000): string
    {
        $deger = $kaynak[$ad] ?? '';
        if (!is_scalar($deger)) {
            return '';
        }
        $deger = mb_scrub((string) $deger, 'UTF-8');
        return mb_substr(trim(str_replace("\0", '', $deger)), 0, $enCok);
    }
}
