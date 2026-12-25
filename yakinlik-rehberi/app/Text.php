<?php

declare(strict_types=1);

namespace App;

final class Text
{
    /** "Anıtkabir" → "anitkabir": arama ve adresler için Türkçe karaktersiz küçük harf. */
    public static function sade(string $metin): string
    {
        $metin = strtr($metin, [
            'İ' => 'i', 'I' => 'i', 'ı' => 'i', 'Ğ' => 'g', 'ğ' => 'g', 'Ü' => 'u', 'ü' => 'u',
            'Ş' => 's', 'ş' => 's', 'Ö' => 'o', 'ö' => 'o', 'Ç' => 'c', 'ç' => 'c',
            'Â' => 'a', 'â' => 'a', 'Î' => 'i', 'î' => 'i', 'Û' => 'u', 'û' => 'u',
        ]);
        // Ayrık yazılan aksanlar (macOS'ten kopyalanan "I" + nokta gibi) da atılır.
        $metin = (string) preg_replace('/\p{Mn}+/u', '', mb_strtolower($metin));
        return trim((string) preg_replace('/\s+/u', ' ', $metin));
    }

    public static function slug(string $metin): string
    {
        $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', self::sade($metin)), '-');
        return substr($slug, 0, 120) ?: 'mekan';
    }
}
