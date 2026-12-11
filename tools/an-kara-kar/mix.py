# Seslendirme + müzik (konuşmada kısılır) + efektler -> build/audio.mp3
import json,subprocess
T=json.load(open('build/timeline.json'));Ln={l['id']:l for l in T['lines']};tot=T['total']
def wt(lid,w): return next(x['s'] for x in Ln[lid]['words'] if x['w'].startswith(w))
inp=[];flt=[];vo=[];N=[0]
def add(f,at,vol=1.0,loop=False,dur=None,fade=0):
    i=N[0];N[0]+=1; inp.extend((['-stream_loop','-1'] if loop else [])+['-i',f])
    ch=f'[{i}:a]aresample=44100,aformat=channel_layouts=stereo'
    if dur: ch+=f',atrim=0:{dur:.3f}'
    if fade: ch+=f',afade=t=in:d={fade},afade=t=out:st={max(0,(dur or 3)-fade):.3f}:d={fade}'
    ch+=f',volume={vol},adelay={int(at*1000)}|{int(at*1000)}[a{i}]'
    flt.append(ch);return f'[a{i}]'
for l in T['lines']: vo.append(add(f'build/vo_{l["id"]}.mp3',l['start'],1.0))
rain0=Ln['sabah']['sceneStart']
sfx=[add('build/sfx_news.mp3',0.0,0.55),
 add('build/sfx_pop.mp3',Ln['plan']['sceneStart'],0.5),
 add('build/sfx_wind.mp3',Ln['an_hayal']['sceneStart'],0.35),
 add('build/sfx_whoosh.mp3',Ln['kara_hayal']['sceneStart']-0.1,0.5),
 add('build/sfx_whoosh.mp3',Ln['sabah']['sceneStart']-0.1,0.5),
 add('build/sfx_record.mp3',wt('an_gercek','kar')-0.35,0.55),
 add('build/sfx_rain.mp3',rain0,0.3,loop=True,dur=tot-rain0,fade=1.0),
 add('build/sfx_wiper.mp3',Ln['kara_gercek']['sceneStart'],0.3,loop=True,dur=Ln['kara_gercek']['sceneEnd']-Ln['kara_gercek']['sceneStart'],fade=0.4),
 add('build/sfx_whoosh.mp3',Ln['tatil']['sceneStart']-0.1,0.45),
 add('build/sfx_splash.mp3',wt('son','Kara')+0.2,0.5),
 add('build/sfx_pop.mp3',Ln['cta']['sceneStart'],0.5)]
mus=add('build/music.mp3',0,0.26,dur=tot,fade=1.2)
flt.append(f'{"".join(vo)}amix=inputs={len(vo)}:normalize=0,asplit=3[vo][sc][sc2]')
flt.append(f'{mus}[sc]sidechaincompress=threshold=0.02:ratio=12:attack=15:release=450[mduck]')
# efektler de konuşma sırasında kısılır (yaklaşık -12 dB)
flt.append(f'{"".join(sfx)}amix=inputs={len(sfx)}:normalize=0,volume=0.65[sfxb]')
flt.append(f'[sfxb][sc2]sidechaincompress=threshold=0.015:ratio=14:attack=10:release=350:makeup=1[sduck]')
flt.append(f'[vo][mduck][sduck]amix=inputs=3:normalize=0,atrim=0:{tot},volume=1.5,alimiter=limit=0.95[out]')
cmd=['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(flt),'-map','[out]','-ar','44100','-b:a','192k','build/audio.mp3']
subprocess.run(cmd,check=True);print('ok')
