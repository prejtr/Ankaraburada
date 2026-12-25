<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bir sorun oluştu | Ankara Burada</title>
<link rel="stylesheet" href="<?= e(varlik('app.css')) ?>">
</head>
<body>
<main class="bos">
  <h1>Şu an sayfayı açamıyoruz</h1>
  <p>Sorun bizim tarafımızda. Birkaç dakika sonra yeniden dene.</p>
  <a class="dugme" href="<?= e(yol()) ?>">Yeniden dene</a>
  <?php if ($ayrinti): ?><pre><?= e($ayrinti) ?></pre><?php endif ?>
</main>
</body>
</html>
