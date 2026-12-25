<?php

declare(strict_types=1);

// Kullanım: TEST_DB_NAME=yakinlik_test php tests/calistir.php
// Verilen veritabanındaki places tablosunu boşaltır; adı "_test" ile bitmek zorundadır.
PHP_SAPI === 'cli' || exit(1);
$vt = getenv('TEST_DB_NAME') ?: 'yakinlik_test';
str_ends_with($vt, '_test') || exit("Güvenlik: test veritabanının adı _test ile bitmeli.\n");
putenv("DB_NAME=$vt");
putenv('UPLOAD_DIR=' . sys_get_temp_dir());
require __DIR__ . '/../app/bootstrap.php';

use App\Database;
use App\Geo;
use App\PhotoStore;
use App\PlaceRepository;
use App\Text;

$hata = $tamam = 0;
function bekle(string $ad, mixed $gercek, mixed $beklenen): void
{
    global $hata, $tamam;
    if ($gercek === $beklenen) {
        $tamam++;
        return;
    }
    $hata++;
    echo "BAŞARISIZ  $ad\n  beklenen: " . var_export($beklenen, true) . "\n  gelen:    " . var_export($gercek, true) . "\n";
}
$yakin = static fn (float $a, float $b, float $pay) => abs($a - $b) <= $pay;

// --- Haversine: bilinen değerler
bekle('aynı nokta 0', Geo::haversine(39.9, 32.8, 39.9, 32.8), 0.0);
bekle('1 derece enlem ≈ 111,195 km', $yakin(Geo::haversine(39, 32, 40, 32), 111195.1, 1), true);
bekle('Paris–Londra ≈ 343,5 km', $yakin(Geo::haversine(48.8566, 2.3522, 51.5074, -0.1278), 343556, 100), true);
bekle('karşı kutup yarım çevre', $yakin(Geo::haversine(0, 0, 0, 180), M_PI * Geo::DUNYA_YARICAPI_M, 1), true);

// --- Metin
foreach ([[0, '10 m'], [847, '850 m'], [994, '990 m'], [996, '1 km'], [1000, '1 km'], [3420, '3,4 km'], [9940, '9,9 km'], [9960, '10 km'], [27300, '27 km']] as [$m, $metin]) {
    bekle("mesafeMetni($m)", Geo::mesafeMetni((float) $m), $metin);
}
bekle('sade', Text::sade('  ANITKABİR  Çıkrıkçılar Ğ '), 'anitkabir cikrikcilar g');
bekle('sade: ayrık noktalı İ', Text::sade("I\u{307}nözü"), 'inozu');
bekle('slug', Text::slug('Şehrin Işığı & Kahve/Ev!'), 'sehrin-isigi-kahve-ev');
bekle('slug boş', Text::slug('***'), 'mekan');
bekle('Ankara içi', Geo::ankarada(39.92, 32.85), true);
bekle('enlem/boylam karışık', Geo::ankarada(32.85, 39.92), false);

// --- Veritabanı
foreach (array_filter(array_map('trim', preg_split('/;\s*$/m', (string) preg_replace('/^--.*$/m', '', (string) file_get_contents(KOK . '/database/schema.sql'))) ?: [])) as $komut) {
    Database::pdo()->exec($komut);
}
Database::pdo()->exec('DELETE FROM places');
$ben = ['lat' => 39.9208, 'lng' => 32.8541];
$ekle = static fn (string $ad, float $lat, float $lng, int $kat = 3, int $ilce = 7, int $yayin = 1) => PlaceRepository::ekle([
    'name' => $ad, 'category_id' => $kat, 'district_id' => $ilce, 'summary' => 'Özet', 'description' => '', 'address' => '',
    'lat' => $lat, 'lng' => $lng, 'photo' => null, 'photo_credit' => '', 'photo_source' => '', 'is_published' => $yayin,
]);
// Kuzeye tam 900 m, 1100 m, 2,9 km, 3,1 km, 12 km
$derece = static fn (float $m) => rad2deg($m / Geo::DUNYA_YARICAPI_M);
foreach ([12000 => 'Uzak Göl', 900 => 'Işık Kafe', 3100 => 'Çınar Park', 1100 => 'Köşe %50 Kafe', 2900 => 'Şehir Müzesi'] as $m => $ad) {
    $ekle($ad, $ben['lat'] + $derece($m), $ben['lng'], $m === 2900 ? 7 : 3, $m === 12000 ? 12 : 7);
}
$gizliId = $ekle('Taslak Yer', $ben['lat'], $ben['lng'], 3, 7, 0);
$adlar = static fn (array $s, ?array $k) => array_column(PlaceRepository::yakindakiler($s, $k)['kayitlar'], 'name');

