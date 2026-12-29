from model import *
import humans,time
from humans import crowd
KL='kloofendal_48d_partly_cloudy_puresky'
def khill(x,y,flat=None): d=max(0,math.hypot(max(0,abs(x)-75),max(0,-y-100,y-65))); return -13-22*(1-math.exp(-(d/160)**2))+.4*sin(x*.06+y*.05)*min(1,d/20)
def trees():
    out=[]
    for n,h in (('jacaranda_tree',7.5),('island_tree_02',7)): c=load(n); a,b=bounds(c); out.append((c,h/(b.z-a.z)))
    return out
def sehir(m,T,n=760,x=400,y0=-230,y1=620,seed=1,yol=lambda x,y:False):
    V=variants(m); R=random.Random(seed); P=[]; k=0
    while len(P)<n and k<n*20:
        k+=1; a,b=R.uniform(-x,x),R.uniform(y0,y1)
        if (abs(a)<82 and -118<b<72) or yol(a,b) or any(abs(a-p)<14 and abs(b-q)<14 for p,q in P): continue
        P.append((a,b)); inst(R.choice(V),(a,b,khill(a,b)-.4),R.choice([0,pi/2,pi]),1.1)
        if R.random()<.5: t,s=R.choice(T); inst(t,(a+8,b,khill(a+8,b)-.2),R.random()*6,s*1.2)
    for i in range(46): s=(-1,1)[i%2]; t,q=R.choice(T); inst(t,(s*R.uniform(67,76),R.uniform(-90,55),-13.1),R.random()*6,q*R.uniform(1.1,1.6))
def k_dis():
    m=KM(); T=trees(); city.hill=khill; terrain(m,-420,420,680,cut=-330); cami(m); sehir(m,T,yol=lambda a,b: -330<b<-60 and a<20 and a>-120)
    R=random.Random(2); crowd([(R.uniform(-50,50),R.uniform(YA-14,YA-3),.02) for _ in range(26)],2.1)
    camera((-66,-176,-3),(3,-14,24),33); world(KL,radians(120),.9); sun((50,0,-40),4.2)
def k_hava():
    m=KM(); T=trees(); city.hill=khill; terrain(m,-420,420,680,cut=-330); cami(m); sehir(m,T,yol=lambda a,b: b<-120 and abs(a+60)<70)
    R=random.Random(2); crowd([(R.uniform(-50,50),R.uniform(YA-14,YA-3),.02) for _ in range(30)],2.2); crowd([(R.uniform(-20,20),R.uniform(YA+10,-42),.1) for _ in range(24)],2.2,3)
    camera((-105,-205,95),(2,-14,14),34); world(KL,radians(120),.9); sun((50,0,-40),4.2)
if __name__=='__main__':
    for sh in sys.argv[4:]:
        t0=time.time(); reset(); globals()['k_'+sh](); bpy.context.scene.cycles.denoising_quality='FAST'; t1=time.time(); render(sys.argv[1]+f'/{sh}.png',int(sys.argv[2]),int(sys.argv[3])); print('OK',sh,round(t1-t0),round(time.time()-t1),flush=True)
