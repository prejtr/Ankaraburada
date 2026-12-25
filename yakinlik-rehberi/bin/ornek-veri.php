<?php

declare(strict_types=1);

// Kullanım: php bin/ornek-veri.php  — database/seed/mekanlar.json içindeki mekânları ekler.
// Aynı ada sahip mekân varsa atlar; tekrar çalıştırmak kopya üretmez.
PHP_SAPI === 'cli' || exit(1);
require __DIR__ . '/../app/bootstrap.php';

use App\Database;
use App\Lookup;
use App\PhotoStore;
use App\PlaceRepository;

$liste = json_decode((string) file_get_contents(KOK . '/database/seed/mekanlar.json'), true, flags: JSON_THROW_ON_ERROR);
$eklenen = 0;
foreach ($liste as $m) {
    if (Database::calistir('SELECT 1 FROM places WHERE name = ?', [$m['name']])->fetchColumn()) {
        continue;
    }
    $dosya = isset($m['photo']) ? KOK . '/database/seed/fotograflar/' . $m['photo'] : null;
    PlaceRepository::ekle([
        'category_id' => Lookup::kategoriler()[$m['category']]['id'],
        'district_id' => Lookup::ilceler()[$m['district']]['id'],
        'photo' => $dosya ? PhotoStore::kaydet($dosya) : null,
        'photo_credit' => $m['photo_credit'] ?? '',
        'photo_source' => $m['photo_source'] ?? '',
        'is_published' => 1,
    ] + $m);
    $eklenen++;
}
echo "$eklenen mekân eklendi, " . (count($liste) - $eklenen) . " mekân zaten vardı.\n";
