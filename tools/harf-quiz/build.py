#!/usr/bin/env python3
"""Harf quiz videosu üretir: Türkçe seslendirme (Piper) + efektler + zaman çizelgesi + MP4.

Kullanım:
  ELEVENLABS_API_KEY=... python3 build.py   # onaylı ayarlar: Cihan sesi, hız 1.08, 3 sn geri sayım
  python3 build.py --motor piper --ses voices/x.onnx   # ElevenLabs yerine Piper
  python3 build.py --sure 3            # 3 sn geri sayım
  python3 build.py --aralik 1-14       # yalnızca 1-14. sorular (çok bölümlü seri için)
  python3 build.py --motor elevenlabs --ses <voice_id>   # ElevenLabs seslendirmesi
  python3 build.py --sadece-ses        # MP4 üretmeden ses + zaman çizelgesi (önizleme için)

Çıktı: build/harf-quiz.mp4 (1080x1920, 30 fps, H.264 + AAC — Instagram Reels uyumlu)
"""
import argparse, hashlib, json, os, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
BUILD = HERE / 'build'
SR = 44100
FPS = 30

# --- zamanlama (saniye) ---
INTRO_LEAD = 0.2         # video başı → giriş cümlesi
INTRO_TAIL = 0.15        # giriş cümlesi sonrası
Q_LEAD = 0.25             # soru ekrana gelir → seslendirme başlar
GAP_BEFORE_CD = 0.1    # seslendirme biter → geri sayım başlar
TICK_EVERY = 0.5         # tik-tak aralığı
REVEAL_DELAY = 0.1      # süre biter (uyarı sesi) → cevap kartı
ANS_LEAD = 0.4          # cevap kartı → cevabın seslendirilmesi
HOLD_AFTER_ANS = 0.15     # cevap seslendirmesi sonrası bekleme
OUTRO_TAIL = 0.8
MIN_ANS_SHOW = 1.3        # cevap kartı (görsel) en az bu kadar ekranda kalır

LETTERS = ['A','B','C','Ç','D','E','F','G','H','I','İ','J','K','L','M','N','O','Ö','P','R','S','Ş','T','U','Ü','V','Y','Z']


def tr_upper(s):
    return s.replace('i', 'İ').replace('ı', 'I').upper()

def tr_lower(s):
    return s.replace('İ', 'i').replace('I', 'ı').lower()


_BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']
_ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']

def tr_number(n):
    """1923 -> 'bin dokuz yüz yirmi üç' (seslendirme sayıları rakamla okuyamıyor)."""
    if n == 0:
        return 'sıfır'
    def uc(k):
        y, o, b = k // 100, k // 10 % 10, k % 10
        return ' '.join(w for w in [('' if y == 1 else _BIR[y]) + (' yüz' if y else ''), _ON[o], _BIR[b]] if w).strip()
    parts = []
    for val, name in ((10**9, 'milyar'), (10**6, 'milyon'), (1000, 'bin')):
        if n >= val:
            k, n = divmod(n, val)
            parts.append('bin' if (val == 1000 and k == 1) else f'{uc(k)} {name}')
    if n:
        parts.append(uc(n))
    return ' '.join(parts).replace('  ', ' ')

def speakable(text):
    """Seslendirilecek metindeki rakamları yazıya çevirir: "1222'de" -> 'bin iki yüz yirmi ikide'."""
    import re
    def avm(m):   # seslendirmede "AVM" yerine "alışveriş merkezi" (kullanıcı istedi, 2026-12-06)
        suf = m.group(1) or ''
        if suf.startswith('l'):                       # AVM'leri -> alışveriş merkezleri
            return 'alışveriş merkez' + suf
        if suf.startswith('s'):                       # AVM'si, AVM'sinde -> alışveriş merkezi, merkezinde
            return 'alışveriş merkez' + suf[1:]
        for a_, b_ in (('de', 'nde'), ('da', 'nde'), ('den', 'nden'), ('dan', 'nden'), ('ye', 'ne'), ('ya', 'ne'), ('yi', 'ni'), ('yı', 'ni')):
            if suf == a_:
                return 'alışveriş merkezi' + b_
        return 'alışveriş merkezi' + suf
    text = re.sub(r"\bAVM(?:['’](\w+))?", avm, text)
    return re.sub(r"(\d+)(?:['’](\w+))?", lambda m: tr_number(int(m.group(1))) + (m.group(2) or ''), text)


