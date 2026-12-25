<?php
// Kurulum ekranı. Bu dosya eski PHP sürümlerinde de okunabilmeli ki sürüm uyarısı görünebilsin.
if (PHP_VERSION_ID < 80100) {
    header('Content-Type: text/html; charset=utf-8');
    exit('Bu site PHP 8.1 veya üstünü ister. Sunucudaki sürüm: ' . PHP_VERSION . '. Hosting panelinden PHP sürümünü yükseltip sayfayı yenileyin.');
}
require __DIR__ . '/../app/kurulum-ekrani.php';
