import json,subprocess,base64,sys
t=open('metin.txt').read().strip(); n,seed,st,sty,sp=sys.argv[1],*map(float,sys.argv[2:6])
b=json.dumps(dict(text=t,model_id='eleven_multilingual_v2',seed=int(seed),voice_settings=dict(stability=st,similarity_boost=.9,style=sty,speed=sp)))
r=subprocess.run(['curl','-s','-m','100','-H','xi-api-key: proxy-injected','-H','Content-Type: application/json','-d',b,'https://api.elevenlabs.io/v1/text-to-speech/IuRRIAcbQK5AQk1XevPj/with-timestamps?output_format=mp3_44100_192'],capture_output=True,text=True).stdout
d=json.loads(r)
if 'audio_base64' not in d: sys.exit(r[:400])
open(f'v{n}.mp3','wb').write(base64.b64decode(d['audio_base64'])); json.dump(d['alignment'],open(f'v{n}.json','w'))
