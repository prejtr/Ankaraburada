# Seslendirme + kısık efektler (müzik yok) -> build/audio.mp3
import json,subprocess
T=json.load(open('build/timeline.json'));Ln={l['id']:l for l in T['lines']};AL={l['id']:l['al'] for l in json.load(open('metin.json'))};tot=T['total']
w=lambda i,s:next(x['s'] for x in Ln[i]['words'] if x['w'].startswith(s))
inp=[];flt=[]
def add(f,at,vol,dur=None,loop=False):
    i=len(inp)//2 if False else add.n;add.n+=1
    inp.extend((['-stream_loop','-1'] if loop else [])+['-i',f'build/{f}.mp3'])
    c=f'[{i}:a]aresample=44100,aformat=channel_layouts=stereo'+(f',atrim=0:{dur:.2f},afade=t=in:d=0.2,afade=t=out:st={dur-.3:.2f}:d=0.3' if dur else '')+f',volume={vol},adelay={int(at*1000)}|{int(at*1000)}[a{i}]';flt.append(c);return f'[a{i}]'
add.n=0
vo=[add(f'take_{l["id"]}_{AL[l["id"]]}',l['start'],1) for l in T['lines']]
bas=w('bas','oynar');son=w('son','taş.')+.28;sol=w('son','Sola');sag=w('son','sağa')
fx=[add('sfx_city',0,.9,tot,True),
 add('sfx_stone',.48,.6),add('sfx_splash',.5,.5),add('sfx_steps',3.0,1.3,8.3,True),
 add('sfx_whoosh',Ln['tas']['sceneStart']-.1,.1),add('sfx_stone',bas-.05,.45),add('sfx_splash',bas+.1,.42),
 add('sfx_whoosh',w('ipucu','Köşesi')-.5,.09),add('sfx_whoosh',w('ipucu','Kenarından')-.1,.09),
 add('sfx_jump',sol+.1,.07),add('sfx_coin',sol+.8,.14),add('sfx_jump',sag+.5,.07),add('sfx_coin',sag+1.1,.14),
 add('sfx_steps',sag+1.2,1.3,son-sag-1.4,True),add('sfx_stone',son-.05,.55),add('sfx_splash',son,.5),add('sfx_over',son+.95,.13),add('sfx_coin',w('cta','Başkent')-.1,.1)]
flt+=[f'{"".join(vo)}amix=inputs={len(vo)}:normalize=0,apad=whole_dur={tot},asplit[v][s]',f'{"".join(fx)}amix=inputs={len(fx)}:normalize=0[f]','[f][s]sidechaincompress=threshold=0.02:ratio=8:attack=10:release=300[d]',f'[v][d]amix=inputs=2:normalize=0,atrim=0:{tot},loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100[o]']
subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',';'.join(flt),'-map','[o]','-t',str(tot),'-b:a','192k','build/audio.mp3'],check=True)
