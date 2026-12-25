<form class="kutu dar" method="post" action="<?= e(yol('yonetim/kurulum')) ?>">
  <h1>İlk yöneticiyi oluştur</h1>
  <p>Bu sayfa yalnızca hiç yönetici yokken açılır.</p>
  <?php if ($hata): ?><p class="hata-kutu" role="alert"><?= e($hata) ?></p><?php endif ?>
  <input type="hidden" name="csrf" value="<?= e(App\Auth::csrf()) ?>">
  <label class="alan"><span>Kurulum anahtarı</span>
    <input type="password" name="anahtar" autocomplete="off" required><small>.env dosyasındaki KURULUM_ANAHTARI değeri</small></label>
  <label class="alan"><span>Kullanıcı adı</span>
    <input name="kullanici" value="<?= e($kullanici) ?>" autocomplete="username" autocapitalize="none" required></label>
  <label class="alan"><span>Parola</span>
    <input type="password" name="parola" autocomplete="new-password" minlength="<?= App\Auth::EN_AZ_PAROLA ?>" required><small>En az <?= App\Auth::EN_AZ_PAROLA ?> karakter</small></label>
  <label class="alan"><span>Parola (tekrar)</span>
    <input type="password" name="parola2" autocomplete="new-password" required></label>
  <button class="dugme genis">Hesabı oluştur</button>
</form>
