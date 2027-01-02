# Yalnızca efekt: şehir, adım, taş, su. Müzik ve seslendirme yok.
import subprocess
T=14.6;L=[]
def a(f,t,v,**k): L.append((f,t,v,k))
a('city',0,.5,d=14.6)
st=[(2.15,0,2.1),(5.35,4.55,5.3),(9.35,7.75,9.3)]
for h,s,e in st:
    t=h-.533
    while t>=s: a('squelch' if h>3 else 'step',t,.5 if h>3 else .55); t-=.533
for h,f,v in ((2.15,'splash1',2.6),(5.35,'splash2',4),(9.35,'splash3',.75)): a('stone',h-.05,.5); a(f,h+.05,v)
a('drip',3.1,5); a('squelch',3.75,.7); a('drip',6.5,5); a('drip',10.3,7)
a('bus',11.1,.75,d=3.4); a('splash3',12.5,.55); a('drip',12.95,6)
subprocess.run(['ffmpeg','-y','-v','error','-ss','0.05','-t','0.35','-i','../kaldirim-tasi/build/sfx_steps.mp3','-af','afade=t=out:st=0.25:d=0.1','build/fx_step.mp3'],check=True)
c=['ffmpeg','-y','-v','error'];F=[]
for i,(f,t,v,k) in enumerate(L):
    c+=['-i',f'build/fx_{f}.mp3']; F.append(f"[{i}]aresample=44100,aformat=channel_layouts=stereo,{'atrim=0:%s,'%k['d'] if 'd' in k else ''}volume={v},adelay={int(t*1000)}|{int(t*1000)}[a{i}]")
F.append(''.join(f'[a{i}]' for i in range(len(L)))+f'amix=inputs={len(L)}:normalize=0,alimiter=limit=0.9,loudnorm=I=-17:TP=-1.5:LRA=14,apad=whole_dur={T},atrim=0:{T},afade=t=in:d=0.15,afade=t=out:st={T-.5}:d=0.5[o]')
subprocess.run(c+['-filter_complex',';'.join(F),'-map','[o]','-ar','44100','-b:a','192k','build/ses.mp3'],check=True)