def parse_questions(path):
    items = []
    for line in Path(path).read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        parts = [p.strip() for p in line.split('|')] + [''] * 7
        letter, q, ans, desc, img, spoken, spoken_q = parts[:7]
        if not (q and ans):
            continue
        img, _, focus = img.partition('#')  # 'gorseller/01.jpg#25,50' -> odak noktası % x,y
        pos = ' '.join(f'{v.strip()}%' for v in focus.split(',')) if focus else 'center'
        items.append(dict(letter=tr_upper(letter), q=q, ans=ans, desc=desc, img=img.strip(), pos=pos, spoken=spoken, spoken_q=spoken_q))
    return items


# ---------------- seslendirme ----------------
def find_voice(arg):
    if arg:
        return Path(arg)
    for d in [HERE / 'voices', Path.home() / '.local/share/piper']:
        for f in sorted(d.glob('tr_TR-*.onnx')) if d.exists() else []:
            return f
    sys.exit('Türkçe Piper sesi bulunamadı. voices/ klasörüne tr_TR-dfki-medium.onnx(+.json) koyun '
             'veya --ses ile yol verin.')

def _load_wav(path):
    with wave.open(str(path)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def _trim(x, starts=None):
    """Baş/son sessizliği kırpar; kelime zamanlarını da aynı miktarda kaydırır."""
    idx = np.where(np.abs(x) > 0.02)[0]
    off = 0
    if len(idx):
        off = max(0, idx[0] - int(0.02 * SR))
        x = x[off: idx[-1] + int(0.06 * SR)]
    peak = np.max(np.abs(x)) or 1
    if starts is not None:
        starts = [max(0.0, s - off / SR) for s in starts]
    return x * (0.8 / peak), starts


def tts_piper(text, voice, rate):
    key = hashlib.sha1(f'{voice.name}|{rate}|{text}'.encode()).hexdigest()[:16]
    cache = BUILD / 'tts'; cache.mkdir(parents=True, exist_ok=True)
    raw, wav = cache / f'{key}.raw.wav', cache / f'{key}.wav'
    if not wav.exists():
        subprocess.run([sys.executable, '-m', 'piper', '-m', str(voice), '-f', str(raw),
                        '--length-scale', str(round(1 / rate, 3))],
                       input=text.encode('utf-8'), check=True, capture_output=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-ac', '1', '-ar', str(SR), str(wav)], check=True)
        raw.unlink()
    return _trim(_load_wav(wav))[0], None


def tts_elevenlabs(text, voice_id, model, rate, prev='', seed=None):
    """ElevenLabs: ses + karakter zamanlamaları. Kelime başlangıçlarını gerçek hizalamadan çıkarır."""
    import base64, urllib.request
    ctx = (f'|prev={prev}' if prev else '') + (f'|seed={seed}' if seed is not None else '')
    key = hashlib.sha1(f'el3|{voice_id}|{model}|{rate}|{text}{ctx}'.encode()).hexdigest()[:16]
    cache = BUILD / 'tts'; cache.mkdir(parents=True, exist_ok=True)
    mp3, js, wav = cache / f'{key}.mp3', cache / f'{key}.json', cache / f'{key}.wav'
    if not wav.exists():
        body = json.dumps(dict(text=text, model_id=model, language_code='tr', **({'previous_text': prev} if prev else {}), **({'seed': seed} if seed is not None else {}),
                               voice_settings=dict(stability=0.5, similarity_boost=0.9, style=0.2, use_speaker_boost=True, speed=rate))).encode()
        req = urllib.request.Request(
            f'https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128',
            data=body, method='POST',
            # Anahtar: ELEVENLABS_API_KEY değişkeni ya da ortamın ağ sırrı (proxy bu başlığı gerçek anahtarla değiştirir)
            headers={'Content-Type': 'application/json', 'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'placeholder')})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                res = json.load(r)
        except urllib.error.HTTPError as e:
            sys.exit(f'ElevenLabs hatası {e.code}: {e.read().decode(errors="replace")[:400]}')
        mp3.write_bytes(base64.b64decode(res['audio_base64']))
        js.write_text(json.dumps(res.get('alignment') or {}, ensure_ascii=False))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-ac', '1', '-ar', str(SR), str(wav)], check=True)
    al = json.loads(js.read_text())
    chars, st = al.get('characters', []), al.get('character_start_times_seconds', [])
    starts, prev_space = [], True
    for c, t0 in zip(chars, st):
        if not c.isspace() and prev_space:
            starts.append(t0)
        prev_space = c.isspace()
    return _trim(_load_wav(wav), starts if starts else None)


PITCH_OK = (100, 140)   # cevap okunuşunda kabul edilen ortalama perde (Hz), Doğa sesi için


def pitch_median(x):
    """Konuşmanın ortalama perdesi (YIN benzeri, kaba)."""
    y = x[: len(x) // 3 * 3].reshape(-1, 3).mean(1)          # 44.1k -> 14.7k
    sr = SR / 3; n = 512; lo, hi = int(sr / 320), int(sr / 70); out = []
    for i in range(0, len(y) - n - hi, 128):
        fr = y[i:i + n + hi]
        if np.sqrt((fr[:n] ** 2).mean()) < 0.03:
            continue
        d = np.array([((fr[:n] - fr[t:t + n]) ** 2).sum() for t in range(lo, hi)])
        cm = d * np.arange(1, len(d) + 1) / np.maximum(np.cumsum(d), 1e-9)
        k = int(np.argmin(cm))
        if cm[k] < 0.25:
            out.append(sr / (lo + k))
    return float(np.median(out)) if out else 120.0


def align_words(shown, spoken, real, start, dur):
    """Ekrandaki kelimeleri seslendirilen metnin gerçek kelime zamanlarına eşler.
    Eşleşmeyen kelimeler (ör. yazıya çevrilmiş sayılar) komşuları arasında paylaştırılır."""
    import re
    sw = shown.split()
    if not real:
        return word_times(shown, start, dur)
    norm = lambda w: re.sub(r"[^\wçğıöşü]", '', tr_lower(w))
    pw = spoken.split()
    if len(pw) != len(real):
        return word_times(shown, start, dur)
    out, j = [None] * len(sw), 0
    for i, w in enumerate(sw):
        for k in range(j, len(pw)):
            if norm(pw[k]) == norm(w) and norm(w):
                out[i], j = real[k], k + 1
                break
    # boşlukları doldur
    known = [(i, v) for i, v in enumerate(out) if v is not None]
    if not known:
        return word_times(shown, start, dur)
    end = dur
    for i in range(len(sw)):
        if out[i] is None:
            prev = next(((a, v) for a, v in reversed(known) if a < i), None)
            nxt = next(((a, v) for a, v in known if a > i), (len(sw), end))
            if prev is None:   # baştaki eşleşmeyen kelimeler: ilk konuşulan kelimeden başlar
                prev = (0, real[0])
                if i == 0:
                    out[i] = real[0]; known.insert(0, (0, real[0])); continue
            out[i] = prev[1] + (nxt[1] - prev[1]) * (i - prev[0]) / (nxt[0] - prev[0])
    return [round(start + v, 3) for v in out]


def word_times(text, start, dur):
    """Kelime başlangıçlarını harf sayısına orantılı tahmin eder."""
    words = text.split()
    weights = [len(w) + 1.5 for w in words]   # +1.5: kelime arası duraklama payı
    total = sum(weights)
    out, acc = [], 0.0
    for wgt in weights:
        out.append(round(start + dur * acc / total, 3))
        acc += wgt
    return out


def level(x, target=0.075):
    """Her konuşma parçasını aynı ses seviyesine getirir (bir bağırıp bir fısıldamasın)."""
    fr = int(0.03 * SR)
    if len(x) < fr:
        return x
    seg = x[:len(x) // fr * fr].reshape(-1, fr)
    r = np.sqrt((seg ** 2).mean(1))
    act = r[r > r.max() * 0.1]
    g = target / (np.sqrt((act ** 2).mean()) + 1e-9)
    return x * min(g, 4.0)


# ---------------- efektler ----------------
def env_exp(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))

def tick(freq, vol):
    n = int(0.05 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) * 0.7 + np.sin(2 * np.pi * freq * 2.01 * t) * 0.3
    s += np.random.default_rng(1).normal(0, 0.25, n) * env_exp(n, 0.003)
    return s * env_exp(n, 0.009) * vol

def buzzer():
    out = []
    for fr in (880, 660):
        n = int(0.2 * SR); t = np.arange(n) / SR
        s = np.tanh(3 * np.sin(2 * np.pi * fr * t)) + 0.4 * np.tanh(3 * np.sin(2 * np.pi * fr * 1.01 * t))
        e = np.minimum(1, np.arange(n) / (0.01 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.06 * SR))
        out.append(s * e * 0.22)
    gap = np.zeros(int(0.02 * SR))
    return np.concatenate([out[0], gap, out[1]])

def whoosh():
    n = int(0.45 * SR)
    x = np.random.default_rng(2).normal(0, 1, n)
    k = np.ones(12) / 12
    x = x - np.convolve(x, k, mode='same')          # yüksek geçiren
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * e * 0.12

def chime():
    n = int(0.6 * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for i, fr in enumerate((1046.5, 1318.5, 1568.0)):
        d = int(i * 0.07 * SR)
        s[d:] += np.sin(2 * np.pi * fr * t[:n - d]) * env_exp(n - d, 0.18)
    return s * 0.09


def swoosh(vol=0.07):
    """Soru geçişi: yükselen, yumuşak hava sesi (konuşmayı bastırmayacak kadar kısık)."""
    n = int(0.35 * SR)
    x = np.random.default_rng(3).normal(0, 1, n)
    for k in (6, 3):
        x = np.convolve(x, np.ones(k) / k, mode='same')
    e = (np.linspace(0, 1, n) ** 2) * np.minimum(1, (n - np.arange(n)) / (0.05 * SR))
    return x * e * vol / max(1e-6, np.abs(x).max()) * 3

def pop(vol=0.12):
    n = int(0.12 * SR); t = np.arange(n) / SR
    f = 500 + 900 * t / t[-1]
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.03) * vol

def sting():
    """Giriş: kısa yükselen süpürme + parlak akor."""
    n = int(0.6 * SR); t = np.arange(n) / SR
    sweep = np.sin(2 * np.pi * np.cumsum(300 + 900 * (t / t[-1]) ** 2) / SR) * (t / t[-1]) ** 2 * 0.05
    m = int(0.8 * SR); u = np.arange(m) / SR
    ch = sum(np.sin(2 * np.pi * fr * u) for fr in (523.25, 659.25, 783.99, 1046.5)) * env_exp(m, 0.25) * 0.035
    return np.concatenate([sweep, ch])

def fanfare():
    n = int(1.0 * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for i, fr in enumerate((523.25, 659.25, 783.99, 1046.5)):
        d = int(i * 0.09 * SR)
        s[d:] += np.sin(2 * np.pi * fr * t[:n - d]) * env_exp(n - d, 0.3)
    return s * 0.06


def music_bed(dur, bpm=118):
    """Kısık, tempolu fon müziği: davul (kick + hi-hat) ve akor stabları. Konuşmada ayrıca kısılır."""
    n = int(dur * SR); out = np.zeros(n + SR)
    beat = 60 / bpm
    kn = int(0.18 * SR); kt = np.arange(kn) / SR
    kick = np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-kt / 0.03)) / SR) * env_exp(kn, 0.06)
    hn = int(0.05 * SR)
    hh = np.random.default_rng(5).normal(0, 1, hn); hh = (hh - np.convolve(hh, np.ones(4) / 4, 'same')) * env_exp(hn, 0.012)
    prog = [(261.63, 329.63, 392.0), (220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (196.0, 246.94, 293.66)]  # C Am F G
    sn = int(0.16 * SR); st = np.arange(sn) / SR
    k = 0; t = 0.0
    while t < dur:
        i = int(t * SR)
        out[i:i + kn] += kick * 0.5
        j = int((t + beat / 2) * SR); out[j:j + hn] += hh * 0.18
        chord = prog[(k // 8) % 4]
        if k % 2 == 1:
            stab = sum(np.sin(2 * np.pi * f * st) + 0.3 * np.sin(4 * np.pi * f * st) for f in chord) * env_exp(sn, 0.05)
            out[i:i + sn] += stab * 0.07
        bass = chord[0] / 2; bt = np.arange(int(beat * 0.9 * SR)) / SR
        out[i:i + len(bt)] += np.sin(2 * np.pi * bass * bt) * env_exp(len(bt), 0.12) * 0.25
        k += 1; t += beat
    fade = np.minimum(1, np.minimum(np.arange(n) / (0.8 * SR), (n - np.arange(n)) / (1.5 * SR)))
    return out[:n] * fade * 0.09


# ---------------- ana akış ----------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sorular', default=str(HERE / 'sorular.txt'))
    ap.add_argument('--sure', type=int, choices=[3, 5], default=3, help='cevaplama süresi (sn)')
    ap.add_argument('--aralik', default='', help='örn. 1-14 (bölümlü seri)')
    ap.add_argument('--motor', choices=['piper', 'elevenlabs'], default='elevenlabs', help='seslendirme motoru')
    ap.add_argument('--ses', default='Q2IX97JeHBY3vNGzgM5s', help='Piper: .onnx dosyası · ElevenLabs: voice_id')
    ap.add_argument('--model', default='eleven_multilingual_v2', help='ElevenLabs modeli')
    ap.add_argument('--hiz', type=float, default=1.05, help='konuşma hızı (1.0 = normal)')
    ap.add_argument('--baslik', default='NE KADAR ANKARALISIN?', help='üstteki etiket yazısı')
    ap.add_argument('--konu', default='', help="quizin konusu, örn. \"AVM'ler\" (başlık sabit, konu değişir)")
    ap.add_argument('--konu-okunus', default='', help='konunun seslendirmedeki hali (boşsa --konu)')
    ap.add_argument('--tema', choices=['kirmizi', 'lacivert'], default='kirmizi', help='renk teması')
    ap.add_argument('--maskot', choices=['yok', 'var'], default='yok', help='alttaki sunucu karakteri ve kürsü (2026-12-08: kaldırıldı)')
    ap.add_argument('--muzik', choices=['var', 'yok'], default='yok', help='kısık tempolu fon müziği (2026-12-08: kullanıcı kaldırttı)')
    ap.add_argument('--cikti', default=str(BUILD / 'harf-quiz.mp4'))
    ap.add_argument('--isci', type=int, default=4, help='paralel render sayısı')
    ap.add_argument('--sadece-ses', action='store_true')
    a = ap.parse_args()

    BUILD.mkdir(exist_ok=True)
    allq = parse_questions(a.sorular)
    if not allq:
        sys.exit('Geçerli soru yok: ' + a.sorular)
    numbered = all(x['letter'].isdigit() for x in allq)
    wheel = [str(i + 1) for i in range(len(allq))] if numbered else LETTERS
    lo, hi = 1, len(allq)
    if a.aralik:
        lo, hi = (int(x) for x in a.aralik.split('-'))
    sel = list(range(lo - 1, hi))
    part_no = 1 + sum(1 for _ in range(0, lo - 1, max(1, hi - lo + 1)))
    if a.motor == 'elevenlabs':
        if not a.ses:
            sys.exit('ElevenLabs için --ses <voice_id> verin (ElevenLabs > Voices > ID).')
        speak_fn = lambda text, prev='', seed=None: tts_elevenlabs(text, a.ses, a.model, a.hiz, prev, seed)
    else:
        voice = find_voice(a.ses)
        speak_fn = lambda text, prev='', seed=None: tts_piper(text, voice, a.hiz)
    D = a.sure

    clips = []        # (başlangıç sn, sinyal, konuşma mı)
    last_words = [None]
    def say_answer(text, at, prev):
        """Kısa cevaplarda ton bazen aşırı neşeli/tiz ya da tok çıkıyor: perdesi normal aralıkta
        olan okunuşu seç (birkaç deneme, en yakını)."""
        best = None
        lo_ok, hi_ok = PITCH_OK
        if ref_pitch[0]:     # sesin kendi soru tonuna göre ±%12 (her ses için ayrı aralık)
            lo_ok, hi_ok = ref_pitch[0] * 0.88, ref_pitch[0] * 1.12
        for seed in (None, 101, 202, 303, 404, 505):
            x, starts = speak_fn(speakable(text), speakable(prev), seed)
            f = pitch_median(x)
            score = 0 if lo_ok <= f <= hi_ok else min(abs(f - lo_ok), abs(f - hi_ok))
            if best is None or score < best[0]:
                best = (score, x, starts, f)
            if score == 0 or a.motor != 'elevenlabs':
                break
        _, x, starts, f = best
        x = level(x)
        clips.append((at, x, True))
        last_words[0] = starts
        return len(x) / SR

    ref_pitch = [0.0]
    def say(text, at, prev=''):
        # prev: önceki cümle; tek kelimelik cevaplar bağlamsız okununca tonu abartılı çıkıyor
        x, starts = speak_fn(speakable(text), speakable(prev) if prev else '')
        ref_pitch[0] = pitch_median(x)
        x = level(x)
        clips.append((at, x, True))
        last_words[0] = starts
        return len(x) / SR
    def fx(sig, at):
        clips.append((at, sig, False))

    t = 0.0
    intro_t0 = t
    fx(sting(), 0.0)
    t += INTRO_LEAD
    konu_ses = a.konu_okunus or a.konu
    giris = (f'Ne kadar Ankaralısın testi! Bugünkü konumuz: {konu_ses}.' if konu_ses
             else 'Ne kadar Ankaralısın testi! Hazır mısın? Başlıyoruz!')
    t += say(giris if lo == 1 else 'Kaldığımız yerden devam ediyoruz!', t) + INTRO_TAIL

    questions = []
    for i in sel:
        it = allq[i]
        q = dict(it, index=i + 1)
        if q['img'] and not q['img'].startswith('http') and not (HERE / q['img']).exists():
            print(f"  uyarı: {q['img']} yok, soru {i + 1} görselsiz gösterilecek")
            q['img'] = ''
        q['tQ'] = round(t, 3)
        fx(swoosh(), max(0, t - 0.25)); fx(pop(), t + 0.05)    # soru geçiş efekti
        s0 = t + Q_LEAD
        sq = it['spoken_q'] or it['q']
        d = say(sq, s0)
        q['sQ'] = [round(s0, 3), round(s0 + d, 3)]
        q['words'] = align_words(it['q'], speakable(sq), last_words[0], s0, d)
        tcd = s0 + d + GAP_BEFORE_CD
        q['tCd'], q['tEnd'] = round(tcd, 3), round(tcd + D, 3)
        n = int(round(D / TICK_EVERY))
        for k in range(n):
            late = (D - k * TICK_EVERY) <= D * 0.4
            fx(tick(1750 if k % 2 == 0 else 1250, 0.55 if late else 0.38), tcd + k * TICK_EVERY)
        fx(buzzer(), tcd + D)
        trev = tcd + D + REVEAL_DELAY
        q['tRev'] = round(trev, 3)
        fx(whoosh(), trev - 0.1)
        fx(chime(), trev)          # cevap seslendirmesi efektlerden sonra (ANS_LEAD) başlar
        sa = trev + ANS_LEAD
        spoken = it['spoken'] or (tr_lower(it['ans']).capitalize() + '.')
        spoken = speakable(spoken)
        spoken = spoken[:1].upper() + spoken[1:]
        da = say_answer(spoken, sa, sq)
        q['sA'] = [round(sa, 3), round(sa + da, 3)]
        t = max(sa + da + HOLD_AFTER_ANS, trev + MIN_ANS_SHOW)
        q['tNext'] = round(t, 3)
        questions.append(q)

    last_part = hi >= len(allq)
    outro_t0 = t
    outro_text = 'Kaç tanesini bildin? Yorumlara yaz!' if last_part else 'Devamı diğer videoda! Takipte kal!'
    fx(swoosh(), t - 0.1); fx(fanfare(), t + 0.1)
    t += 0.4
    t += say(outro_text, t) + OUTRO_TAIL
    duration = round(t, 3)

    # --- miks ---
    total = int(duration * SR) + SR
    mix = np.zeros(total, np.float32)
    voice_track = np.zeros(total, np.float32)
    fx_track = np.zeros(total, np.float32)
    for at, sig, is_voice in clips:
        s = int(at * SR)
        (voice_track if is_voice else fx_track)[s:s + len(sig)] += sig[:max(0, total - s)]
    # konuşma sürerken efektleri kıs (ducking): ses hiçbir efektin altında kalmasın
    win = int(0.08 * SR)
    env = np.convolve(np.abs(voice_track), np.ones(win) / win, mode='same')
    env = np.clip(env / 0.05, 0, 1)
    mix = voice_track + fx_track * (1 - 0.8 * env)
    if a.muzik == 'var':
        mb = music_bed(duration)
        mix[:len(mb)] += mb * (1 - 0.7 * env[:len(mb)])     # müzik konuşmada daha da kısılır
    mix = np.tanh(mix * 1.1) * 0.95
    pcm = (mix[:int(duration * SR)] * 32767).astype(np.int16)
    with wave.open(str(BUILD / 'audio.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(BUILD / 'audio.wav'), '-c:a', 'aac', '-b:a', '192k',
                    '-ar', '48000', '-ac', '2', str(BUILD / 'audio.m4a')], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(BUILD / 'audio.wav'), '-c:a', 'libmp3lame', '-b:a', '160k',
                    str(BUILD / 'audio.mp3')], check=True)   # önizleme sayfası için

    # --- ağız hareketi: kare başına ses genliği ---
    hop = SR // FPS
    nfr = int(duration * FPS) + 1
    mouth = []
    for f in range(nfr):
        seg = voice_track[f * hop:(f + 1) * hop]
        r = float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0
        mouth.append(round(min(1.0, r * 6), 2))

    tl = dict(fps=FPS, duration=duration, countdown=D, tickEvery=TICK_EVERY,
              title=(f'{len(allq)} SORU' if numbered else f'{len(allq)} HARF · {len(allq)} SORU'), total=len(allq),
              pill=a.baslik, konu=a.konu, tema=a.tema, maskot=(a.maskot == 'var'), wheel=wheel, part=(f'{part_no}. BÖLÜM' if a.aralik else ''),
              doneBefore=[allq[i]['letter'] for i in range(lo - 1)],
              intro=dict(t0=intro_t0), outro=dict(t0=round(outro_t0, 3), kind='son' if last_part else 'devam'),
              questions=questions, mouth=mouth)
    (BUILD / 'timeline.js').write_text('window.TIMELINE=' + json.dumps(tl, ensure_ascii=False) + ';\n', encoding='utf-8')
    print(f'Zaman çizelgesi hazır: {len(questions)} soru, {duration:.1f} sn, geri sayım {D} sn')
    if duration > 180:
        print('UYARI: Video 3 dakikadan uzun; Instagram Reels sınırını aşabilir. --aralik ile bölmeyi düşünün.')

    if a.sadece_ses:
        return
    subprocess.run(['node', str(HERE / 'render.js'), str(BUILD / 'audio.m4a'), a.cikti, str(a.isci)], check=True)


if __name__ == '__main__':
    main()
