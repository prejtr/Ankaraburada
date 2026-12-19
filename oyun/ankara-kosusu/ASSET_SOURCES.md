# ASSET_SOURCES — Ankara Koşusu

Oyunda kullanılan tüm dış kaynaklı varlıklar. Her birinin lisansı indirilmeden önce kaynağında kontrol edildi.

## Poly Haven (CC0 1.0 — kamu malı; ticari kullanım ve değişiklik serbest, atıf zorunlu değil)

| Varlık | Tür | Kaynak | Yaratıcı | Lisans | Atıf şartı | Oyunda kullanım |
|---|---|---|---|---|---|---|
| Street Lamp 01 (`street_lamp_01`) | 3D model | https://polyhaven.com/a/street_lamp_01 | Josh Dean | CC0 1.0 | Yok (yine de teşekkür edilir) | Kaldırım ve park lambaları (glTF, 30 binden 3,9 bin üçgene sadeleştirildi) |
| Shrub 02 (`shrub_02`) | 3D model | https://polyhaven.com/a/shrub_02 | Rico Cilliers | CC0 1.0 | Yok (yine de teşekkür edilir) | Park çalıları (sadeleştirildi) |
| Painted Wooden Bench (`painted_wooden_bench`) | 3D model | https://polyhaven.com/a/painted_wooden_bench | Kirill Sannikov | CC0 1.0 | Yok (yine de teşekkür edilir) | Park bankları |
| Asphalt Snow (`asphalt_snow`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/asphalt_snow | eye-candy.xyz | CC0 1.0 | Yok (yine de teşekkür edilir) | Karlı asfalt yol |
| Interlocking Concrete Pavers (`interlocking_concrete_pavers`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/interlocking_concrete_pavers | Amal Kumar | CC0 1.0 | Yok (yine de teşekkür edilir) | Kilitli parke kaldırım |
| Snow 02 (`snow_02`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/snow_02 | Rob Tuytel | CC0 1.0 | Yok (yine de teşekkür edilir) | Kar zemin, çatı ve tümsekler |
| Concrete (`concrete`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/concrete | Rob Tuytel | CC0 1.0 | Yok (yine de teşekkür edilir) | Bordür, kat silmeleri, tünel, Atakule gövdesi |
| Yellow Plaster (`yellow_plaster`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/yellow_plaster | Rob Tuytel | CC0 1.0 | Yok (yine de teşekkür edilir) | Apartman sıvası |
| White Plaster 02 (`white_plaster_02`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/white_plaster_02 | Rob Tuytel | CC0 1.0 | Yok (yine de teşekkür edilir) | Apartman sıvası (renk tonlarıyla) |
| Grey Plaster (`grey_plaster`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/grey_plaster | Rob Tuytel | CC0 1.0 | Yok (yine de teşekkür edilir) | Apartman sıvası |
| Bark Platanus (`bark_platanus`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/bark_platanus | Dimitrios Savva | CC0 1.0 | Yok (yine de teşekkür edilir) | Çınar ağaçları kabuğu |
| White Sandstone Blocks 02 (`white_sandstone_blocks_02`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/white_sandstone_blocks_02 | Rob Tuytel | CC0 1.0 | Yok (yine de teşekkür edilir) | Kocatepe taş cephe, Anıtkabir traverten blokları |
| Clay Roof Tiles (`clay_roof_tiles`) | PBR doku (diff/normal/roughness, 1K) | https://polyhaven.com/a/clay_roof_tiles | Amal Kumar | CC0 1.0 | Yok (yine de teşekkür edilir) | Kiremit çatılar |

Dosyalar: `varlik/doku/*.jpg` (512–1024 px’e küçültüldü); `varlik/model/*.json` + `*_t*.jpg` — Poly Haven glTF modelleri gltf-transform (MIT) ile birleştirilip sadeleştirildi, dokuları 512 px’e küçültüldü ve oyunun kendi küçük yükleyicisi için JSON’a çevrildi. Ortam ışığı HDRI yerine kod içinde üretilen gökyüzünden alınıyor.

## Yazılım kütüphaneleri

| Varlık | Kaynak | Yaratıcı | Lisans | Atıf şartı |
|---|---|---|---|---|
| three.js r128 (cdnjs üzerinden yükleniyor) | https://github.com/mrdoob/three.js | three.js authors | MIT | Telif bildirimi korunmalı |
| gltf-transform (yalnızca dönüştürme aracı, oyunla dağıtılmıyor) | https://gltf-transform.dev | Don McCurdy | MIT | — |
| Baloo 2 yazı tipi (Google Fonts) | https://fonts.google.com/specimen/Baloo+2 | Ek Type | SIL Open Font License 1.1 | — |

## Kullanıcının kendi fotoğrafları

`foto/*.jpg` — bölüm arka planları; proje sahibinin kendi çektiği/sağladığı fotoğraflar.

## Referanslara göre özel modellenen yapılar (dış model kullanılmadı)

Sketchfab, Fab ve CGTrader bu ortamdan erişilebilir değildi ve indirme için hesap gerektiriyor; bu yüzden aşağıdaki yapılar yayımlanmış ölçülere ve fotoğraf referanslarına göre kod içinde modellendi, yüzeyleri yukarıdaki CC0 PBR dokularla kaplandı:

- **Atakule** — 125 m; silindirik beton gövde, lale biçimli gözlem/restoran bölümü, cam şerit, tepe kubbesi, anten.
- **Kocatepe Camii** — klasik Osmanlı planı; ana kubbe (≈25,5 m çap, ≈48,5 m), dört yarım kubbe, köşe kubbeleri, 88 m’lik dört minare ve üçer şerefe, kurşun kaplı kubbeler.
- **Anıtkabir Şeref Holü** — 41,65 × 57,35 m plan, 17 m yükseklik, 14,4 m kare kesitli pilonlar (önde 8, yanlarda 14), sarı traverten, basamaklı kaide.
- **Ankara apartmanları** — Çankaya/Kızılay sokak dokusu: sıvalı cephe, kat silmeleri, PVC pencere ve panjur kutuları, açık/kapalı balkonlar, klima dış üniteleri, zemin kat dükkânları ve mavi kapı numarası levhaları, karlı düz ya da kiremit çatılar.
- **Çınar ve çam ağaçları, yılbaşı ağaçları, demir park çiti, tünel** — prosedürel; Poly Haven çınar kabuğu ve kar dokuları.

Ölçü kaynakları: Wikipedia “Anıtkabir”, “Kocatepe Mosque”; Yeni Ankara “Ankara’nın en yüksek binası” (Atakule ≈125 m).

## Kızılay ve Mogan Gölü bölümleri (kodla modellendi, dış varlık yok)

Bu bölümdeki her şey `index.html` içinde kodla üretilir; dışarıdan model ya da doku indirilmedi. Kızılay sahnesi kullanıcının 11.12.2026'da çektiği üç Kızılay fotoğrafından esinlenildi. Fotoğraflar oyunda kullanılmaz, yalnızca tasarım için örnek alındı.

| Öğe | Nasıl yapıldı |
|---|---|
| Granit plaka kaldırım, sarı kılavuz şerit | Canvas ile çizilen renk, kabartma ve ıslak pürüzlülük dokuları |
| Kızılay şamdan lambaları | Lathe/Tube geometrisi, altıgen fenerler |
| Izgara cepheli iş hanları, reklam panolu ve LED çizgili binalar | Kit ile birleştirilen kutular; Poly Haven `concrete` dokusu (CC0) |
| Kızılay AVM | Eğik panel ve katları görünen boşlukla kodla modellendi |
| Yılbaşı saçak ışıkları, LED yönlendirme köprüsü, metro girişi, afiş panoları | Kodla modellendi; yazılar canvas ile |
| Mogan: ahşap iskele, kameriye, sazlık, söğüt, kuğular, göl suyu | Kodla modellendi; su dalgası normal haritası kodla üretildi |
| Kuğulu Park (havuz, ada, kuğu evi, fıskiye, giriş kemeri, kahverengi yön tabelası) | Kodla modellendi |
| Kuğu karakteri | Kullanıcının Mogan kuğusu fotoğrafına bakılarak kodla modellendi (fotoğraf oyunda kullanılmaz) |

Tabelalarda gerçek marka logoları kullanılmadı; dükkân adları genel türlerdir (kullanıcının verdiği dükkân adları hariç).

## Gerçek rota (Kuğulu Park → İktisadi Bağımsızlık Müzesi)

| Varlık | Kaynak | Lisans |
|---|---|---|
| Rota koordinatları (Atatürk Bulvarı, Tunalı Hilmi, Esat, Bankacı, Mithatpaşa, Gençlik Parkı yanı) ve mini harita | © OpenStreetMap katkıcıları; Nominatim ve OSRM demo sunucusu üzerinden alındı, oyunda sadeleştirilmiş çizgi olarak gömülü | ODbL 1.0 (oyun menüsünde atıf var) |
| Yol ayrımı tabelaları, ayırıcı, bitiş kapısı, müze binası, Sıhhiye Hitit Güneşi anıtı | Kodla modellendi | — |
