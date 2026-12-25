<?php

use App\Geo;

/** Mekân kartı. Değişkenler: $m (mekân), $hemen? (ekranın üstündeyse görseli geciktirme) */
$tarif = Geo::yolTarifi((float) $m['lat'], (float) $m['lng'], $m['name']);
$adres = yol('mekan/' . $m['slug']);
?>
<article class="kart">
  <a class="kart-foto" href="<?= e($adres) ?>" tabindex="-1" aria-hidden="true">
    <?php if ($m['photo']): ?>
    <img src="<?= e(foto($m['photo'], 's')) ?>" width="640" height="480" alt=""<?= empty($hemen) ? ' loading="lazy"' : ' fetchpriority="high"' ?> decoding="async">
    <?php else: ?>
    <?= ikon($m['ikon']) ?>
    <?php endif ?>
  </a>
  <div class="kart-govde">
    <div class="kart-bas">
      <h3><a href="<?= e($adres) ?>"><?= e($m['name']) ?></a></h3>
      <?php if (($m['mesafe_m'] ?? null) !== null): ?>
      <p class="mesafe"><?= e(Geo::mesafeMetni((float) $m['mesafe_m'])) ?></p>
      <?php endif ?>
    </div>
    <p class="kart-tur"><?= e($m['kategori']) ?> · <?= e($m['ilce']) ?></p>
    <p class="kart-ozet"><?= e($m['summary']) ?></p>
    <div class="kart-dugmeler">
      <a class="dugme" href="<?= e($tarif['google']) ?>" target="_blank" rel="noopener" data-tarif="<?= e($m['name']) ?>" data-apple="<?= e($tarif['apple']) ?>"><?= ikon('navigation') ?>Yol tarifi</a>
      <a class="dugme ikincil" href="<?= e($adres) ?>">Detaylar</a>
    </div>
  </div>
</article>
