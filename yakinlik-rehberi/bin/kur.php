<?php

declare(strict_types=1);

// Kullanım: php bin/kur.php  — tabloları, kategorileri ve ilçeleri oluşturur. Tekrar çalıştırılabilir.
PHP_SAPI === 'cli' || exit(1);
require __DIR__ . '/../app/bootstrap.php';

App\Kurulum::tablolar();
echo 'Veritabanı hazır: ' . count(App\Lookup::kategoriler()) . ' kategori, ' . count(App\Lookup::ilceler()) . " ilçe.\n";
if (!is_writable(App\PhotoStore::klasor())) {
    echo 'UYARI: ' . App\PhotoStore::klasor() . " yazılabilir değil; fotoğraf yüklenemez.\n";
}
