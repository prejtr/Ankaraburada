<?php

use App\Lookup;

$aktif ??= '';
?>
<nav class="alt-gezinme" aria-label="Alt gezinme">
  <a href="<?= e(yol()) ?>" data-gorunum="liste"<?= $aktif === 'liste' ? ' aria-current="page"' : '' ?>><?= ikon('compass') ?>Yakınımda</a>
  <a href="<?= e(yol('/?gorunum=harita')) ?>" data-gorunum="harita"<?= $aktif === 'harita' ? ' aria-current="page"' : '' ?>><?= ikon('map') ?>Harita</a>
  <button type="button" data-ac="kategoriler"><?= ikon('layout-grid') ?>Kategoriler</button>
  <button type="button" data-ac="konum"><?= ikon('locate-fixed') ?>Konumum</button>
</nav>

<dialog class="yaprak" id="konum" aria-labelledby="konum-baslik">
  <div class="yaprak-ust">
    <h2 id="konum-baslik" tabindex="-1" autofocus>Neredesin?</h2>
    <button type="button" class="yuvarlak" data-kapat aria-label="Kapat"><?= ikon('x') ?></button>
  </div>
  <p class="yaprak-not" data-konum-mesaj>Mekânları sana en yakından başlayarak sıralayalım.</p>
  <button type="button" class="dugme genis" data-gps><?= ikon('locate-fixed') ?><span>Mevcut konumumu kullan</span></button>
  <button type="button" class="dugme ikincil genis" data-haritadan-sec><?= ikon('map') ?>Haritadan seç</button>
  <label class="alan">
    <span>ya da ilçeni seç</span>
    <select data-ilce-konum>
      <option value="">İlçe seç</option>
      <?php foreach (Lookup::ilceler() as $i): ?>
      <option value="<?= e($i['lat']) ?>,<?= e($i['lng']) ?>"><?= e($i['name']) ?></option>
      <?php endforeach ?>
    </select>
  </label>
  <p class="yaprak-dip">Konumun yalnızca mesafe hesaplamak için kullanılır, sunucuda saklanmaz.</p>
</dialog>

<dialog class="yaprak" id="kategoriler" aria-labelledby="kategori-baslik">
  <div class="yaprak-ust">
    <h2 id="kategori-baslik" tabindex="-1" autofocus>Kategoriler</h2>
    <button type="button" class="yuvarlak" data-kapat aria-label="Kapat"><?= ikon('x') ?></button>
  </div>
  <ul class="kategori-izgara">
    <?php foreach (Lookup::kategoriler() as $slug => $k): ?>
    <li><a href="<?= e(yol("kategori/$slug")) ?>" data-kategori="<?= e($slug) ?>"><?= ikon($k['icon']) ?><span><?= e($k['name']) ?></span><small><?= e($k['adet']) ?></small></a></li>
    <?php endforeach ?>
  </ul>
</dialog>

<dialog class="yaprak" id="tarif" aria-labelledby="tarif-baslik">
  <div class="yaprak-ust">
    <h2 id="tarif-baslik" tabindex="-1" autofocus>Yol tarifi</h2>
    <button type="button" class="yuvarlak" data-kapat aria-label="Kapat"><?= ikon('x') ?></button>
  </div>
  <p class="yaprak-not" data-tarif-ad></p>
  <a class="dugme genis" data-tarif-google target="_blank" rel="noopener">Google Maps ile git</a>
  <a class="dugme ikincil genis" data-tarif-apple target="_blank" rel="noopener">Apple Haritalar ile git</a>
</dialog>

<dialog class="secici" id="secici" aria-label="Haritadan konum seç">
  <div class="secici-harita" data-secici-harita></div>
  <div class="secici-igne" aria-hidden="true"><img src="<?= e(varlik('logo.svg')) ?>" width="48" height="48" alt=""></div>
  <button type="button" class="yuvarlak secici-kapat" data-kapat aria-label="Kapat"><?= ikon('x') ?></button>
  <div class="secici-alt">
    <p>Haritayı kaydır, iğneyi bulunduğun yere getir.</p>
    <button type="button" class="dugme genis" data-secici-onay>Bu konumu kullan</button>
  </div>
</dialog>
</body>
</html>
