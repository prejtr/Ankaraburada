<?php

declare(strict_types=1);

namespace App;

final class PlaceRepository
{
    public const SAYFA_BOYU = 24;
    private const HARITA_SINIRI = 2000;

    private const SECIM = 'p.*, c.slug AS kategori_slug, c.name AS kategori, c.icon AS ikon,
        d.slug AS ilce_slug, d.name AS ilce';
    private const TABLO = 'places p JOIN categories c ON c.id = p.category_id JOIN districts d ON d.id = p.district_id';

    /**
     * Süzülmüş mekânlar. Konum varsa en yakından uzağa, yoksa en yeniden eskiye.
     *
     * @param array{kategori?: string, ilce?: string, q?: string, mesafe?: int} $suzgec mesafe: km, 0 = tümü
     * @param array{lat: float, lng: float}|null $konum
     * @return array{toplam: int, kayitlar: list<array<string, mixed>>}
     */
    public static function yakindakiler(array $suzgec, ?array $konum, int $sayfa = 1, int $boy = self::SAYFA_BOYU): array
    {
        $kosul = ['p.is_published = 1'];
        $veri = [];
        if (!empty($suzgec['kategori'])) {
            $kosul[] = 'c.slug = ?';
            $veri[] = $suzgec['kategori'];
        }
        if (!empty($suzgec['ilce'])) {
            $kosul[] = 'd.slug = ?';
            $veri[] = $suzgec['ilce'];
        }
        $aranan = Text::sade($suzgec['q'] ?? '');
        if ($aranan !== '') {
            $kosul[] = 'p.search_name LIKE ?';
            $veri[] = '%' . addcslashes($aranan, '%_\\') . '%';
        }

        $yaricap = $konum ? ($suzgec['mesafe'] ?? 0) * 1000 : 0;
        if ($yaricap > 0) {
            // Önce indeksli kaba kutu, sonra aşağıda kesin Haversine sınırı.
            $kosul[] = 'p.lat BETWEEN ? AND ? AND p.lng BETWEEN ? AND ?';
            array_push($veri, ...Geo::kutu($konum['lat'], $konum['lng'], $yaricap));
        }

        $mesafe = $konum ? Geo::haversineSql() : 'NULL';
        $mesafeVeri = $konum ? [$konum['lat'], $konum['lat'], $konum['lng']] : [];
        $ic = 'SELECT ' . self::SECIM . ", $mesafe AS mesafe_m FROM " . self::TABLO . ' WHERE ' . implode(' AND ', $kosul);
        $dis = $yaricap > 0 ? ' WHERE mesafe_m <= ' . (int) $yaricap : '';
        $tumVeri = [...$mesafeVeri, ...$veri];

        $toplam = (int) Database::calistir("SELECT COUNT(*) FROM ($ic) s$dis", $tumVeri)->fetchColumn();
        $sira = $konum ? 'mesafe_m, id' : 'id DESC';
        $atla = (max(1, $sayfa) - 1) * $boy;
        $kayitlar = Database::calistir("SELECT * FROM ($ic) s$dis ORDER BY $sira LIMIT $boy OFFSET $atla", $tumVeri)->fetchAll();

        return ['toplam' => $toplam, 'kayitlar' => $kayitlar];
    }

    /** Harita için aynı süzgeç, tek seferde. */
    public static function haritadakiler(array $suzgec, ?array $konum): array
    {
        return self::yakindakiler($suzgec, $konum, 1, self::HARITA_SINIRI)['kayitlar'];
    }

    public static function slugIle(string $slug): ?array
    {
        return self::tek('p.slug = ? AND p.is_published = 1', $slug);
    }

    public static function idIle(int $id): ?array
    {
        return self::tek('p.id = ?', $id);
    }

    private static function tek(string $kosul, string|int $deger): ?array
    {
        return Database::calistir('SELECT ' . self::SECIM . ' FROM ' . self::TABLO . " WHERE $kosul", [$deger])->fetch() ?: null;
    }

