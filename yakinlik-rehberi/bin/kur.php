<?php

declare(strict_types=1);

// Kullanım: php bin/kur.php  — tabloları, kategorileri ve ilçeleri oluşturur. Tekrar çalıştırılabilir.
PHP_SAPI === 'cli' || exit(1);
require __DIR__ . '/../app/bootstrap.php';

$sql = (string) preg_replace('/^--.*$/m', '', (string) file_get_contents(KOK . '/database/schema.sql'));
foreach (array_filter(array_map('trim', preg_split('/;\s*$/m', $sql) ?: [])) as $komut) {
    App\Database::pdo()->exec($komut);
}
echo "Veritabanı hazır: " . count(App\Lookup::kategoriler()) . ' kategori, ' . count(App\Lookup::ilceler()) . " ilçe.\n";
if (!is_writable(App\PhotoStore::klasor())) {
    echo 'UYARI: ' . App\PhotoStore::klasor() . " yazılabilir değil; fotoğraf yüklenemez.\n";
}
