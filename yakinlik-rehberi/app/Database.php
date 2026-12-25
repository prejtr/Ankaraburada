<?php

declare(strict_types=1);

namespace App;

use PDO;

final class Database
{
    private static ?PDO $pdo = null;

    public static function pdo(): PDO
    {
        return self::$pdo ??= new PDO(
            sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
                Env::al('DB_HOST', '127.0.0.1'),
                Env::al('DB_PORT', '3306'),
                Env::al('DB_NAME', 'yakinlik_rehberi'),
            ),
            Env::al('DB_USER'),
            Env::al('DB_PASS'),
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_TIMEOUT => 5,
            ],
        );
    }

    /** @param array<mixed> $veri */
    public static function calistir(string $sql, array $veri = []): \PDOStatement
    {
        $ifade = self::pdo()->prepare($sql);
        $ifade->execute($veri);
        return $ifade;
    }
}
