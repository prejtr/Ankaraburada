-- Ankara Burada — Yakınlık Rehberi veritabanı şeması (MySQL 8 / MariaDB 10.5+)
-- Tekrar çalıştırılması güvenlidir: var olan tabloya ve kayda dokunmaz.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS categories (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  slug VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(60) NOT NULL,
  title VARCHAR(80) NOT NULL COMMENT 'Sayfa başlığında kullanılan çoğul ad',
  icon VARCHAR(40) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS districts (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  slug VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(60) NOT NULL,
  lat DECIMAL(9,6) NOT NULL,
  lng DECIMAL(9,6) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS places (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(140) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  search_name VARCHAR(120) NOT NULL COMMENT 'Küçük harf, Türkçe karaktersiz ad',
  category_id TINYINT UNSIGNED NOT NULL,
  district_id TINYINT UNSIGNED NOT NULL,
  summary VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  address VARCHAR(255) NOT NULL DEFAULT '',
  lat DECIMAL(9,6) NOT NULL,
  lng DECIMAL(9,6) NOT NULL,
  photo VARCHAR(40) NULL COMMENT 'uploads/ içindeki dosyaların ortak adı',
  photo_credit VARCHAR(255) NOT NULL DEFAULT '',
  photo_source VARCHAR(500) NOT NULL DEFAULT '',
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_yakinlik (is_published, lat, lng),
  KEY idx_kategori (category_id, is_published),
  KEY idx_ilce (district_id, is_published),
  CONSTRAINT fk_places_category FOREIGN KEY (category_id) REFERENCES categories (id),
  CONSTRAINT fk_places_district FOREIGN KEY (district_id) REFERENCES districts (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL,
  username VARCHAR(60) NOT NULL,
  attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_ip (ip, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO categories (id, slug, name, title, icon, sort_order) VALUES
  (1, 'kahvalti', 'Kahvaltı', 'Kahvaltı mekânları', 'croissant', 1),
  (2, 'restoran', 'Restoran', 'Restoranlar', 'utensils', 2),
  (3, 'kafe', 'Kafe', 'Kafeler', 'coffee', 3),
  (4, 'gezilecek-yerler', 'Gezilecek yerler', 'Gezilecek yerler', 'compass', 4),
  (5, 'piknik-alanlari', 'Piknik alanları', 'Piknik alanları', 'shopping-basket', 5),
  (6, 'dogal-guzellikler', 'Doğal güzellikler', 'Doğal güzellikler', 'mountain', 6),
  (7, 'muzeler', 'Müzeler', 'Müzeler', 'landmark', 7),
  (8, 'tarihi-yerler', 'Tarihi yerler', 'Tarihi yerler', 'castle', 8),
  (9, 'parklar', 'Parklar', 'Parklar', 'trees', 9),
  (10, 'etkinlik-alanlari', 'Etkinlik alanları', 'Etkinlik alanları', 'ticket', 10);

-- İlçe merkezleri: OpenStreetMap verisi (ODbL)
INSERT IGNORE INTO districts (id, slug, name, lat, lng) VALUES
  (1, 'akyurt', 'Akyurt', 40.13075, 33.08707),
  (2, 'altindag', 'Altındağ', 39.95236, 32.8662),
  (3, 'ayas', 'Ayaş', 40.01514, 32.33242),
  (4, 'bala', 'Bala', 39.55336, 33.12375),
  (5, 'beypazari', 'Beypazarı', 40.16564, 31.92045),
  (6, 'camlidere', 'Çamlıdere', 40.49148, 32.47583),
  (7, 'cankaya', 'Çankaya', 39.88533, 32.8555),
  (8, 'cubuk', 'Çubuk', 40.2389, 33.02895),
  (9, 'elmadag', 'Elmadağ', 39.91732, 33.23439),
  (10, 'etimesgut', 'Etimesgut', 39.94894, 32.66208),
  (11, 'evren', 'Evren', 39.02212, 33.80786),
  (12, 'golbasi', 'Gölbaşı', 39.79253, 32.80667),
  (13, 'gudul', 'Güdül', 40.21046, 32.24323),
  (14, 'haymana', 'Haymana', 39.43414, 32.49879),
  (15, 'kahramankazan', 'Kahramankazan', 40.20544, 32.68131),
  (16, 'kalecik', 'Kalecik', 40.10383, 33.41023),
  (17, 'kecioren', 'Keçiören', 39.97771, 32.86698),
  (18, 'kizilcahamam', 'Kızılcahamam', 40.47009, 32.65286),
  (19, 'mamak', 'Mamak', 39.93298, 32.90822),
  (20, 'nallihan', 'Nallıhan', 40.18882, 31.35035),
  (21, 'polatli', 'Polatlı', 39.58522, 32.1437),
  (22, 'pursaklar', 'Pursaklar', 40.03811, 32.89691),
  (23, 'sincan', 'Sincan', 39.96551, 32.57944),
  (24, 'sereflikochisar', 'Şereflikoçhisar', 38.93893, 33.54388),
  (25, 'yenimahalle', 'Yenimahalle', 39.96611, 32.80878);
