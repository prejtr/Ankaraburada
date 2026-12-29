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
def alan(loc,look,e,size,col=(1,.96,.9)):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=False; bpy.context.scene.collection.objects.link(o)
def erkek(pts,h=1.9,poses=('stand','talk'),rz=None,seed=1):
    H=humans.halk(8); crowd(pts,h,seed,poses,rz,H=[H[i] for i in (0,2,4,6,7)])
def k_ic():
    from ic import IM,harim_ic,avize
    m=IM(); harim_ic(m,'NEW'); avize(m); erkek([(-6,14,.04),(-4.6,14.6,.04),(5.5,9,.04),(10,17,.04),(-9,3,.04),(1.5,20,.04)])
    camera((2.2,-25.5,2.6),(0,3,17.0),17.5); w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.85,.90,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.0
    alan((0,-34,14),(0,16,6),21000,26); alan((0,0,16.5),(0,0,40),2200,14); lamp((0,0,8.4),2500,(1,.82,.55),2)
def basit_agac(m):
    c=newcol('ag'); R=random.Random(3); lathe([(0,0),(.3,0),(.2,3),(0,3)],mat('govdea',(.12,.08,.05),.9),n=8,col=c); [ball((R.uniform(-1.5,1.5),R.uniform(-1.5,1.5),R.uniform(3.6,6)),1,mat('yaprak',(.045,.10,.03),.8),c,s=(1.7,1.7,1.5)) for _ in range(8)]; return c
def yalniz(fn):
    a=set(bpy.context.scene.collection.objects); fn(); return [o for o in bpy.context.scene.collection.objects if o not in a]
def k_kesit():
    import ic,model,city as ct; m=ic.IM(); sc=bpy.context.scene.collection; model.KAP=True
    def dis(): model.harim(m); model.koseler(m); model.govde(m); [model.yarim(m,i) for i in (0,1,2)]; model.anakubbe(m); [model.minare(m,sx*(HW+1.5),HW+1.5) for sx in (-1,1)]; model.platform(m)
    e=yalniz(dis); 
    for o in e:   # deck kutusu yer altının üstünde ince kalsın
        pass
    ic.kesitle(e,m); model.KAP=False
    ic.biseckt(yalniz(lambda:ic.harim_ic(m,'NEW'))); ic.avize(m); ic.yeralti(m)
    ct.hill=khill; terrain(m,-300,300,700,cut=0,bottom=-60,hole=(-32.6,32.6,-22.6,.2)); T=[(basit_agac(m),1.0)]; sehir(m,T,x=300,y0=70,y1=420)
    erkek([(-8,12,.04),(-6.5,12.6,.04),(6,8,.04),(10,16,.04),(-18,4,.04),(19,5,.04)],1.95)
    f=ic.KT[2]+.06; crowd([(R_.uniform(-27,27),R_.uniform(1.2,7),f) for R_ in [random.Random(4)] for _ in range(16)],1.9,5); crowd([(5.6,5.6,ic.KT[1]+.92),(-17,6.6,ic.KT[1]+.06),(-25,4,ic.KT[1]+.06)],1.9,2,('talk','stand'),0)
    camera((20,-168,24),(0,4,33.5),46); world(KL,radians(120),1.0); sun((50,0,28),3.6)
    lamp((0,-3,17),14000,(1,.93,.82),6); lamp((0,3,26),6000,(1,.93,.82),4)
    for z in (ic.KT[1]+3.6,ic.KT[2]+4.2,ic.KT[3]+3,ic.KT[4]+3):
        for x in (-22,-8,8,22): lamp((x,3,z),420,(1,.88,.70),.8)
if __name__=='__main__':
    for sh in sys.argv[4:]:
        t0=time.time(); reset(); globals()['k_'+sh](); bpy.context.scene.cycles.denoising_quality='FAST'; t1=time.time(); print('OK kuruldu',round(t1-t0),'sn',__import__('resource').getrusage(0).ru_maxrss//1024,'MB',flush=True); render(sys.argv[1]+f'/{sh}.png',int(sys.argv[2]),int(sys.argv[3])); print('OK',sh,round(t1-t0),round(time.time()-t1),flush=True)
