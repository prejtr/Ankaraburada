<?php

declare(strict_types=1);

use App\Env;

/** HTML çıktısı için kaçış. Görünümlerde her değişken bundan geçer. */
function e(string|int|float|null $deger): string
{
    return htmlspecialchars((string) $deger, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Site bir alt klasördeyse o klasör ("/rehber"), değilse boş metin. */
function taban(): string
{
    static $taban = null;
    return $taban ??= rtrim((string) parse_url(Env::al('APP_URL'), PHP_URL_PATH), '/');
}

function yol(string $yol = '/'): string
{
    return taban() . '/' . ltrim($yol, '/');
}

function tamAdres(string $yol = '/'): string
{
    return rtrim(Env::al('APP_URL', 'http://localhost:8080'), '/') . '/' . ltrim($yol, '/');
}

/** Dosya değişince adresi de değişir; böylece tarayıcı önbelleği uzun tutulabilir. */
function varlik(string $dosya): string
{
    $zaman = @filemtime(KOK . '/public/assets/' . $dosya) ?: 0;
    return yol('assets/' . $dosya) . '?v=' . base_convert((string) $zaman, 10, 36);
}

function ikon(string $ad, string $sinif = ''): string
{
    return '<svg class="ikon ' . e($sinif) . '" aria-hidden="true"><use href="' . e(varlik('icons.svg')) . '#' . e($ad) . '"/></svg>';
}

function foto(?string $ad, string $boy): ?string
{
    return $ad ? yol("uploads/$ad-$boy." . ($boy === 'og' ? 'jpg' : 'webp')) : null;
}

/**
 * Görünümü çalıştırıp HTML'ini döndürür. Alt çizgili adlar, görünüm değişkenleriyle çakışmasın diye.
 *
 * @param array<string, mixed> $__veri
 */
function gorunum(string $__dosya, array $__veri = []): string
{
    extract($__veri, EXTR_SKIP);
    ob_start();
    require KOK . '/app/Views/' . $__dosya . '.php';
    return (string) ob_get_clean();
}
