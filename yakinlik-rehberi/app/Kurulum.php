<?php

declare(strict_types=1);

namespace App;

/** Tabloların ve başlangıç mekânlarının yüklenmesi (komut satırı ve kurulum ekranı ortak kullanır). */
final class Kurulum
{
    public static function tablolar(): void
    {
        $sql = (string) preg_replace('/^--.*$/m', '', (string) file_get_contents(KOK . '/database/schema.sql'));
        foreach (array_filter(array_map('trim', preg_split('/;\s*$/m', $sql) ?: [])) as $komut) {
            Database::pdo()->exec($komut);
        }
    }

    /** Aynı ada sahip mekân varsa atlar. Dönen değer: eklenen mekân sayısı. */
    public static function ornekMekanlar(): int
    {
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
        return $eklenen;
    }
}
