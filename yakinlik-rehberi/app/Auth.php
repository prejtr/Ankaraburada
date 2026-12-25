<?php

declare(strict_types=1);

namespace App;

final class Auth
{
    private const HAREKETSIZLIK_SN = 2 * 3600;
    private const EN_UZUN_SN = 12 * 3600;
    private const PENCERE_DK = 15;
    private const HESAP_SINIRI = 5;
    private const IP_SINIRI = 20;
    public const EN_AZ_PAROLA = 10;

    public static function oturumuBaslat(): void
    {
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.gc_maxlifetime', (string) self::EN_UZUN_SN);
        session_name('ab_yonetim');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => yol('yonetim'),
            'secure' => Http::guvenli(),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
        session_start();
    }

    /** @return array<string, mixed>|null geçerli oturumun yöneticisi */
    public static function yonetici(): ?array
    {
        $o = $_SESSION['yonetici'] ?? null;
        if (!$o) {
            return null;
        }
        $simdi = time();
        $yonetici = $simdi - $o['son'] <= self::HAREKETSIZLIK_SN && $simdi - $o['giris'] <= self::EN_UZUN_SN
            ? Database::calistir('SELECT * FROM admins WHERE id = ?', [$o['id']])->fetch()
            : null;
        // Parola değiştiyse eski oturumlar geçersizdir.
        if (!$yonetici || !hash_equals($o['iz'], self::iz($yonetici['password_hash']))) {
            unset($_SESSION['yonetici']);
            return null;
        }
        $_SESSION['yonetici']['son'] = $simdi;
        return $yonetici;
    }

    /** @return string|null hata metni; başarılıysa null */
    public static function girisYap(string $kullanici, string $parola): ?string
    {
        if (self::sinirAsildi($kullanici)) {
            return 'Çok fazla hatalı deneme yapıldı. ' . self::PENCERE_DK . ' dakika sonra tekrar deneyin.';
        }
        $yonetici = Database::calistir('SELECT * FROM admins WHERE username = ?', [$kullanici])->fetch();
        // Hesap yoksa da aynı süre harcansın ki kullanıcı adı tahmin edilemesin.
        $ozet = $yonetici['password_hash'] ?? password_hash('yok', PASSWORD_DEFAULT);
        if (!password_verify($parola, $ozet) || !$yonetici) {
            self::denemeYaz($kullanici);
            return 'Kullanıcı adı veya parola hatalı.';
        }
        if (password_needs_rehash($ozet, PASSWORD_DEFAULT)) {
            $ozet = password_hash($parola, PASSWORD_DEFAULT);
        }
        Database::calistir('UPDATE admins SET password_hash = ?, last_login_at = NOW() WHERE id = ?', [$ozet, $yonetici['id']]);
        Database::calistir('DELETE FROM login_attempts WHERE username = ? AND ip = ?', [$kullanici, self::ip()]);
        self::oturumAc((int) $yonetici['id'], $ozet);
        return null;
    }

    public static function oturumAc(int $id, string $parolaOzeti): void
    {
        session_regenerate_id(true);
        unset($_SESSION['csrf']);
        $_SESSION['yonetici'] = ['id' => $id, 'giris' => time(), 'son' => time(), 'iz' => self::iz($parolaOzeti)];
    }

    public static function cikis(): void
    {
        $_SESSION = [];
        session_regenerate_id(true);
    }

    public static function yoneticiVar(): bool
    {
        return (bool) Database::calistir('SELECT 1 FROM admins LIMIT 1')->fetchColumn();
    }

    /** @return string|null hata metni */
    public static function hesapHatasi(string $kullanici, string $parola): ?string
    {
        if (!preg_match('/^[a-zA-Z0-9._@-]{3,60}$/', $kullanici)) {
            return 'Kullanıcı adı 3–60 karakter olmalı; harf (Türkçe karaktersiz), rakam ve . _ @ - kullanabilirsiniz.';
        }
        return self::parolaHatasi($parola);
    }

    public static function parolaHatasi(string $parola): ?string
    {
        if (mb_strlen($parola) < self::EN_AZ_PAROLA) {
            return 'Parola en az ' . self::EN_AZ_PAROLA . ' karakter olmalı.';
        }
        // bcrypt 72 bayttan sonrasını yok sayar; sessizce kırpılmasın.
        return strlen($parola) > 72 ? 'Parola çok uzun (en fazla 72 bayt).' : null;
    }

    public static function yoneticiEkle(string $kullanici, string $parola): int
    {
        Database::calistir('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [$kullanici, password_hash($parola, PASSWORD_DEFAULT)]);
        return (int) Database::pdo()->lastInsertId();
    }

    public static function sinirAsildi(string $kullanici): bool
    {
        $sayim = Database::calistir(
            'SELECT COUNT(*) AS ip_adet, COALESCE(SUM(username = ?), 0) AS hesap_adet FROM login_attempts
             WHERE ip = ? AND attempted_at > NOW() - INTERVAL ' . self::PENCERE_DK . ' MINUTE',
            [$kullanici, self::ip()],
        )->fetch();
        return $sayim['ip_adet'] >= self::IP_SINIRI || $sayim['hesap_adet'] >= self::HESAP_SINIRI;
    }

    public static function denemeYaz(string $kullanici): void
    {
        Database::calistir('DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL 1 DAY');
        Database::calistir('INSERT INTO login_attempts (ip, username) VALUES (?, ?)', [self::ip(), $kullanici]);
    }

    public static function csrf(): string
    {
        return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    }

    public static function csrfGecerli(): bool
    {
        $gelen = $_POST['csrf'] ?? '';
        return is_string($gelen) && isset($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $gelen);
    }

    private static function iz(string $ozet): string
    {
        return hash('sha256', $ozet);
    }

    private static function ip(): string
    {
        return substr($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0', 0, 45);
    }
}
