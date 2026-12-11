import json,sys,base64,urllib.request
vid,name=sys.argv[1],sys.argv[2]
text=open('metin.txt').read().strip()
body=dict(text=text,model_id='eleven_multilingual_v2',voice_settings=dict(stability=0.5,similarity_boost=0.85,style=0.15,use_speaker_boost=True,speed=float(sys.argv[3]) if len(sys.argv)>3 else 1.0))
req=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_192',data=json.dumps(body).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
d=json.load(urllib.request.urlopen(req))
open(f'build/vo_{name}.mp3','wb').write(base64.b64decode(d['audio_base64']))
json.dump(d['alignment'],open(f'build/vo_{name}.json','w'))
a=d['alignment'];print(name,a['character_end_times_seconds'][-1])
