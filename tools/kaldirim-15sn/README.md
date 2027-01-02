# Kaldırım taşı Reels'i, 15 saniyelik mizahi sürüm

Kızılay ve Sıhhiye'de yağmur sonrası yürüyen biri üç oynak taşa basar, lekeler her seferinde büyür, son darbeyi otobüs vurur. Seslendirme ve müzik yok, yalnızca efekt var. 1080×1920, 30 kare/sn, 14,6 sn.

- `js/main.js` çekimler, su, kamera, yazılar. `renderAt(t)` zamanın saf fonksiyonu, `frame(t)` buna hareket bulanıklığı ekler.
- `js/actor.js` insan modelleri, klip karıştırma, çamur lekesi. `js/city.js` şehir setleri ve araçlar. `js/u.js` yardımcılar, ıslak zemin yansıması.
- `efekt.py` ses efektlerini üretir, `sesmiks.py` zamana yerleştirir (`build/ses.mp3`).
- `node shot.cjs 0.5 cikti 2.5 5.8` kontrol kareleri. `node kareler.cjs 30 3 40` tüm kareler (kaldığı yerden sürer). `bash paket.sh` önizlemeyi birleştirir.

`build/` depoda tutulmaz. Yeniden kurmak için `bash varlik.sh` (modelleri ve dokuları indirir).

## Kaynaklar

- İnsanlar ve hareketler: Microsoft Rocketbox (MIT).
- Araç gövdeleri: osrf/gazebo_models, Nate Koenig ve Ian Chen (CC BY 3.0), renk ve tabelalar değiştirildi.
- Dokular, gökyüzü, uyarı levhası: Poly Haven (CC0).
- Mekân referansı: kullanıcının Kızılay fotoğrafları ve Wikimedia Commons'taki Kızılay Meydanı fotoğrafları (yalnızca bakılarak modellendi, görüntüde kullanılmadı). Sıhhiye için fotoğraf bulunamadı; Hitit Güneşi genel biliniş şekline göre modellendi.
