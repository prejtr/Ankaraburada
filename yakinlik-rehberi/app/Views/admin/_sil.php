<dialog class="yaprak" id="sil" aria-labelledby="sil-baslik">
  <h2 id="sil-baslik" tabindex="-1" autofocus>Mekân silinsin mi?</h2>
  <p class="yaprak-not"><b data-sil-ad></b> ve fotoğrafı kalıcı olarak silinir. Yalnızca gizlemek için düzenleme ekranında yayından kaldırabilirsiniz.</p>
  <form method="post" class="iki-dugme">
    <input type="hidden" name="csrf" value="<?= e(App\Auth::csrf()) ?>">
    <button type="button" class="dugme ikincil" data-kapat>Vazgeç</button>
    <button class="dugme">Mekânı sil</button>
  </form>
</dialog>
