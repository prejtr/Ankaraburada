<?php

use App\Geo;

/** Kart dizisi; konum varsa araya mesafe grubu başlıkları girer. */
$halka = $oncekiHalka ?? '';
foreach ($kayitlar as $n => $m) {
    if (($m['mesafe_m'] ?? null) !== null) {
        $yeni = Geo::halka((float) $m['mesafe_m']);
        if ($yeni !== $halka) {
            echo '<h2 class="halka" data-halka="' . e($yeni) . '">' . e($yeni) . '</h2>';
            $halka = $yeni;
        }
    }
    echo gorunum('public/_kart', ['m' => $m, 'hemen' => !empty($ilkSayfa) && $n < 2]);
}
