# Harf Quiz – Instagram videosu üretici

`sorular.txt` dosyasındaki sorulardan 1080×1920 (9:16) MP4 video üretir: Türkçe seslendirme,
kelime kelime vurgulama, dairesel geri sayım halkası, tik-tak ve süre bitiş sesi, fotoğraflı animasyonlu cevap.

## Onaylı ayarlar (varsayılan)
Kullanıcının beğendiği sürüm (2026-12-04) bu ayarlarla üretildi; `build.py` varsayılanları bunlar:

- Seslendirme: ElevenLabs, "Doğa - Upbeat and Rich" sesi (`IuRRIAcbQK5AQk1XevPj`; 2026-12-04 Cihan yerine seçildi), `eleven_multilingual_v2`,
  stability 0.5 / similarity 0.9 / style 0.2, hız 1.08. Ses ayarlarını zorlamak aksanı bozuyor.
- Geri sayım 3 sn; tek video, 3 dakikanın altında (20 soru ≈ 2:45). Gerekirse soru sayısı azaltılır,
  tempo hızlandırılmaz.
- Sayılar seslendirmede otomatik yazıya çevrilir (`speakable()`), ekranda rakam kalır.
- Cevap seslendirmesi efektlerden 0.4 sn sonra başlar; konuşma sırasında efektler kısılır.
- Yazı tipi Baloo 2.
- Geri sayımda soru altında büyük sayaç (3-2-1) görünür, referans videodaki gibi. Kapanış: "Kaç tanesini bildin? Yorumlara yaz!"
- Yıl gibi sayılar okunacak soruda yazıyla yazılır ("Bin dokuz yüz doksan yedi yılında"); tek kelimelik
  cevapta ünlem tonu fazla neşeli gelirse nokta kullanılır ("Kalecik.").
- Cevaplar soru bağlamıyla (previous_text) seslendirilir; perdesi 100-140 Hz dışında kalan (aşırı neşeli/tiz
  ya da tok) okunuşlar otomatik yeniden üretilir ve en dengelisi seçilir (`say_answer`, `PITCH_OK`).
- Testin adı her zaman **"Ne kadar Ankaralısın?"**; giriş: "Ne kadar Ankaralısın testi! Hazır mısın? Başlıyoruz!"
- 2026-12-06'dan itibaren her quizin bir **konusu** var (başlık sabit, konu değişir): `--konu "AVM'ler"`
  (ekranda başlık satırı ve giriş kartı), `--konu-okunus "Ankara'nın AVM'leri"` (girişte "Bugünkü konumuz: ...").
- Renk teması varsayılan **kırmızı** (`--tema kirmizi`; eski lacivert için `--tema lacivert`).
- "AVM" seslendirmede otomatik "alışveriş merkezi" okunur (`speakable()`; ekranda AVM kalır).

## Video üretme
```bash
python3 build.py --konu "AVM'ler" --konu-okunus "Ankara'nın AVM'leri"   # → build/harf-quiz.mp4
python3 build.py --sadece-ses                  # yalnızca ses + zaman çizelgesi (süre kontrolü)
python3 build.py --motor piper --ses voices/tr_TR-dfki-medium.onnx   # anahtarsız yedek
```
Gerekenler: `ffmpeg`, Node ve Playwright (Chromium), `numpy`.

## Soru biçimi (`sorular.txt`)
```
NO | Ekrandaki soru | EKRANDAKİ CEVAP | kısa açıklama | görsel[#x,y] | okunacak cevap | okunacak soru
```
- Ekrandaki soru kısa olur; **okunacak soru** doğal, samimi cümledir
  ("Leblebisiyle meşhur Ankara ilçesi hangisi?", ilk soruda "İlk sorumuz geliyor!", sonda "Son soru geliyor!").
- **Okunacak cevap** yalnızca kısa yanıttır, "Cevap..." denmez: "Güdül!", "Kuş Cenneti!".
  Kısaltmalar açık yazılır (ODTÜ → "Orta Doğu Teknik Üniversitesi!").
- Görsel `gorseller/NN.jpg`; `#25,50` eklenirse daire içinde o noktaya (yüzde x,y) odaklanır.
- `#` ile başlayan satırlar atlanır.

## Göndermeden önce ses kontrolü
Son sesi yerel Whisper ile yazıya döküp her soru ve cevabın gerçekten duyulduğunu kontrol edin
(`pip install faster-whisper scipy`; model indirmede `HF_HUB_DISABLE_XET=1`).

`index.html` önizleme sayfasıdır; video dosyası `render.js` ile kare kare çizilir.
