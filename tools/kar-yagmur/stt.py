import sys,wave,numpy as np
def decode(p):
    w=wave.open(p);return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
from faster_whisper import WhisperModel
m=WhisperModel('small',compute_type='int8')
for n in sys.argv[1:]:
    segs,_=m.transcribe(decode(f'build/vo_{n}.wav'),language='tr')
    print('==',n); print(' '.join(s.text.strip() for s in segs))
