<?php

declare(strict_types=1);

namespace App;

/** Kategori ve ilçe listeleri (istek başına bir kez okunur). */
final class Lookup
{
    /** @return array<string, array<string, mixed>> slug => kategori (yayındaki mekân sayısıyla) */
    public static function kategoriler(): array
    {
        static $liste = null;
        return $liste ??= array_column(Database::calistir(
            'SELECT c.*, (SELECT COUNT(*) FROM places p WHERE p.category_id = c.id AND p.is_published = 1) AS adet
             FROM categories c ORDER BY c.sort_order',
        )->fetchAll(), null, 'slug');
    }

    /** @return array<string, array<string, mixed>> slug => ilçe */
    public static function ilceler(): array
    {
        static $liste = null;
        // Kimlikler alfabetik verildi; Türkçe sıralama için veritabanı harmanlamasına gerek yok.
        return $liste ??= array_column(Database::calistir(
            'SELECT d.*, (SELECT COUNT(*) FROM places p WHERE p.district_id = d.id AND p.is_published = 1) AS adet
             FROM districts d ORDER BY d.id',
        )->fetchAll(), null, 'slug');
    }
}
