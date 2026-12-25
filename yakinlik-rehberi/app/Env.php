<?php

declare(strict_types=1);

namespace App;

/** Basit .env okuyucu. Sunucuda tanımlı ortam değişkenleri dosyadakinden önce gelir. */
final class Env
{
    /** @var array<string, string> */
    private static array $degerler = [];

    public static function yukle(string $dosya): void
    {
        if (!is_file($dosya)) {
            return;
        }
        foreach (file($dosya, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $satir) {
            $satir = trim($satir);
            if ($satir === '' || $satir[0] === '#' || !str_contains($satir, '=')) {
                continue;
            }
            [$ad, $deger] = array_map('trim', explode('=', $satir, 2));
            if (strlen($deger) >= 2 && in_array($deger[0], ['"', "'"], true) && $deger[-1] === $deger[0]) {
                $deger = substr($deger, 1, -1);
            }
            self::$degerler[$ad] = $deger;
        }
    }

    public static function ata(string $ad, string $deger): void
    {
        self::$degerler[$ad] = $deger;
    }

    public static function al(string $ad, string $varsayilan = ''): string
    {
        $ortam = getenv($ad);
        if ($ortam !== false) {
            return $ortam;
        }
        $deger = self::$degerler[$ad] ?? '';
        return $deger !== '' ? $deger : $varsayilan;
    }
}
