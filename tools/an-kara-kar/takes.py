# Her satır için birkaç seed ile okuma üret, Whisper ile "kar" kelimelerini puanla, en iyisini seç
import json,base64,urllib.request,sys,os,subprocess,numpy as np
os.environ['HF_HUB_DISABLE_XET']='1'
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8')
V='IuRRIAcbQK5AQk1XevPj'; L=json.load(open('metin.json')); ids=sys.argv[1:]
def gen(i,seed,txt=None):
    l=L[i]
    body=dict(text=txt or l['oku'],model_id='eleven_multilingual_v2',seed=seed,
      voice_settings=dict(stability=0.5,similarity_boost=0.9,style=0.2,use_speaker_boost=True,speed=1.08),
      previous_text=L[i-1]['oku'] if i else None, next_text=L[i+1]['oku'] if i+1<len(L) else None)
    req=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_192',data=json.dumps(body).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(req))
def score(f,prompt=''):
    a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    segs,_=m.transcribe(a,language='tr',word_timestamps=True,initial_prompt=prompt,beam_size=5)
    ws=[w for s in segs for w in s.words]
    txt=' '.join(w.word.strip() for w in ws)
    ks=[w.probability for w in ws if w.word.strip().lower().strip('.,!?') in ('kar','karlı','kara',"kara'nın",'karlı')]
    bad=sum(1 for w in ws if 'kâr' in w.word.lower() or w.word.strip().lower() in ('karı','karın'))
    return (min(ks) if ks else 0)-bad, txt
for lid in ids:
    i=[l['id'] for l in L].index(lid); best=None
    o=L[i]['oku']; vars_=[o]+([o.replace('Kara','kara')] if 'Kara' in o else [])+([o.replace('Kara ','Kara, ').replace('Kara\'','kara\'')] if 'Kara' in o else [])
    for vi,txt0 in enumerate(vars_):
      for seed in (11,22,33):
        d=gen(i,seed,txt0); f=f'build/take_{lid}_{vi}_{seed}.mp3'; open(f,'wb').write(base64.b64decode(d['audio_base64']))
        sc,txt=score(f,L[i]['ekran']); print(lid,vi,seed,round(sc,2),txt,flush=True)
        if not best or sc>best[0]: best=(sc,seed,d,txt0)
    open(f'build/vo_{lid}.mp3','wb').write(base64.b64decode(best[2]['audio_base64'])); json.dump(best[2]['alignment'],open(f'build/vo_{lid}.json','w'))
    print('SEÇİLEN',lid,best[1],round(best[0],2),best[3],flush=True)
