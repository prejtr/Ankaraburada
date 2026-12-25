<?php

declare(strict_types=1);

// PHP'nin yerleşik sunucusunda (php -S) var olan dosyaları olduğu gibi sun.
if (PHP_SAPI === 'cli-server') {
    $dosya = realpath(__DIR__ . rawurldecode((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)));
    if ($dosya && is_file($dosya) && $dosya !== __FILE__ && str_starts_with($dosya, __DIR__ . '/')) {
        return false;
    }
}

require __DIR__ . '/../app/bootstrap.php';

// Paket yüklendi ama henüz kurulmadı: kurulum ekranına götür.
if (!is_file(KOK . '/.env') && is_file(KOK . '/kurulum-anahtari.txt')) {
    header('Location: ' . rtrim(str_replace('/public', '', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/kur.php', true, 302);
    exit;
}

try {
    App\Router::calistir();
} catch (Throwable $hata) {
    error_log((string) $hata);
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: text/html; charset=utf-8');
    }
    echo gorunum('hata', ['ayrinti' => App\Env::al('DEBUG') === '1' ? (string) $hata : '']);
}
