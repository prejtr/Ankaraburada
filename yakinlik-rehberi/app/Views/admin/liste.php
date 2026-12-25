<?php

use App\Lookup;

$sorgu = static fn (int $s) => yol('yonetim') . '?' . http_build_query(['q' => $q, 'kategori' => $kategori, 'durum' => $durum, 'sayfa' => $s]);
?>
<div class="baslik-satiri">
  <h1>Mekânlar <small><?= e($toplam) ?></small></h1>
  <a class="dugme" href="<?= e(yol('yonetim/mekan/yeni')) ?>"><?= ikon('plus') ?>Yeni mekân</a>
</div>
<form class="yonetim-suzgec" data-kendiliginden>
  <input type="search" name="q" value="<?= e($q) ?>" placeholder="Mekân adı ara" aria-label="Mekân adı ara">
  <select name="kategori" aria-label="Kategori">
    <option value="">Tüm kategoriler</option>
    <?php foreach (Lookup::kategoriler() as $k): ?>
    <option value="<?= e($k['id']) ?>"<?= $k['id'] === $kategori ? ' selected' : '' ?>><?= e($k['name']) ?></option>
    <?php endforeach ?>
  </select>
  <select name="durum" aria-label="Durum">
    <option value="">Tüm durumlar</option>
    <option value="yayinda"<?= $durum === 'yayinda' ? ' selected' : '' ?>>Yayında</option>
    <option value="taslak"<?= $durum === 'taslak' ? ' selected' : '' ?>>Taslak</option>
  </select>
  <button class="dugme ikincil">Süz</button>
</form>
<?php if (!$kayitlar): ?>
<div class="kutu bos">
  <h2><?= $q || $kategori || $durum ? 'Bu süzgece uyan mekân yok' : 'Henüz mekân eklenmedi' ?></h2>
  <p><?= $q || $kategori || $durum ? 'Süzgeci değiştirin ya da yeni mekân ekleyin.' : 'İlk mekânı eklediğinizde sitede hemen görünür.' ?></p>
</div>
<?php else: ?>
<ul class="mekan-satirlari">
  <?php foreach ($kayitlar as $m): ?>
  <li>
    <span class="satir-foto"><?php if ($m['photo']): ?><img src="<?= e(foto($m['photo'], 's')) ?>" alt="" loading="lazy"><?php else: ?><?= ikon($m['ikon']) ?><?php endif ?></span>
    <div class="satir-ad">
      <a href="<?= e(yol('yonetim/mekan/' . $m['id'])) ?>"><?= e($m['name']) ?></a>
      <small><?= e($m['kategori']) ?> · <?= e($m['ilce']) ?></small>
    </div>
    <?php if (!$m['is_published']): ?><span class="rozet">Taslak</span><?php endif ?>
    <div class="satir-islem">
      <?php if ($m['is_published']): ?><a class="yuvarlak" href="<?= e(yol('mekan/' . $m['slug'])) ?>" target="_blank" aria-label="<?= e($m['name']) ?> sayfasını aç" title="Sayfayı aç"><?= ikon('external-link') ?></a><?php endif ?>
      <a class="yuvarlak" href="<?= e(yol('yonetim/mekan/' . $m['id'])) ?>" aria-label="<?= e($m['name']) ?> düzenle" title="Düzenle"><?= ikon('pencil') ?></a>
      <button type="button" class="yuvarlak tehlike" data-sil="<?= e(yol('yonetim/mekan/' . $m['id'] . '/sil')) ?>" data-ad="<?= e($m['name']) ?>" aria-label="<?= e($m['name']) ?> sil" title="Sil"><?= ikon('trash-2') ?></button>
    </div>
  </li>
  <?php endforeach ?>
</ul>
<?php if ($sayfaSayisi > 1): ?>
<nav class="sayfalar" aria-label="Sayfalar">
  <?php if ($sayfa > 1): ?><a class="dugme ikincil" href="<?= e($sorgu($sayfa - 1)) ?>">Önceki</a><?php endif ?>
  <span><?= e($sayfa) ?> / <?= e($sayfaSayisi) ?></span>
  <?php if ($sayfa < $sayfaSayisi): ?><a class="dugme ikincil" href="<?= e($sorgu($sayfa + 1)) ?>">Sonraki</a><?php endif ?>
</nav>
<?php endif ?>
<?php endif ?>
<?php require __DIR__ . '/_sil.php';
