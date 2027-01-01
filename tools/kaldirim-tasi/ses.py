# Doğa sesiyle her satırdan 2 okuma + efektler, hepsi paralel üretilir
import json,base64,urllib.request,sys
from concurrent.futures import ThreadPoolExecutor
V='IuRRIAcbQK5AQk1XevPj';H={'xi-api-key':'proxy-injected','Content-Type':'application/json'}
L=json.load(open('metin.json'))
def post(u,b): return urllib.request.urlopen(urllib.request.Request('https://api.elevenlabs.io/v1/'+u,data=json.dumps(b).encode(),headers=H),timeout=90).read()
def vo(a):
    i,seed=a;l=L[i]
    d=json.loads(post(f'text-to-speech/{V}/with-timestamps?output_format=mp3_44100_192',dict(text=l['oku'],model_id='eleven_multilingual_v2',seed=seed,
      voice_settings=dict(stability=0.5,similarity_boost=0.9,style=0.2,use_speaker_boost=True,speed=1.08),
      previous_text=L[i-1]['oku'] if i else None,next_text=L[i+1]['oku'] if i+1<len(L) else None)))
    f=f'build/take_{l["id"]}_{seed}';open(f+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump(d['alignment'],open(f+'.json','w'))
    return f,round(d['alignment']['character_end_times_seconds'][-1],2)
S={'splash':('Water squirting up from under a loose paving stone when stepped on, short wet splash',1.5),
 'stone':('Loose concrete paving slab wobbling and clacking once underfoot',1.0),
 'steps':('Footsteps of sneakers walking on wet pavement, steady pace',6),
 'city':('Quiet city street ambience after rain, distant traffic, light drips, no voices, no horns',15),
 'jump':('Retro arcade game jump blip, soft',0.6),'coin':('Retro arcade game positive chime, soft',0.8),
 'over':('Retro arcade game over short descending tune, soft',2),'whoosh':('Soft quick whoosh transition',0.8)}
def sfx(k): open(f'build/sfx_{k}.mp3','wb').write(post('sound-generation?output_format=mp3_44100_128',dict(text=S[k][0],duration_seconds=S[k][1],prompt_influence=0.5)));return k
ids=sys.argv[1:]
with ThreadPoolExecutor(4) as p:
    a=[p.submit(vo,(i,s)) for i in range(len(L)) for s in (11,22) if not ids or L[i]['id'] in ids]
    if '--sfx' in sys.argv: a+=[p.submit(sfx,k) for k in S]
    for x in a:
        try: print(x.result())
        except Exception as e: print('HATA',e, getattr(e,'read',lambda:b'')()[:200])
