<?php

use App\Geo;
use App\Lookup;
use App\PlaceRepository;

$aktif = $harita ? 'harita' : 'liste';
require __DIR__ . '/_ust.php';
?>
<main id="icerik" class="rehber<?= $harita ? ' haritada' : '' ?>" data-rehber="<?= e(json_encode($suzgec, JSON_UNESCAPED_UNICODE)) ?>">
  <div class="suzgecler">
    <form class="arama" action="<?= e(yol()) ?>" role="search">
      <label class="arama-kutu">
        <?= ikon('search') ?>
        <span class="gizli">Mekân adıyla ara</span>
        <input type="search" name="q" value="<?= e($suzgec['q']) ?>" placeholder="Mekân ara" autocomplete="off" enterkeyhint="search" maxlength="80">
      </label>
      <label class="ilce-kutu">
        <span class="gizli">İlçeye göre süz</span>
        <select name="ilce">
          <option value="">Tüm ilçeler</option>
          <?php foreach (Lookup::ilceler() as $slug => $i): ?>
          <option value="<?= e($slug) ?>"<?= $slug === $suzgec['ilce'] ? ' selected' : '' ?>><?= e($i['name']) ?></option>
          <?php endforeach ?>
        </select>
      </label>
      <noscript><button class="dugme">Ara</button></noscript>
    </form>
    <div class="cipler" role="group" aria-label="Kategori">
      <a class="cip" href="<?= e(yol()) ?>" data-kategori=""<?= $suzgec['kategori'] === '' ? ' aria-current="true"' : '' ?>>Tümü</a>
      <?php foreach (Lookup::kategoriler() as $slug => $k): ?>
      <a class="cip" href="<?= e(yol("kategori/$slug")) ?>" data-kategori="<?= e($slug) ?>"<?= $slug === $suzgec['kategori'] ? ' aria-current="true"' : '' ?>><?= ikon($k['icon']) ?><?= e($k['name']) ?></a>
      <?php endforeach ?>
    </div>
    <div class="mesafeler" role="group" aria-label="Uzaklık">
      <?php foreach ([...Geo::MESAFELER_KM, 0] as $km): ?>
      <button type="button" data-mesafe="<?= $km ?>" aria-pressed="<?= $km === $suzgec['mesafe'] ? 'true' : 'false' ?>"><?= $km ? "$km km" : 'Tümü' ?></button>
      <?php endforeach ?>
    </div>
  </div>

  <section class="liste-bolum" aria-labelledby="baslik">
    <div class="liste-bas">
      <h1 id="baslik"><?= e($baslik) ?></h1>
      <p class="ozet-satiri"><span data-ozet role="status"><?= e($sonuc['toplam']) ?> mekân</span>
        <button type="button" class="yenile" data-yenile hidden><?= ikon('refresh-cw') ?>Konumu yenile</button></p>
    </div>
    <div class="uyari" data-uyari hidden></div>
    <div class="kartlar" data-kartlar><?= gorunum('public/_kartlar', ['kayitlar' => $sonuc['kayitlar'], 'ilkSayfa' => true]) ?></div>
    <div class="bos" data-bos<?= $sonuc['toplam'] ? ' hidden' : '' ?>>
      <h2>Bu seçimde mekân yok</h2>
      <p data-bos-metin>Farklı bir kategori ya da ilçe deneyebilirsin.</p>
      <button type="button" class="dugme ikincil" data-temizle>Süzgeçleri temizle</button>
    </div>
    <div class="devam" data-devam<?= $sonuc['toplam'] > PlaceRepository::SAYFA_BOYU ? '' : ' hidden' ?>>
      <button type="button" class="dugme ikincil">Daha fazla göster</button>
    </div>
  </section>

  <section class="harita-bolum" aria-label="Harita">
    <div class="harita" data-harita></div>
    <button type="button" class="yuvarlak harita-konum" data-haritada-ben aria-label="Konumuma git"><?= ikon('locate-fixed') ?></button>
    <div class="harita-kart" data-harita-kart hidden></div>
  </section>
</main>
<?php require __DIR__ . '/_alt.php';
