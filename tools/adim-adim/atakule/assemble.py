"""assemble.py karedizini fps genislik cikti.mp4 [crf]  (SES, WP, WORDS ortam değişkenleri)"""
import sys,json,os,subprocess,math
from PIL import Image
D,fps,W,out=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; crf=sys.argv[5] if len(sys.argv)>5 else '19'; H=W*16//9; k=W/1080
WR=json.load(open(os.environ['WORDS'])); WP=os.environ['WP']; cache={}
def png(n,s):
    key=(n,round(s,2))
    if key not in cache: i=Image.open(f'{WP}/{n}.png').convert('RGBA'); cache[key]=i.resize((max(1,round(i.width*k*s)),max(1,round(i.height*k*s))),Image.LANCZOS)
    return cache[key]
def put(im,n,cx,cy,s=1): p=png(n,s); im.paste(p,(round(cx-p.width/2),round(cy-p.height/2)),p)
F=math.ceil(float(os.environ.get("SURE",56.6))*fps); ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-i',os.environ['SES'],'-c:v','libx264','-crf',crf,'-preset','medium','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out],stdin=subprocess.PIPE)
miss=0; im0=None; st={}
for f in range(F):
    t=f/fps; p=f'{D}/{f:05d}'
    if os.path.exists(p+'.png'):
        im0=Image.open(p+'.png').convert('RGB'); im0=im0 if im0.width==W else im0.resize((W,H),Image.LANCZOS); lab,pos=json.load(open(p+'.json'))
    else: miss+=1; lab=pos=None
    if im0 is None: continue
    im=im0.copy()
    for i,(w,a,b) in enumerate(WR):
        e=min(WR[i+1][1] if i+1<len(WR) else b+.6,b+.45)
        if a<=t<e: x=min(1,(t-a+.5/fps)/.12); put(im,f'w{i}',W/2,(1130 if a>48.7 else 1400)*k,.78+.22*x+.06*math.sin(x*math.pi)); break
    if lab:
        n='avm' if 'AVM' in lab else 'tur' if 'TUR' in lab else 'm'+lab.split()[0]; g=n[0] if n[0]=='m' else n; st.setdefault(g,t); s=min(1,.4+(t-st[g])/.2*.6)
        x,y=(.5,.158) if pos=='top' else pos; put(im,n,min(max(x*W,290*k),W-290*k),max(y*H,300*k),s)
    ff.stdin.write(im.tobytes())
ff.stdin.close(); ff.wait(); print('eksik kare',miss)