    /** Bir mekânın en yakın komşuları. */
    public static function komsular(array $mekan, int $adet = 4): array
    {
        $kayitlar = self::yakindakiler([], ['lat' => (float) $mekan['lat'], 'lng' => (float) $mekan['lng']], 1, $adet + 1)['kayitlar'];
        return array_slice(array_values(array_filter($kayitlar, static fn ($k) => $k['id'] !== $mekan['id'])), 0, $adet);
    }

    public static function siteHaritasi(): array
    {
        return Database::calistir('SELECT slug, updated_at FROM places WHERE is_published = 1 ORDER BY id')->fetchAll();
    }

    /** @return array{toplam: int, kayitlar: list<array<string, mixed>>} */
    public static function yonetimListesi(string $q, int $kategoriId, string $durum, int $sayfa, int $boy = 50): array
    {
        $kosul = ['1 = 1'];
        $veri = [];
        if (($aranan = Text::sade($q)) !== '') {
            $kosul[] = 'p.search_name LIKE ?';
            $veri[] = '%' . addcslashes($aranan, '%_\\') . '%';
        }
        if ($kategoriId > 0) {
            $kosul[] = 'p.category_id = ?';
            $veri[] = $kategoriId;
        }
        if ($durum === 'yayinda' || $durum === 'taslak') {
            $kosul[] = 'p.is_published = ' . ($durum === 'yayinda' ? 1 : 0);
        }
        $nereden = ' FROM ' . self::TABLO . ' WHERE ' . implode(' AND ', $kosul);
        return [
            'toplam' => (int) Database::calistir("SELECT COUNT(*)$nereden", $veri)->fetchColumn(),
            'kayitlar' => Database::calistir(
                'SELECT ' . self::SECIM . "$nereden ORDER BY p.updated_at DESC, p.id DESC LIMIT $boy OFFSET " . (max(1, $sayfa) - 1) * $boy,
                $veri,
            )->fetchAll(),
        ];
    }

    private const ALANLAR = ['name', 'category_id', 'district_id', 'summary', 'description', 'address', 'lat', 'lng',
        'photo', 'photo_credit', 'photo_source', 'is_published'];

    /** @param array<string, mixed> $veri ALANLAR anahtarlarıyla */
    public static function ekle(array $veri): int
    {
        $degerler = array_map(static fn ($a) => $veri[$a], self::ALANLAR);
        $degerler[] = Text::sade($veri['name']);
        $temel = Text::slug($veri['name']);
        for ($n = 1; ; $n++) {
            $slug = $n === 1 ? $temel : "$temel-$n";
            try {
                Database::calistir(
                    'INSERT INTO places (' . implode(', ', self::ALANLAR) . ', search_name, slug) VALUES ('
                    . implode(', ', array_fill(0, count($degerler) + 1, '?')) . ')',
                    [...$degerler, $slug],
                );
                return (int) Database::pdo()->lastInsertId();
            } catch (\PDOException $hata) {
                // 1062: aynı ad daha önce kullanılmış; "-2", "-3" ile dene.
                if (($hata->errorInfo[1] ?? 0) !== 1062 || $n > 200) {
                    throw $hata;
                }
            }
        }
    }

    /** Adres (slug) bilerek değişmez: paylaşılan ve arama motorundaki bağlantılar kırılmasın. */
    public static function guncelle(int $id, array $veri): void
    {
        $degerler = array_map(static fn ($a) => $veri[$a], self::ALANLAR);
        Database::calistir(
            'UPDATE places SET ' . implode(' = ?, ', self::ALANLAR) . ' = ?, search_name = ? WHERE id = ?',
            [...$degerler, Text::sade($veri['name']), $id],
        );
    }

    public static function sil(int $id): void
    {
        Database::calistir('DELETE FROM places WHERE id = ?', [$id]);
    }
}
