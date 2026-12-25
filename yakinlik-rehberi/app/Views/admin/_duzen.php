<?php

use App\Auth;
use App\Env;

?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title><?= e($baslik) ?> | Ankara Burada Yönetim</title>
<link rel="icon" href="<?= e(varlik('logo.svg')) ?>" type="image/svg+xml">
<link rel="stylesheet" href="<?= e(varlik('vendor/leaflet.css')) ?>">
<link rel="stylesheet" href="<?= e(varlik('app.css')) ?>">
<link rel="stylesheet" href="<?= e(varlik('admin.css')) ?>">
<script src="<?= e(varlik('vendor/leaflet.js')) ?>" defer></script>
<script src="<?= e(varlik('admin.js')) ?>" defer></script>
</head>
<body class="yonetim" data-taban="<?= e(taban()) ?>"
  data-karo="<?= e(Env::al('HARITA_KARO_URL', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png')) ?>"
  data-kaynak="<?= e(Env::al('HARITA_KAYNAK', '© OpenStreetMap katkıcıları')) ?>">
<header class="ust">
  <div class="ust-ic">
    <a class="marka" href="<?= e(yol('yonetim')) ?>">
      <img src="<?= e(varlik('logo.svg')) ?>" width="30" height="30" alt=""><span>Yönetim</span>
    </a>
    <?php if ($yonetici): ?>
    <nav class="yonetim-gezinme" aria-label="Yönetim">
      <a href="<?= e(yol()) ?>" target="_blank" aria-label="Siteyi aç" title="Siteyi aç"><?= ikon('external-link') ?></a>
      <a href="<?= e(yol('yonetim/parola')) ?>" aria-label="Parola değiştir" title="Parola değiştir"><?= ikon('key-round') ?></a>
      <form method="post" action="<?= e(yol('yonetim/cikis')) ?>">
        <input type="hidden" name="csrf" value="<?= e(Auth::csrf()) ?>">
        <button aria-label="Çıkış yap" title="Çıkış yap"><?= ikon('log-out') ?></button>
      </form>
    </nav>
    <?php endif ?>
  </div>
</header>
<main class="yonetim-icerik">
  <?php if ($bildirim): ?><p class="bildirim" role="status"><?= ikon('check') ?><?= e($bildirim) ?></p><?php endif ?>
  <?= $icerik ?>
</main>
</body>
</html>
