<?php

declare(strict_types=1);

const KOK = __DIR__ . '/..';

spl_autoload_register(static function (string $sinif): void {
    if (!str_starts_with($sinif, 'App\\')) {
        return;
    }
    $dosya = __DIR__ . '/' . str_replace('\\', '/', substr($sinif, 4)) . '.php';
    if (is_file($dosya)) {
        require $dosya;
    }
});

require __DIR__ . '/yardimcilar.php';

App\Env::yukle(getenv('REHBER_ENV') ?: KOK . '/.env');
date_default_timezone_set('Europe/Istanbul');
mb_internal_encoding('UTF-8');
error_reporting(E_ALL);
ini_set('display_errors', App\Env::al('DEBUG') === '1' ? '1' : '0');
ini_set('log_errors', '1');
