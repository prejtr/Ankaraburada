<?php

declare(strict_types=1);

// Kullanım: php bin/yonetici.php kullanici-adi  — yönetici ekler ya da var olanın parolasını sıfırlar.
PHP_SAPI === 'cli' || exit(1);
require __DIR__ . '/../app/bootstrap.php';

$kullanici = $argv[1] ?? '';
fwrite(STDERR, 'Parola (yazarken görünür): ');
$parola = rtrim((string) fgets(STDIN), "\r\n");
if ($hata = App\Auth::hesapHatasi($kullanici, $parola)) {
    fwrite(STDERR, "\n$hata\n");
    exit(1);
}
$varMi = App\Database::calistir('SELECT id FROM admins WHERE username = ?', [$kullanici])->fetchColumn();
if ($varMi) {
    App\Database::calistir('UPDATE admins SET password_hash = ? WHERE id = ?', [password_hash($parola, PASSWORD_DEFAULT), $varMi]);
} else {
    App\Auth::yoneticiEkle($kullanici, $parola);
}
echo "\n" . ($varMi ? 'Parola güncellendi' : 'Yönetici eklendi') . ": $kullanici\n";