bekle('en yakından en uzağa, taslak görünmez', $adlar([], $ben), ['Işık Kafe', 'Köşe %50 Kafe', 'Şehir Müzesi', 'Çınar Park', 'Uzak Göl']);
bekle('1 km', $adlar(['mesafe' => 1], $ben), ['Işık Kafe']);
bekle('3 km', $adlar(['mesafe' => 3], $ben), ['Işık Kafe', 'Köşe %50 Kafe', 'Şehir Müzesi']);
bekle('5 km', count($adlar(['mesafe' => 5], $ben)), 4);
bekle('kategori', $adlar(['kategori' => 'muzeler'], $ben), ['Şehir Müzesi']);
bekle('ilçe', $adlar(['ilce' => 'golbasi'], $ben), ['Uzak Göl']);
bekle('Türkçe karaktersiz arama', $adlar(['q' => 'isik'], $ben), ['Işık Kafe']);
bekle('büyük harfle arama', $adlar(['q' => 'ŞEHİR'], $ben), ['Şehir Müzesi']);
bekle('yüzde işareti joker değil', $adlar(['q' => '%50'], $ben), ['Köşe %50 Kafe']);
bekle('SQL enjeksiyonu etkisiz', $adlar(['q' => "' OR 1=1 -- "], $ben), []);
bekle('konumsuz mesafe süzgeci yok sayılır', count($adlar(['mesafe' => 1], null)), 5);
bekle('konumsuz mesafe boş', PlaceRepository::yakindakiler([], null)['kayitlar'][0]['mesafe_m'], null);

$ilk = PlaceRepository::yakindakiler([], $ben)['kayitlar'][0];
bekle('SQL ve PHP Haversine aynı', $yakin((float) $ilk['mesafe_m'], Geo::haversine($ben['lat'], $ben['lng'], (float) $ilk['lat'], (float) $ilk['lng']), 0.01), true);
$s1 = PlaceRepository::yakindakiler([], $ben, 1, 2)['kayitlar'];
$s2 = PlaceRepository::yakindakiler([], $ben, 2, 2)['kayitlar'];
bekle('sayfalama', array_column([...$s1, ...$s2], 'name'), ['Işık Kafe', 'Köşe %50 Kafe', 'Şehir Müzesi', 'Çınar Park']);

// Sınır kutusu hiçbir noktayı yanlış elememeli: rastgele 2000 noktada kutu ile kesin hesap karşılaştırılır
mt_srand(42);
$kacan = 0;
for ($i = 0; $i < 2000; $i++) {
    $lat = 39.9 + mt_rand(-1500, 1500) / 10000;
    $lng = 32.8 + mt_rand(-1500, 1500) / 10000;
    [$g, $k, $b, $d] = Geo::kutu(39.9, 32.8, 10000);
    $kacan += Geo::haversine(39.9, 32.8, $lat, $lng) <= 10000 && ($lat < $g || $lat > $k || $lng < $b || $lng > $d) ? 1 : 0;
}
bekle('sınır kutusu eksiksiz', $kacan, 0);

$ikinci = PlaceRepository::idIle($ekle('Işık Kafe', 39.9, 32.8));
bekle('aynı ad, farklı adres', $ikinci['slug'], 'isik-kafe-2');
bekle('taslak adresten açılmaz', PlaceRepository::slugIle(PlaceRepository::idIle($gizliId)['slug']), null);

// --- Fotoğraf
$red = static function (string $icerik): string {
    $t = (string) tempnam(sys_get_temp_dir(), 'f');
    file_put_contents($t, $icerik);
    try {
        PhotoStore::kaydet($t);
        return 'kabul';
    } catch (DomainException) {
        return 'ret';
    } finally {
        unlink($t);
    }
};
$jpeg = static function (int $g, int $y): string {
    ob_start();
    imagejpeg(imagecreatetruecolor($g, $y));
    return (string) ob_get_clean();
};
bekle('PHP dosyası reddedilir', $red('<?php echo 1;'), 'ret');
bekle('SVG reddedilir', $red('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'ret');
bekle('GIF başlıklı PHP reddedilir', $red("GIF89a\x01\x00\x01\x00<?php echo 1;"), 'ret');
bekle('küçük görsel reddedilir', $red($jpeg(100, 100)), 'ret');
$t = (string) tempnam(sys_get_temp_dir(), 'f');
file_put_contents($t, $jpeg(1600, 1200) . '<?php system("id"); ?>');
$ad = PhotoStore::kaydet($t);
unlink($t);
$dosyalar = array_map(static fn ($s) => PhotoStore::klasor() . "/$ad-$s", ['l.webp', 's.webp', 'og.jpg']);
bekle('üç boy üretilir', count(array_filter($dosyalar, 'is_file')), 3);
bekle('eklenmiş kod temizlenir', str_contains(implode('', array_map('file_get_contents', $dosyalar)), '<?php'), false);
bekle('paylaşım görseli 1200×630', array_slice((array) getimagesize($dosyalar[2]), 0, 2), [1200, 630]);
PhotoStore::sil($ad);
bekle('silme', count(array_filter($dosyalar, 'is_file')), 0);

echo "$tamam başarılı, $hata başarısız\n";
exit($hata ? 1 : 0);
