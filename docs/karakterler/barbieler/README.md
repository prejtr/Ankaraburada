# Barbieler: Ela (sarışın) ve Ada (esmer)

Pembe BMW E30 cabrio ile Ankara'da mekan gezen iki oyuncak bebek karakter.
Ana referans: `ela-ada-bmw-atakule.png`. Ada sürer, Ela yolcudur.

## Ücretsiz üretim (işlemci üzerinde)

Model: `black-forest-labs/FLUX.2-klein-4B` (Apache 2.0, yaklaşık 15 GB).

1. `pip install torch diffusers transformers accelerate huggingface_hub pillow`
2. `HF_HUB_DISABLE_XET=1` ile modeli `model/` klasörüne indir
   (`flux-2-klein-4b.safetensors` dosyası gerekmez).
3. `python gen.py cikti.png 720 1280 5 prompt.txt ela-ada-bmw-atakule.png [mekan.jpg]`

4 çekirdekte 432x768 yaklaşık 1-1,5 dakika, 720x1280 yaklaşık 4 dakika sürer.
Model yan açıda sürücü ile yolcuyu karıştırabiliyor, her kareyi kontrol et.

Kule için kullanılan referans: "Ankara Atakule in 2006 24.jpg", Dosseman,
Wikimedia Commons, CC BY-SA 4.0.
