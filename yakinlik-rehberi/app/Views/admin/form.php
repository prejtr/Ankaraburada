<?php

use App\Auth;
use App\Lookup;

$hata = static fn (string $ad): string => isset($hatalar[$ad])
    ? '<small class="alan-hata" id="hata-' . $ad . '">' . e($hatalar[$ad]) . '</small>' : '';
$isaret = static fn (string $ad): string => isset($hatalar[$ad]) ? ' aria-invalid="true" aria-describedby="hata-' . $ad . '"' : '';
?>
<form class="mekan-formu" method="post" enctype="multipart/form-data" action="<?= e(yol('yonetim/mekan/' . ($kayit['id'] ?? 'yeni'))) ?>" novalidate>
  <input type="hidden" name="csrf" value="<?= e(Auth::csrf()) ?>">
  <a class="geri" href="<?= e(yol('yonetim')) ?>"><?= ikon('arrow-left') ?>Mekânlar</a>
  <h1><?= e($baslik) ?></h1>
  <?php if ($hatalar): ?><p class="hata-kutu" role="alert">Kaydedilmedi. İşaretli alanları düzeltip tekrar deneyin.</p><?php endif ?>

  <div class="form-iki">
    <div class="kutu">
      <h2>Bilgiler</h2>
      <label class="alan"><span>Mekân adı</span>
        <input name="name" value="<?= e($veri['name']) ?>" maxlength="120" required<?= $isaret('name') ?>><?= $hata('name') ?></label>
      <div class="yan-yana">
        <label class="alan"><span>Kategori</span>
          <select name="category_id" required<?= $isaret('category_id') ?>>
            <option value="">Seçin</option>
            <?php foreach (Lookup::kategoriler() as $k): ?>
            <option value="<?= e($k['id']) ?>"<?= $k['id'] === (int) $veri['category_id'] ? ' selected' : '' ?>><?= e($k['name']) ?></option>
            <?php endforeach ?>
          </select><?= $hata('category_id') ?></label>
        <label class="alan"><span>İlçe</span>
          <select name="district_id" required<?= $isaret('district_id') ?>>
            <option value="">Seçin</option>
            <?php foreach (Lookup::ilceler() as $i): ?>
            <option value="<?= e($i['id']) ?>"<?= $i['id'] === (int) $veri['district_id'] ? ' selected' : '' ?>><?= e($i['name']) ?></option>
            <?php endforeach ?>
          </select><?= $hata('district_id') ?></label>
      </div>
      <label class="alan"><span>Kısa açıklama</span>
        <textarea name="summary" rows="2" maxlength="200" required<?= $isaret('summary') ?>><?= e($veri['summary']) ?></textarea>
        <small>Kartta ve arama sonuçlarında görünür. En fazla 200 karakter.</small><?= $hata('summary') ?></label>
      <label class="alan"><span>Açıklama</span>
        <textarea name="description" rows="8"><?= e($veri['description']) ?></textarea>
        <small>Detay sayfasında görünür. Paragraflar arasına boş satır bırakın.</small></label>
    </div>

    <div>
      <div class="kutu">
        <h2>Konum</h2>
        <label class="alan"><span>Adres</span>
          <input name="address" value="<?= e($veri['address']) ?>" maxlength="255"<?= $isaret('address') ?>><?= $hata('address') ?></label>
        <button type="button" class="dugme ikincil" data-adres-bul><?= ikon('search') ?>Adresi haritada bul</button>
        <p class="ipucu" data-adres-sonuc role="status"></p>
        <div class="form-harita" data-form-harita></div>
        <p class="ipucu">Haritaya dokunun ya da iğneyi sürükleyin. Google Maps'ten kopyaladığınız “39.925, 32.836” metnini enlem kutusuna yapıştırabilirsiniz.</p>
        <div class="yan-yana">
          <label class="alan"><span>Enlem</span>
            <input name="lat" value="<?= e($veri['lat']) ?>" inputmode="decimal" autocomplete="off" required<?= $isaret('konum') ?>></label>
          <label class="alan"><span>Boylam</span>
            <input name="lng" value="<?= e($veri['lng']) ?>" inputmode="decimal" autocomplete="off" required<?= $isaret('konum') ?>></label>
        </div>
        <?= $hata('konum') ?>
      </div>

      <div class="kutu">
        <h2>Kapak fotoğrafı</h2>
        <div class="foto-onizleme" data-foto-onizleme><?php if ($veri['photo']): ?><img src="<?= e(foto($veri['photo'], 's')) ?>" alt="Mevcut fotoğraf"><?php else: ?><?= ikon('image') ?><?php endif ?></div>
        <label class="alan"><span><?= $veri['photo'] ? 'Fotoğrafı değiştir' : 'Fotoğraf seç' ?></span>
          <input type="file" name="foto" accept="image/jpeg,image/png,image/webp"<?= $isaret('foto') ?>>
          <small>JPG, PNG veya WebP. Yatay fotoğraflar kartta en iyi durur.</small><?= $hata('foto') ?></label>
        <?php if ($veri['photo']): ?>
        <label class="onay"><input type="checkbox" name="foto_kaldir" value="1">Fotoğrafı kaldır</label>
        <?php endif ?>
        <label class="alan"><span>Fotoğraf kaynağı (isteğe bağlı)</span>
          <input name="photo_credit" value="<?= e($veri['photo_credit']) ?>" maxlength="255" placeholder="Fotoğrafçının adı, lisans"></label>
        <label class="alan"><span>Kaynak bağlantısı (isteğe bağlı)</span>
          <input name="photo_source" value="<?= e($veri['photo_source']) ?>" maxlength="500" inputmode="url" placeholder="https://"<?= $isaret('photo_source') ?>><?= $hata('photo_source') ?></label>
      </div>
    </div>
  </div>

  <div class="kaydet-cubugu">
    <label class="onay"><input type="checkbox" name="is_published" value="1"<?= $veri['is_published'] ? ' checked' : '' ?>>Yayında</label>
    <?php if ($kayit): ?><button type="button" class="dugme ikincil tehlike" data-sil="<?= e(yol('yonetim/mekan/' . $kayit['id'] . '/sil')) ?>" data-ad="<?= e($kayit['name']) ?>">Sil</button><?php endif ?>
    <button class="dugme"><?= $kayit ? 'Değişiklikleri kaydet' : 'Mekânı ekle' ?></button>
  </div>
</form>
<?php require __DIR__ . '/_sil.php';
