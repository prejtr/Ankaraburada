<?php require __DIR__ . '/_ust.php'; ?>
<main id="icerik" class="detay" data-lat="<?= e($mekan['lat']) ?>" data-lng="<?= e($mekan['lng']) ?>">
  <nav class="kirinti" aria-label="Sayfa yolu">
    <a href="<?= e(yol()) ?>">Yakınımda</a><?= ikon('chevron-right') ?>
    <a href="<?= e(yol('kategori/' . $mekan['kategori_slug'])) ?>"><?= e($mekan['kategori']) ?></a>
  </nav>
  <figure class="detay-foto">
    <?php if ($mekan['photo']): ?>
    <img src="<?= e(foto($mekan['photo'], 'l')) ?>" alt="<?= e($mekan['name']) ?>" fetchpriority="high">
    <?php if ($mekan['photo_credit']): ?>
    <figcaption>Fotoğraf: <?php if ($mekan['photo_source']): ?><a href="<?= e($mekan['photo_source']) ?>" rel="noopener nofollow" target="_blank"><?= e($mekan['photo_credit']) ?></a><?php else: ?><?= e($mekan['photo_credit']) ?><?php endif ?></figcaption>
    <?php endif ?>
    <?php else: ?>
    <div class="foto-yok"><?= ikon($mekan['ikon']) ?></div>
    <?php endif ?>
  </figure>
  <div class="detay-iki">
    <article class="detay-metin">
      <h1><?= e($mekan['name']) ?></h1>
      <p class="kart-tur"><a href="<?= e(yol('kategori/' . $mekan['kategori_slug'])) ?>"><?= e($mekan['kategori']) ?></a> · <a href="<?= e(yol('ilce/' . $mekan['ilce_slug'])) ?>"><?= e($mekan['ilce']) ?></a></p>
      <p class="giris-metni"><?= e($mekan['summary']) ?></p>
      <?php foreach (preg_split('/\R{2,}/', trim($mekan['description'])) ?: [] as $paragraf): ?>
      <?php if ($paragraf !== ''): ?><p><?= nl2br(e($paragraf)) ?></p><?php endif ?>
      <?php endforeach ?>
    </article>
    <aside class="detay-yan">
      <p class="detay-mesafe" data-detay-mesafe hidden><b></b> <span>uzağında, kuş uçuşu</span></p>
      <button type="button" class="dugme ikincil genis" data-ac="konum" data-mesafe-sor><?= ikon('locate-fixed') ?>Bana uzaklığını göster</button>
      <a class="dugme genis" href="<?= e($tarif['google']) ?>" target="_blank" rel="noopener"><?= ikon('navigation') ?>Google Maps ile yol tarifi</a>
      <a class="dugme ikincil genis" href="<?= e($tarif['apple']) ?>" target="_blank" rel="noopener">Apple Haritalar ile yol tarifi</a>
      <?php if ($mekan['address']): ?><p class="adres"><?= ikon('map-pin') ?><?= e($mekan['address']) ?></p><?php endif ?>
      <div class="detay-harita" data-detay-harita aria-label="<?= e($mekan['name']) ?> haritada"></div>
    </aside>
  </div>
  <?php if ($yakinlar): ?>
  <section class="yakinlar">
    <h2>Buraya yakın yerler</h2>
    <div class="kucuk-kartlar">
      <?php foreach ($yakinlar as $m): ?>
      <a class="kucuk-kart" href="<?= e(yol('mekan/' . $m['slug'])) ?>">
        <span class="kart-foto"><?php if ($m['photo']): ?><img src="<?= e(foto($m['photo'], 's')) ?>" width="640" height="480" alt="" loading="lazy"><?php else: ?><?= ikon($m['ikon']) ?><?php endif ?></span>
        <b><?= e($m['name']) ?></b>
        <small><?= e($m['kategori']) ?> · <?= e(App\Geo::mesafeMetni((float) $m['mesafe_m'])) ?></small>
      </a>
      <?php endforeach ?>
    </div>
  </section>
  <?php endif ?>
</main>
<?php require __DIR__ . '/_alt.php';
