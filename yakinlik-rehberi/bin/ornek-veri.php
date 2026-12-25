<?php

declare(strict_types=1);

// Kullanım: php bin/ornek-veri.php  — database/seed/mekanlar.json içindeki mekânları ekler.
// Aynı ada sahip mekân varsa atlar; tekrar çalıştırmak kopya üretmez.
PHP_SAPI === 'cli' || exit(1);
require __DIR__ . '/../app/bootstrap.php';

echo App\Kurulum::ornekMekanlar() . " mekân eklendi.\n";
