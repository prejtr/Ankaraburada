<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Auth;
use App\Env;
use App\Geo;
use App\Http;
use App\Lookup;
use App\PhotoStore;
use App\PlaceRepository;

final class AdminController
{
    private const HERKESE_ACIK = ['girisFormu', 'giris', 'kurulumFormu', 'kurulum'];

    /** @var array<string, mixed>|null */
    private ?array $yonetici = null;

    /** Her yönetim isteğinden önce: oturum, yetki ve CSRF denetimi. */
    public function hazirla(string $metot): bool
    {
        Auth::oturumuBaslat();
        $this->yonetici = Auth::yonetici();
        if (!$this->yonetici && !in_array($metot, self::HERKESE_ACIK, true)) {
            Http::yonlendir('yonetim/giris');
            return false;
        }
        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
            // Sunucunun post_max_size sınırı aşılınca PHP tüm formu boşaltır.
            if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
                $this->uyar('Gönderilen dosya sunucu sınırını aşıyor (' . ini_get('post_max_size') . '). Daha küçük bir fotoğraf seçin.', 413);
                return false;
            }
            if (!Auth::csrfGecerli()) {
                $this->uyar('Oturumun süresi dolmuş. Geri dönüp sayfayı yenileyin ve tekrar deneyin.', 403);
                return false;
            }
        }
        return true;
    }

    public function girisFormu(string $hata = '', string $kullanici = '', int $kod = 200): void
    {
        if ($this->yonetici) {
            Http::yonlendir('yonetim');
            return;
        }
        $this->goster('giris', ['baslik' => 'Yönetici girişi', 'hata' => $hata, 'kullanici' => $kullanici], $kod);
    }

    public function giris(): void
    {
        $kullanici = Http::metin($_POST, 'kullanici', 60);
        $hata = Auth::girisYap($kullanici, self::parolaAl('parola'));
        $hata ? $this->girisFormu($hata, $kullanici, 401) : Http::yonlendir('yonetim');
    }

    public function cikis(): void
    {
        Auth::cikis();
        Http::yonlendir('yonetim/giris');
    }

    public function kurulumFormu(string $hata = '', int $kod = 200): void
    {
        // Yönetici oluştuktan sonra ya da anahtar tanımlı değilken bu sayfa yoktur.
        if (!self::kurulumAcik()) {
            SiteController::bulunamadi();
            return;
        }
        $this->goster('kurulum', ['baslik' => 'İlk yöneticiyi oluştur', 'hata' => $hata, 'kullanici' => Http::metin($_POST, 'kullanici', 60)], $kod);
    }

    public function kurulum(): void
    {
        if (!self::kurulumAcik()) {
            SiteController::bulunamadi();
            return;
        }
        if (Auth::sinirAsildi('(kurulum)')) {
            $this->kurulumFormu('Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar deneyin.', 429);
            return;
        }
        if (!hash_equals(Env::al('KURULUM_ANAHTARI'), Http::metin($_POST, 'anahtar', 200))) {
            Auth::denemeYaz('(kurulum)');
            $this->kurulumFormu('Kurulum anahtarı hatalı.', 403);
            return;
        }
        $kullanici = Http::metin($_POST, 'kullanici', 60);
        $parola = self::parolaAl('parola');
        $hata = Auth::hesapHatasi($kullanici, $parola)
            ?? ($parola !== self::parolaAl('parola2') ? 'Parolalar aynı değil.' : null);
        if ($hata) {
            $this->kurulumFormu($hata, 422);
            return;
        }
        Auth::yoneticiEkle($kullanici, $parola);
        Auth::girisYap($kullanici, $parola);
        $this->bildir('Yönetici hesabı oluşturuldu. .env dosyasındaki KURULUM_ANAHTARI satırını boşaltabilirsiniz.');
        Http::yonlendir('yonetim');
    }

    private static function kurulumAcik(): bool
    {
        return strlen(Env::al('KURULUM_ANAHTARI')) >= 16 && !Auth::yoneticiVar();
    }

    public function parolaFormu(string $hata = '', int $kod = 200): void
    {
        $this->goster('parola', ['baslik' => 'Parola değiştir', 'hata' => $hata], $kod);
    }

    public function parola(): void
    {
        $yeni = self::parolaAl('yeni');
        $hata = match (true) {
            Auth::sinirAsildi($this->yonetici['username']) => 'Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar deneyin.',
            !password_verify(self::parolaAl('mevcut'), $this->yonetici['password_hash']) => 'Mevcut parola hatalı.',
            $yeni !== self::parolaAl('yeni2') => 'Yeni parolalar aynı değil.',
            default => Auth::parolaHatasi($yeni),
        };
        if ($hata) {
            if ($hata === 'Mevcut parola hatalı.') {
                Auth::denemeYaz($this->yonetici['username']);
            }
            $this->parolaFormu($hata, 422);
            return;
        }
        $ozet = password_hash($yeni, PASSWORD_DEFAULT);
        \App\Database::calistir('UPDATE admins SET password_hash = ? WHERE id = ?', [$ozet, $this->yonetici['id']]);
        Auth::oturumAc((int) $this->yonetici['id'], $ozet);
        $this->bildir('Parola değiştirildi. Diğer cihazlardaki oturumlar kapatıldı.');
        Http::yonlendir('yonetim');
    }

    public function liste(): void
    {
        $q = Http::metin($_GET, 'q', 80);
        $kategori = (int) Http::metin($_GET, 'kategori', 3);
        $durum = Http::metin($_GET, 'durum', 10);
        $sayfa = min(10000, max(1, (int) Http::metin($_GET, 'sayfa', 5)));
        $sonuc = PlaceRepository::yonetimListesi($q, $kategori, $durum, $sayfa);
        $this->goster('liste', compact('q', 'kategori', 'durum', 'sayfa') + $sonuc
            + ['baslik' => 'Mekânlar', 'sayfaSayisi' => (int) ceil($sonuc['toplam'] / 50)]);
    }

    public function yeni(): void
    {
        $this->form(null, [
            'name' => '', 'category_id' => 0, 'district_id' => 0, 'summary' => '', 'description' => '', 'address' => '',
            'lat' => '', 'lng' => '', 'photo' => null, 'photo_credit' => '', 'photo_source' => '', 'is_published' => 1,
        ]);
    }

    public function ekle(): void
    {
        $this->kaydet(null);
    }

    public function duzenle(string $id): void
    {
        $mekan = PlaceRepository::idIle((int) $id);
        $mekan ? $this->form($mekan, $mekan) : $this->uyar('Bu mekân bulunamadı; silinmiş olabilir.', 404);
    }

    public function guncelle(string $id): void
    {
        $mekan = PlaceRepository::idIle((int) $id);
        $mekan ? $this->kaydet($mekan) : $this->uyar('Bu mekân bulunamadı; silinmiş olabilir.', 404);
    }

    public function sil(string $id): void
    {
        $mekan = PlaceRepository::idIle((int) $id);
        if ($mekan) {
            PlaceRepository::sil((int) $id);
            PhotoStore::sil($mekan['photo']);
            $this->bildir("“{$mekan['name']}” silindi.");
        }
        Http::yonlendir('yonetim');
    }

    private function kaydet(?array $eski): void
    {
        [$veri, $hatalar] = self::dogrula($_POST);
        $veri['photo'] = $eski['photo'] ?? null;
        $yeniFoto = null;

        $dosya = $_FILES['foto'] ?? null;
        $yuklemeHatasi = is_array($dosya) && !is_array($dosya['error']) ? $dosya['error'] : UPLOAD_ERR_NO_FILE;
        if ($yuklemeHatasi === UPLOAD_ERR_INI_SIZE || $yuklemeHatasi === UPLOAD_ERR_FORM_SIZE) {
            $hatalar['foto'] = 'Fotoğraf sunucu sınırını aşıyor (' . ini_get('upload_max_filesize') . ').';
        } elseif ($yuklemeHatasi !== UPLOAD_ERR_OK && $yuklemeHatasi !== UPLOAD_ERR_NO_FILE) {
            $hatalar['foto'] = 'Fotoğraf yüklenemedi, tekrar deneyin.';
        } elseif ($yuklemeHatasi === UPLOAD_ERR_OK && !$hatalar && is_uploaded_file($dosya['tmp_name'])) {
            try {
                $veri['photo'] = $yeniFoto = PhotoStore::kaydet($dosya['tmp_name']);
            } catch (\DomainException $h) {
                $hatalar['foto'] = $h->getMessage();
            }
        } elseif ($yuklemeHatasi === UPLOAD_ERR_OK) {
            $hatalar['foto'] = 'Diğer hataları düzelttikten sonra fotoğrafı yeniden seçin.';
        }
        $fotoKaldir = !$yeniFoto && !empty($_POST['foto_kaldir']);

        if ($hatalar) {
            $this->form($eski, $veri, $hatalar);
            return;
        }
        if ($fotoKaldir) {
            $veri['photo'] = null;
        }
        try {
            $eski ? PlaceRepository::guncelle((int) $eski['id'], $veri) : PlaceRepository::ekle($veri);
        } catch (\Throwable $h) {
            PhotoStore::sil($yeniFoto);
            throw $h;
        }
        if ($eski && $eski['photo'] !== $veri['photo']) {
            PhotoStore::sil($eski['photo']);
        }
        $this->bildir("“{$veri['name']}” " . ($eski ? 'güncellendi.' : 'eklendi.'));
        Http::yonlendir('yonetim');
    }

    /** @return array{0: array<string, mixed>, 1: array<string, string>} */
    private static function dogrula(array $g): array
    {
        $h = [];
        $veri = [
            'name' => Http::metin($g, 'name', 200),
            'category_id' => (int) Http::metin($g, 'category_id', 3),
            'district_id' => (int) Http::metin($g, 'district_id', 3),
            'summary' => Http::metin($g, 'summary', 400),
            'description' => Http::metin($g, 'description', 15000),
            'address' => Http::metin($g, 'address', 400),
            'lat' => str_replace(',', '.', Http::metin($g, 'lat', 30)),
            'lng' => str_replace(',', '.', Http::metin($g, 'lng', 30)),
            'photo_credit' => Http::metin($g, 'photo_credit', 255),
            'photo_source' => Http::metin($g, 'photo_source', 500),
            'is_published' => empty($g['is_published']) ? 0 : 1,
        ];
        if (mb_strlen($veri['name']) < 2 || mb_strlen($veri['name']) > 120) {
            $h['name'] = 'Mekân adı 2–120 karakter olmalı.';
        }
        if (!in_array($veri['category_id'], array_column(Lookup::kategoriler(), 'id'), true)) {
            $h['category_id'] = 'Kategori seçin.';
        }
        if (!in_array($veri['district_id'], array_column(Lookup::ilceler(), 'id'), true)) {
            $h['district_id'] = 'İlçe seçin.';
        }
        if (mb_strlen($veri['summary']) < 10 || mb_strlen($veri['summary']) > 200) {
            $h['summary'] = 'Kısa açıklama 10–200 karakter olmalı.';
        }
        if (mb_strlen($veri['address']) > 255) {
            $h['address'] = 'Adres en fazla 255 karakter olabilir.';
        }
        if (!is_numeric($veri['lat']) || !is_numeric($veri['lng'])) {
            $h['konum'] = 'Haritaya dokunarak konumu işaretleyin ya da koordinatları yazın.';
        } elseif (!Geo::ankarada((float) $veri['lat'], (float) $veri['lng'])) {
            $h['konum'] = 'Bu koordinat Ankara sınırlarının dışında. Enlem (yaklaşık 39,9) ile boylam (yaklaşık 32,8) yer değiştirmiş olabilir.';
        }
        if ($veri['photo_source'] !== '' && !preg_match('#^https?://#i', $veri['photo_source'])) {
            $h['photo_source'] = 'Kaynak bağlantısı http:// veya https:// ile başlamalı.';
        }
        return [$veri, $h];
    }

    private function form(?array $kayit, array $veri, array $hatalar = []): void
    {
        $this->goster('form', [
            'baslik' => $kayit ? 'Mekânı düzenle' : 'Yeni mekân',
            'kayit' => $kayit, 'veri' => $veri, 'hatalar' => $hatalar,
        ], $hatalar ? 422 : 200);
    }

    /** Parolalar kırpılmadan alınır: baştaki/sondaki boşluk da parolanın parçasıdır. */
    private static function parolaAl(string $ad): string
    {
        return is_string($_POST[$ad] ?? null) ? $_POST[$ad] : '';
    }

    private function bildir(string $mesaj): void
    {
        $_SESSION['bildirim'] = $mesaj;
    }

    private function uyar(string $mesaj, int $kod): void
    {
        $this->goster('uyari', ['baslik' => 'İşlem yapılamadı', 'mesaj' => $mesaj], $kod);
    }

    private function goster(string $dosya, array $veri, int $kod = 200): void
    {
        $bildirim = $_SESSION['bildirim'] ?? '';
        unset($_SESSION['bildirim']);
        Http::html(gorunum('admin/_duzen', [
            'yonetici' => $this->yonetici,
            'baslik' => $veri['baslik'],
            'bildirim' => $bildirim,
            'icerik' => gorunum("admin/$dosya", $veri),
        ]), $kod);
    }
}
