import json,urllib.request,sys
H={'xi-api-key':'proxy-injected','Content-Type':'application/json'}
S={
 'rain':('Steady rain falling on a window pane and city street, gentle, no thunder, ambience',12),
 'wiper':('Car windshield wipers swiping back and forth in heavy rain, inside the car',8),
 'news':('Short TV breaking news intro sting, dramatic synth hit with whoosh',3),
 'whoosh':('Soft quick cartoon whoosh transition',1),
 'pop':('Cute cartoon bubble pop',0.6),
 'splash':('Car tires driving fast through a muddy puddle, big mud splash',3),
 'record':('Comedic record scratch stop',1.2),
 'wind':('Soft magical winter wind chimes sparkle, dreamy',4),
}
for k,(p,d) in S.items():
    if sys.argv[1:] and k not in sys.argv[1:]: continue
    req=urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',data=json.dumps(dict(text=p,duration_seconds=d,prompt_influence=0.5)).encode(),headers=H)
    open(f'build/sfx_{k}.mp3','wb').write(urllib.request.urlopen(req).read());print(k)
