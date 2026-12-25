<?php

declare(strict_types=1);

// Tek seferlik kurulum. Yalnızca .env yokken ve paketle gelen kurulum-anahtari.txt dururken açılır;
// bitince .env yazılır, anahtar dosyası silinir ve bu ekran bir daha çalışmaz.

require __DIR__ . '/bootstrap.php';

use App\Auth;
use App\Database;
use App\Env;
use App\Http;
use App\Kurulum;
use App\PhotoStore;

$anahtarDosyasi = KOK . '/kurulum-anahtari.txt';
$anahtar = is_file($anahtarDosyasi) ? trim((string) file_get_contents($anahtarDosyasi)) : '';
Http::basliklar(true);
if (is_file(KOK . '/.env') || strlen($anahtar) < 16) {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    exit('Kurulum kapalı.');
}

$konak = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
$yerel = (bool) preg_match('/^(localhost|127\.0\.0\.1)(:\d+)?$/', $konak);
$klasor = rtrim(dirname((string) parse_url((string) $_SERVER['REQUEST_URI'], PHP_URL_PATH)), '/');
$adres = (Http::guvenli() ? 'https://' : 'http://') . $konak . $klasor;

$engeller = [];
foreach (['pdo_mysql', 'mbstring', 'gd', 'exif', 'fileinfo'] as $eklenti) {
    if (!extension_loaded($eklenti)) {
        $engeller[] = "PHP eklentisi kapalı: $eklenti. Hosting panelinden açın.";
    }
}
if (extension_loaded('gd') && !function_exists('imagewebp')) {
    $engeller[] = 'GD eklentisinin WebP desteği yok. Hosting desteğine yazın.';
}
if (!is_writable(KOK)) {
    $engeller[] = 'Site klasörüne yazılamıyor; ayar dosyası oluşturulamaz.';
}
if (!is_writable(PhotoStore::klasor())) {
    $engeller[] = 'public/uploads klasörüne yazılamıyor; fotoğraf yüklenemez.';
}
if (!Http::guvenli() && !$yerel) {
    $engeller[] = 'Sayfa https ile açılmadı. SSL sertifikasını etkinleştirip adresi https:// ile açın.';
}
if (!preg_match('/^[a-z0-9.-]+(:\d+)?$/', $konak)) {
    $engeller[] = 'Site adresi okunamadı.';
}

$hata = '';
$al = static fn (string $ad): string => is_string($_POST[$ad] ?? null) ? str_replace(["\r", "\n", "\0"], '', $_POST[$ad]) : '';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && !$engeller) {
    set_time_limit(180);
    $ayar = [
        'APP_URL' => $adres,
        'DB_HOST' => trim($al('db_host')) ?: 'localhost',
        'DB_PORT' => '3306',
        'DB_NAME' => trim($al('db_ad')),
        'DB_USER' => trim($al('db_kullanici')),
        'DB_PASS' => $al('db_parola'),
    ];
    $kullanici = trim($al('kullanici'));
    $parola = $al('parola');
    try {
        $hata = !hash_equals($anahtar, trim($al('anahtar'))) ? 'Kurulum anahtarı hatalı.'
            : (Auth::hesapHatasi($kullanici, $parola)
                ?? ($parola !== $al('parola2') ? 'Yönetici parolaları aynı değil.' : ''));
        if ($hata === '') {
            foreach ($ayar as $ad => $deger) {
                Env::ata($ad, $deger);
            }
            try {
                Database::pdo();
            } catch (PDOException $h) {
                error_log((string) $h);
                $hata = 'Veritabanına bağlanılamadı. Veritabanı adı, kullanıcı adı ve parolayı denetleyin. (MySQL hata kodu: ' . $h->getCode() . ')';
            }
        }
        if ($hata === '') {
            Kurulum::tablolar();
            if (Auth::yoneticiVar()) {
                $hata = 'Bu veritabanında zaten bir yönetici var. Yeni, boş bir veritabanı kullanın.';
            }
        }
        if ($hata === '') {
            if (isset($_POST['ornek'])) {
                Kurulum::ornekMekanlar();
            }
            Auth::yoneticiEkle($kullanici, $parola);
            $icerik = '';
            foreach ($ayar as $ad => $deger) {
                $icerik .= "$ad=\"$deger\"\n";
            }
            if (file_put_contents(KOK . '/.env', $icerik, LOCK_EX) === false) {
                throw new RuntimeException('.env yazılamadı');
            }
            @chmod(KOK . '/.env', 0600);
            @unlink($anahtarDosyasi);
            header('Location: ' . $klasor . '/yonetim/giris', true, 303);
            exit;
        }
    } catch (Throwable $h) {
        error_log((string) $h);
        $hata = 'Kurulum tamamlanamadı: ' . $h->getMessage();
    }
}
?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kurulum | Ankara Burada</title>
<link rel="stylesheet" href="assets/app.css">
<link rel="stylesheet" href="assets/admin.css">
</head>
<body class="yonetim">
<main class="yonetim-icerik">
<form class="kutu dar" method="post">
  <h1>Siteyi kur</h1>
  <p>Site adresi: <b><?= e($adres) ?></b></p>
  <?php foreach ($engeller as $engel): ?><p class="hata-kutu" role="alert"><?= e($engel) ?></p><?php endforeach ?>
  <?php if ($hata): ?><p class="hata-kutu" role="alert"><?= e($hata) ?></p><?php endif ?>
  <?php if (!$engeller): ?>
  <label class="alan"><span>Kurulum anahtarı</span>
    <input name="anahtar" value="<?= e($al('anahtar')) ?>" autocomplete="off" autocapitalize="none" required></label>
  <label class="alan"><span>Veritabanı adı</span>
    <input name="db_ad" value="<?= e($al('db_ad')) ?>" autocomplete="off" autocapitalize="none" required><small>Hosting panelinde göründüğü tam haliyle, örneğin hesap_rehber</small></label>
  <label class="alan"><span>Veritabanı kullanıcısı</span>
    <input name="db_kullanici" value="<?= e($al('db_kullanici')) ?>" autocomplete="off" autocapitalize="none" required></label>
  <label class="alan"><span>Veritabanı parolası</span>
    <input type="password" name="db_parola" autocomplete="off" required></label>
  <label class="alan"><span>Veritabanı sunucusu</span>
    <input name="db_host" value="<?= e($al('db_host') ?: 'localhost') ?>" autocapitalize="none"><small>Hosting firması başka bir şey yazmadıysa değiştirmeyin</small></label>
  <label class="alan"><span>Yönetici kullanıcı adı</span>
    <input name="kullanici" value="<?= e($al('kullanici')) ?>" autocomplete="username" autocapitalize="none" required></label>
  <label class="alan"><span>Yönetici parolası</span>
    <input type="password" name="parola" autocomplete="new-password" minlength="<?= Auth::EN_AZ_PAROLA ?>" required><small>Yönetim paneli için yeni bir parola, en az <?= Auth::EN_AZ_PAROLA ?> karakter</small></label>
  <label class="alan"><span>Yönetici parolası (tekrar)</span>
    <input type="password" name="parola2" autocomplete="new-password" required></label>
  <label class="onay"><input type="checkbox" name="ornek" value="1" checked>27 hazır Ankara mekânını ekle</label>
  <button class="dugme genis">Kurulumu başlat</button>
  <?php endif ?>
</form>
</main>
</body>
</html>
