<?php

declare(strict_types=1);

namespace App;

/** Yüklenen görseli GD ile baştan üretir; asıl dosya hiçbir zaman web klasörüne girmez. */
final class PhotoStore
{
    private const EN_BUYUK_BAYT = 12 * 1024 * 1024;
    private const EN_COK_PIKSEL = 50_000_000;

    public static function klasor(): string
    {
        return Env::al('UPLOAD_DIR') ?: KOK . '/public/uploads';
    }

    /**
     * @return string uploads/ içindeki dosyaların ortak adı
     * @throws \DomainException kullanıcıya gösterilecek açıklamayla
     */
    public static function kaydet(string $gecici): string
    {
        $bilgi = @getimagesize($gecici);
        if (!$bilgi || !in_array($bilgi[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
            throw new \DomainException('Fotoğraf JPG, PNG veya WebP olmalı.');
        }
        if (filesize($gecici) > self::EN_BUYUK_BAYT || $bilgi[0] * $bilgi[1] > self::EN_COK_PIKSEL) {
            throw new \DomainException('Fotoğraf çok büyük. En fazla 12 MB ve 50 megapiksel yükleyebilirsiniz.');
        }
        if ($bilgi[0] < 400 || $bilgi[1] < 300) {
            throw new \DomainException('Fotoğraf çok küçük. En az 400×300 piksel olmalı.');
        }
        ini_set('memory_limit', '512M');
        $resim = @imagecreatefromstring((string) file_get_contents($gecici));
        if (!$resim) {
            throw new \DomainException('Fotoğraf açılamadı. Dosya bozuk olabilir.');
        }
        imagepalettetotruecolor($resim);
        $resim = self::yonuDuzelt($resim, $gecici, $bilgi[2]);

        $ad = bin2hex(random_bytes(8));
        $yol = self::klasor() . "/$ad";
        $tamam = imagewebp(self::kucult($resim, 1400, 1400), "$yol-l.webp", 80)
            && imagewebp(self::kirp($resim, 640, 480), "$yol-s.webp", 76)
            && imagejpeg(self::kirp($resim, 1200, 630), "$yol-og.jpg", 82);
        if (!$tamam) {
            self::sil($ad);
            throw new \DomainException('Fotoğraf kaydedilemedi. uploads klasörünün yazma izni olduğundan emin olun.');
        }
        return $ad;
    }

    public static function sil(?string $ad): void
    {
        if (!$ad || !preg_match('/^[a-f0-9]{16}$/', $ad)) {
            return;
        }
        foreach (['l.webp', 's.webp', 'og.jpg'] as $son) {
            @unlink(self::klasor() . "/$ad-$son");
        }
    }

    private static function yonuDuzelt(\GdImage $resim, string $dosya, int $tur): \GdImage
    {
        if ($tur !== IMAGETYPE_JPEG || !function_exists('exif_read_data')) {
            return $resim;
        }
        $aci = match ((int) (@exif_read_data($dosya)['Orientation'] ?? 1)) {
            3 => 180, 6 => -90, 8 => 90, default => 0,
        };
        return $aci ? (imagerotate($resim, $aci, 0) ?: $resim) : $resim;
    }

    private static function kucult(\GdImage $resim, int $enCokG, int $enCokY): \GdImage
    {
        $oran = min(1, $enCokG / imagesx($resim), $enCokY / imagesy($resim));
        return self::ornekle($resim, 0, 0, imagesx($resim), imagesy($resim), (int) round(imagesx($resim) * $oran), (int) round(imagesy($resim) * $oran));
    }

    /** Ortadan kırparak tam verilen boyuta getirir. */
    private static function kirp(\GdImage $resim, int $g, int $y): \GdImage
    {
        $oran = min(imagesx($resim) / $g, imagesy($resim) / $y);
        $kg = (int) round($g * $oran);
        $ky = (int) round($y * $oran);
        return self::ornekle($resim, intdiv(imagesx($resim) - $kg, 2), intdiv(imagesy($resim) - $ky, 2), $kg, $ky, $g, $y);
    }

    private static function ornekle(\GdImage $kaynak, int $x, int $y, int $kg, int $ky, int $g, int $yuk): \GdImage
    {
        $hedef = imagecreatetruecolor($g, $yuk);
        imagefill($hedef, 0, 0, imagecolorallocate($hedef, 255, 255, 255));
        imagecopyresampled($hedef, $kaynak, 0, 0, $x, $y, $g, $yuk, $kg, $ky);
        return $hedef;
    }
}
