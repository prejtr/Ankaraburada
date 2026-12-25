<?php

use App\Env;

/** Ortak sayfa başı. Değişkenler: $sayfaBasligi, $aciklama, $asilAdres, $dizine, $ogGorsel?, $sema?, $aktif? */
$aktif ??= '';
?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($sayfaBasligi) ?></title>
<meta name="description" content="<?= e($aciklama) ?>">
<?php if (!$dizine): ?><meta name="robots" content="noindex, follow"><?php endif ?>
<?php if ($asilAdres): ?>
<link rel="canonical" href="<?= e($asilAdres) ?>">
<meta property="og:url" content="<?= e($asilAdres) ?>">
<?php endif ?>
<meta property="og:site_name" content="Ankara Burada">
<meta property="og:locale" content="tr_TR">
<meta property="og:type" content="website">
<meta property="og:title" content="<?= e($sayfaBasligi) ?>">
<meta property="og:description" content="<?= e($aciklama) ?>">
<?php if (!empty($ogGorsel)): ?>
<meta property="og:image" content="<?= e($ogGorsel) ?>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<?php endif ?>
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="<?= e(varlik('logo.svg')) ?>" type="image/svg+xml">
<link rel="icon" href="<?= e(varlik('icon.png')) ?>" sizes="64x64">
<link rel="apple-touch-icon" href="<?= e(varlik('apple-icon.png')) ?>">
<link rel="preload" href="<?= e(yol('assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2')) ?>" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= e(varlik('app.css')) ?>">
<script src="<?= e(varlik('app.js')) ?>" defer></script>
<?php if (!empty($sema)): ?><script type="application/ld+json"><?= $sema ?></script><?php endif ?>
</head>
<body data-taban="<?= e(taban()) ?>"
  data-karo="<?= e(Env::al('HARITA_KARO_URL', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png')) ?>"
  data-kaynak="<?= e(Env::al('HARITA_KAYNAK', '© OpenStreetMap katkıcıları')) ?>"
  data-leaflet="<?= e(varlik('vendor/leaflet.js')) ?>|<?= e(varlik('vendor/leaflet.css')) ?>|<?= e(varlik('vendor/leaflet.markercluster.js')) ?>|<?= e(varlik('vendor/MarkerCluster.css')) ?>"
  data-ikonlar="<?= e(varlik('icons.svg')) ?>">
<a class="atla" href="#icerik">İçeriğe geç</a>
<header class="ust">
  <div class="ust-ic">
    <a class="marka" href="<?= e(yol()) ?>" aria-label="Ankara Burada ana sayfa">
      <img src="<?= e(varlik('logo.svg')) ?>" width="30" height="30" alt="">
      <span>Ankara <b>burada</b></span>
    </a>
    <nav class="ust-gezinme" aria-label="Ana gezinme">
      <a href="<?= e(yol()) ?>" data-gorunum="liste"<?= $aktif === 'liste' ? ' aria-current="page"' : '' ?>>Yakınımda</a>
      <a href="<?= e(yol('/?gorunum=harita')) ?>" data-gorunum="harita"<?= $aktif === 'harita' ? ' aria-current="page"' : '' ?>>Harita</a>
      <button type="button" data-ac="kategoriler">Kategoriler</button>
    </nav>
    <button type="button" class="konum-hap" data-ac="konum">
      <?= ikon('map-pin') ?><span data-konum-ad>Konum seç</span><?= ikon('chevron-down', 'kucuk') ?>
    </button>
  </div>
</header>
