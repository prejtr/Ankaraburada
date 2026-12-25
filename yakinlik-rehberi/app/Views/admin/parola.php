<form class="kutu dar" method="post" action="<?= e(yol('yonetim/parola')) ?>">
  <h1>Parola değiştir</h1>
  <?php if ($hata): ?><p class="hata-kutu" role="alert"><?= e($hata) ?></p><?php endif ?>
  <input type="hidden" name="csrf" value="<?= e(App\Auth::csrf()) ?>">
  <label class="alan"><span>Mevcut parola</span>
    <input type="password" name="mevcut" autocomplete="current-password" required></label>
  <label class="alan"><span>Yeni parola</span>
    <input type="password" name="yeni" autocomplete="new-password" minlength="<?= App\Auth::EN_AZ_PAROLA ?>" required><small>En az <?= App\Auth::EN_AZ_PAROLA ?> karakter</small></label>
  <label class="alan"><span>Yeni parola (tekrar)</span>
    <input type="password" name="yeni2" autocomplete="new-password" required></label>
  <button class="dugme genis">Parolayı değiştir</button>
</form>
