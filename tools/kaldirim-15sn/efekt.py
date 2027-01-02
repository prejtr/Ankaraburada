# Ses efektleri (ElevenLabs). Anahtar proxy tarafından eklenir.
import json,urllib.request,os
from concurrent.futures import ThreadPoolExecutor
E={'splash1':('Foot steps on a loose paving stone and dirty water squirts out, short wet splash, close-up foley, no voice',1.2),
'splash2':('Big sudden water splash hitting clothes, close-up, wet slap, foley, no voice',1.5),
'splash3':('Huge comedic muddy water splash in the face, heavy wet splat, foley, no voice',1.8),
'bus':('City bus drives fast through a deep puddle next to sidewalk, whoosh and huge wave of water crashing down, no voice, no horn',3.5),
'squelch':('Single wet shoe squelch, water-soaked sneaker step, foley close-up',.8),
'drip':('Water dripping from soaked clothes onto wet pavement, a few clear drops, close, quiet',2.5),
'stone':('Loose heavy paving stone tile rocking and clacking under a foot, hollow stone clunk, single hit',.7),
'city':('Busy Ankara city boulevard ambience after rain, cars passing on wet asphalt, distant horns, pedestrians footsteps, no music, no speech',14.0)}
def f(k):
    p=f'build/fx_{k}.mp3'
    if os.path.exists(p): return
    t,d=E[k]; r=urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation',json.dumps(dict(text=t,duration_seconds=d,prompt_influence=.5)).encode(),{'xi-api-key':'proxy-injected','content-type':'application/json'})
    open(p,'wb').write(urllib.request.urlopen(r,timeout=90).read())
with ThreadPoolExecutor(3) as p: list(p.map(f,E))
