# Her satırı ElevenLabs Doğa sesiyle (onaylı ayarlar) ayrı ayrı seslendirir
import json,base64,urllib.request,subprocess,sys
V='IuRRIAcbQK5AQk1XevPj'
L=json.load(open('metin.json'))
only=sys.argv[1:]
for i,l in enumerate(L):
    if only and l['id'] not in only: continue
    body=dict(text=l['oku'],model_id='eleven_multilingual_v2',
      voice_settings=dict(stability=0.5,similarity_boost=0.9,style=0.2,use_speaker_boost=True,speed=1.08),
      previous_text=L[i-1]['oku'] if i else None, next_text=L[i+1]['oku'] if i+1<len(L) else None)
    req=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_192',
      data=json.dumps(body).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
    d=json.load(urllib.request.urlopen(req))
    open(f'build/vo_{l["id"]}.mp3','wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'],open(f'build/vo_{l["id"]}.json','w'))
    print(l['id'],round(d['alignment']['character_end_times_seconds'][-1],2))
