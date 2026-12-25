<form class="kutu dar" method="post" action="<?= e(yol('yonetim/giris')) ?>">
  <h1>Yönetici girişi</h1>
  <?php if ($hata): ?><p class="hata-kutu" role="alert"><?= e($hata) ?></p><?php endif ?>
  <input type="hidden" name="csrf" value="<?= e(App\Auth::csrf()) ?>">
  <label class="alan"><span>Kullanıcı adı</span>
    <input name="kullanici" value="<?= e($kullanici) ?>" autocomplete="username" autocapitalize="none" required<?= $kullanici ? '' : ' autofocus' ?>></label>
  <label class="alan"><span>Parola</span>
    <input type="password" name="parola" autocomplete="current-password" required<?= $kullanici ? ' autofocus' : '' ?>></label>
  <button class="dugme genis">Giriş yap</button>
</form>
