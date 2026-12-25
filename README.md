# Ankara Burada

Ankara için Türkçe/İngilizce şehir rehberi: mobil uygulama (iOS/Android), yönetim paneli ve işletme paneli.

> **Durum:** Aşama 1 (proje iskeleti) ve Aşama 2 (veritabanı + güvenlik) tamamlandı.
> Uygulama ekranları henüz yer tutucudur ve uygulamada "Geliştirme aşamasında" olarak işaretlidir.
> Ayrıntılar: [docs/ROADMAP.md](docs/ROADMAP.md)

## Yapı

```
apps/mobile      Expo (React Native) mobil uygulama
apps/admin       Next.js yönetim + moderatör paneli   (port 3001)
apps/business    Next.js işletme paneli               (port 3002)
apps/web         Statik tanıtım + gizlilik/koşullar/hesap silme/destek (port 3003)
packages/        Ortak kod: tasarım token'ları, i18n, yasal metinler, doğrulama, yardımcılar, veritabanı tipleri
yakinlik-rehberi/ Konuma göre yakınlık rehberi (bağımsız PHP + MySQL web uygulaması)
supabase/        Migration'lar, RLS politikaları, demo veri, pgTAP testleri
docs/            Mimari, veritabanı, yetki matrisi, yol haritası, yayın rehberi (RELEASE.md)
```

## Geliştirme

Gereksinimler: Node 22+, pnpm 10, Docker (yerel Supabase için).

```bash
pnpm install
pnpm db:start          # yerel Supabase (Docker)
pnpm db:reset          # şemayı sıfırdan kur + demo veriyi yükle
pnpm db:test           # RLS / yetki testleri (pgTAP)
pnpm db:types          # veritabanı TypeScript tiplerini üret

pnpm typecheck && pnpm lint && pnpm test
pnpm --filter @ab/admin dev
pnpm --filter @ab/mobile start
```

`.env.example` dosyasını `.env` olarak kopyalayın. Gizli anahtarlar (secret/service role) **asla** mobil uygulamaya veya `NEXT_PUBLIC_` değişkenlerine konmaz.

## Demo içerik

`supabase/seed/90_demo.sql` yalnızca yerel geliştirme içindir; tüm mekanlar **kurgusaldır**,
`is_demo = true` olarak işaretlidir ve canlı ortama yüklenmez.

## Dokümanlar

- [Mimari ve kararlar](docs/ARCHITECTURE.md)
- [Veritabanı ve ER diyagramı](docs/DATABASE.md)
- [Yetki matrisi ve RLS](docs/PERMISSIONS.md)
- [Yol haritası ve test planı](docs/ROADMAP.md)
