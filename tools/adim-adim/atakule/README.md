# Adım adım kurduk: Atakule (3B maket)

Blender (bpy, Cycles) ile kodla kurulan sahneler: `open`, `build`, `rest`, `old`, `final`, `tower`.

    python3.13 -m venv bl && bl/bin/pip install bpy pillow fonttools brotli
    python3 dl.py assets h:kloofendal_48d_partly_cloudy_puresky:4k h:belfast_sunset_puresky:4k \
      m:jacaranda_tree:1k m:island_tree_02:1k m:street_lamp_01:1k \
      t:excavated_soil_wall:2k t:leafy_grass:2k t:concrete_wall_004:2k t:clay_roof_tiles_02:1k \
      t:square_concrete_pavers:1k t:asphalt_02:1k t:wood_planks_dirt:1k
    ASSETS=$PWD/assets bl/bin/python shots.py final final.png 100 48   # sahne, çıktı, ölçek %, örnek

- `led.png` (AVM köşesindeki ekran) `assets/` içine kopyalanır.
- `cap.cjs`: Baloo 2 altyazı ve sarı etiketleri (@fontsource/baloo-2 800 woff2) karelerin üstüne basar.
- Doku, ağaç ve gökyüzü: Poly Haven (CC0). Kule ve AVM ölçüleri fotoğraflardan göz kararıdır.

## Animasyon
1. `tts.py` ile ses + hizalama; `words.json` = [kelime, başlangıç, bitiş] (onaylanan ses: A, 53,5 sn).
2. `FAST=1 BNC=3 bl/bin/python anim.py SAHNE pct spp fps DİZİN` — sahneler: open build old terr rest empt demo elev final (kalınan kareden sürer; aynı anda en fazla 2 süreç, bellek).
3. `node words.cjs words.json WP` altyazı PNG'leri, `mix.sh` ses miksi, `assemble.py` birleştirme (SES, WP, WORDS ortam değişkenleri).
