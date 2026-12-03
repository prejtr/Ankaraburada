# Harf Quiz – Instagram videosu üretici

`sorular.txt` dosyasındaki sorulardan 1080×1920 (9:16) MP4 video üretir: Türkçe seslendirme,
kelime kelime vurgulama, dairesel geri sayım halkası, tik-tak ve süre bitiş sesi, animasyonlu cevap.

## Kurulum (bir kez)
```bash
pip install piper-tts numpy
mkdir -p voices && cd voices
curl -LO https://huggingface.co/rhasspy/piper-voices/resolve/main/tr/tr_TR/dfki/medium/tr_TR-dfki-medium.onnx
curl -LO https://huggingface.co/rhasspy/piper-voices/resolve/main/tr/tr_TR/dfki/medium/tr_TR-dfki-medium.onnx.json
```
Ayrıca `ffmpeg`, Node ve Playwright (Chromium) gerekir.

## Video üretme
```bash
python3 build.py                  # 5 sn geri sayım → build/harf-quiz.mp4
python3 build.py --sure 3         # 3 sn geri sayım
python3 build.py --aralik 1-14 --cikti build/bolum1.mp4   # bölümlü seri
python3 build.py --aralik 15-28 --cikti build/bolum2.mp4
```
Bölüm 2'de önceki harfler çarkta yeşil başlar; son bölüm dışındaki videolar "Devamı diğer videoda" ile biter.

## Soru biçimi
```
HARF | Soru metni | CEVAP | kısa açıklama | görsel (isteğe bağlı)
```
Görsel, bu klasöre göre yerel bir yol (`gorseller/atakule.jpg`) veya bir adres olabilir.

`index.html` önizleme sayfasıdır (son üretilen sesle birlikte oynar); video dosyası `render.js` ile kare kare çizilir.

## ElevenLabs seslendirmesi
Anahtar, bulut ortamında `api.elevenlabs.io` için `xi-api-key` başlıklı ağ sırrı olarak ya da
`ELEVENLABS_API_KEY` ortam değişkeniyle verilir. Ardından:
```bash
python3 build.py --motor elevenlabs --ses <voice_id>
```
ElevenLabs karakter zamanlamalarını da döndürdüğü için kelime vurgusu seslendirmeyle birebir eşleşir.
