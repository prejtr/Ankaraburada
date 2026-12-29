from model import *
import humans,time
from humans import crowd
KL='kloofendal_48d_partly_cloudy_puresky'
def khill(x,y,flat=None):
    d=max(0,math.hypot(max(0,-62-x,x-110),max(0,-100-y,y-64))); u=max(0,d-120); return -.5-2.5*(1-math.exp(-(max(0,d-25)/60)**2))+55*(1-math.exp(-(u/620)**2))+5*sin(x*.011+1)*cos(y*.009)*min(1,d/150)
def trees():
    out=[]
    for n,h in (('jacaranda_tree',7.5),('island_tree_02',7)): c=load(n); a,b=bounds(c); out.append((c,h/(b.z-a.z)))
    return out[int(os.environ.get('AGAC','0')):]
def sehir(m,T,x=520,y0=-260,y1=1100,seed=1,yol=lambda x,y:False):
    """sık, kırmızı çatılı mahalle: hafif kıvrık sokak ızgarası"""
    V=variants(m); R=random.Random(seed); n=0; X=-x
    while X<x:
        Y=y0; st=21
        while Y<y1:
            a,b=X+9*sin(Y*.012)+R.uniform(-1.5,1.5),Y+7*sin(X*.014)+R.uniform(-1.5,1.5); Y+=20.5+(6 if int(Y/20.5)%4==3 else 0)
            if (-82<a<132 and -124<b<88) or yol(a,b) or abs(a)>140+.62*(b+420): continue
            if R.random()<.10: t,s=R.choice(T); inst(t,(a,b,khill(a,b)-.2),R.random()*6,s*1.5); continue
            inst(V[R.choice([0,1,2,6,0,1,2,6,3])],(a,b,khill(a,b)-.6),R.choice([0,pi/2,pi]),1.3*R.uniform(.92,1.1)); n+=1
            if R.random()<.55: t,s=R.choice(T); inst(t,(a+10.5,b+4,khill(a+10.5,b+4)-.2),R.random()*6,s*1.1)
        X+=st+(8 if int(X/21)%3==0 else 0)
    print('BİNA',n)
def kur(yol=lambda a,b:False,ortu=True,y1=1100):
    m=KM(); T=trees(); city.hill=khill; terrain(m,-640,640,1300,cut=-330); cami(m); sehir(m,T,yol=yol,y1=y1); return m
def k_dis():
    kur(lambda a,b: b<-60 and -40<a<260,y1=330); R=random.Random(2); crowd([(R.uniform(38,98),R.uniform(-26,54),.08) for _ in range(34)],2.0); crowd([(R.uniform(-30,60),R.uniform(PY[0]+2,YA-5),.02) for _ in range(14)],2.0,3)
    camera((103,-104,12),(4,-6,31),24); world(KL,radians(120),.9); sun((50,0,40),4.2)
def k_sokak():
    kur(lambda a,b: b<-60 and -60<a<260,y1=330); R=random.Random(2); crowd([(R.uniform(-30,70),R.uniform(PY[0]+2,YA-3),.02) for _ in range(16)],1.95,3); crowd([(R.uniform(38,98),R.uniform(-26,54),.08) for _ in range(20)],2.0)
    camera((62,YA-31.5,4.6),(6,-28,24),24); world(KL,radians(120),.9); sun((50,0,40),4.2)
def k_hava():
    kur(lambda a,b: a>95 and b<-70); R=random.Random(2); crowd([(R.uniform(38,98),R.uniform(-26,54),.08) for _ in range(46)],2.0); crowd([(R.uniform(-30,60),R.uniform(PY[0]+2,YA-5),.02) for _ in range(14)],2.0,3)
    camera((122,-154,80),(8,-15,24),30); world(KL,radians(120),.9); sun((50,0,40),4.2)
if __name__=='__main__':
    for sh in sys.argv[4:]:
        t0=time.time(); reset(); globals()['k_'+sh](); bpy.context.scene.cycles.denoising_quality='FAST'; t1=time.time(); render(sys.argv[1]+f'/{sh}.png',int(sys.argv[2]),int(sys.argv[3])); print('OK',sh,round(t1-t0),round(time.time()-t1),flush=True)
