"""Anıtkabir hareketli sahneler. python anim.py SAHNE pct spp fps outdir [t1,t2,...]"""
import sys,json,time
import shots; from shots import *
import lib
from humans import Yuru,halk,NPH
from mhp import np
from bpy_extras.object_utils import world_to_camera_view as w2c
SC=lambda: bpy.context.scene
CUTS=dict(tepe=(0,7.25),frig=(7.25,14.8),yol=(14.8,23.95),derz=(23.95,30.8),yapi=(30.8,36.3),tas=(36.3,39.55),toprak=(39.55,43.0),insaat=(43.0,45.05),veda=(45.05,49.6),final=(49.6,57.5))
EXPO=dict(final=.1,toprak=.2)
cl=lambda x:max(0,min(1,x)); lin=lambda t,a,b:cl((t-a)/(b-a))
sm=lambda t,a,b:(lambda x:x*x*(3-2*x))(lin(t,a,b)); mixv=lambda a,b,k:tuple(p+(q-p)*k for p,q in zip(a,b))
def back(t,a,b,s=1.2):
    x=lin(t,a,b)-1; return 1+(s+1)*x**3+s*x*x if x>-1 else 0
def setcam(c,loc,look,lens=None):
    c.location=loc; c.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if lens: c.data.lens=lens
def yeni(fn):
    b=set(o.name for o in SC().collection.objects); fn(); return [o for o in SC().collection.objects if o.name not in b]
def sinir(o):
    if o.type!='MESH': 
        if o.type=='CURVE': P=[p.co for s in o.data.splines for p in s.points]; a=np.array([p[:3] for p in P]); return a.min(0),a.max(0)
        return np.array(o.location),np.array(o.location)
    a=np.empty(len(o.data.vertices)*3,'f4'); o.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); return a.min(0),a.max(0)
def zbuy(o,zb,k): k=float(k); o.hide_render=k<=.004; k=max(k,.004); o.scale.z=k; o.location.z=zb*(1-k)
def indir(o,dz,on=True): o.hide_render=not on; o.location.z=float(dz)
class Parca:
    """tek ağ içindeki parçaları (sabit sayıda köşe) tek tek büyütür"""
    def __init__(s,o,n,skip=0):
        s.o=o; a=np.empty(len(o.data.vertices)*3,'f4'); o.data.vertices.foreach_get('co',a); s.a=a.reshape(-1,3); s.n=n; s.k0=skip; s.P=s.a[skip:].reshape(-1,n,3); s.c=(s.P.min(1)+s.P.max(1))/2; s.last=None
    def koy(s,k,dz=0,gen=None):
        """k: parça başına 0..1 ; gen: x,y ölçeği (aralık için)"""
        key=(k.tobytes(),str(gen))
        if key==s.last: return
        s.last=key; Q=s.P.copy(); c=s.c[:,None,:]; g=k[:,None] if gen is None else k[:,None]*gen
        Q[...,0]=c[...,0]+(Q[...,0]-c[...,0])*g; Q[...,1]=c[...,1]+(Q[...,1]-c[...,1])*g; Q[...,2]=np.where(k[:,None]<=.001,-3,Q[...,2]-(1-k[:,None])*dz)
        b=s.a.copy(); b[s.k0:]=Q.reshape(-1,3); s.o.data.vertices.foreach_set('co',b.ravel()); s.o.data.update()
def vsm(t,a,d): x=np.clip((t-a)/d,0,1); return x*x*(3-2*x)
H=None
def ziyaretci(hi=False):
    global H
    H=halk(hi=hi); return H
KL='kloofendal_48d_partly_cloudy_puresky'
def resmi():
    """1953: koyu takım elbise, sade giyim"""
    L=[dict(outfit='toigo_male_double-breasted_suit',hair='short02',haircol=humans.DBR,old=.4,otint=(.8,.8,.85)),dict(sex='female',outfit='toigo_female_double-breasted_suit',hair='rehmanpolanski_hair_bun_brown',haircol=humans.DBR,old=.3,shoes='shoes01',otint=(.8,.78,.75)),
       dict(outfit='male_elegantsuit01',hair='short01',haircol=humans.BLK,shoes=None),dict(outfit='toigo_male_double-breasted_suit',hair='short02',haircol=humans.GRY,old=.8,heavy=.25,otint=(.75,.72,.70)),
       dict(sex='female',outfit='toigo_female_double-breasted_suit',hair='bob01',haircol=humans.BRN,shoes='shoes01',otint=(.75,.7,.65)),dict(outfit='male_elegantsuit01',hair='short04',haircol=humans.GRY,old=.6,shoes=None)]
    return [Human(seed=60+i,**d) for i,d in enumerate(L)]

def W_tepe(T):
    m=AM(); h=lambda x,y,flat=None: 13*math.exp(-((x/26)**2+((y-6)/26)**2))-16*(1-math.exp(-(max(0,math.hypot(x,y-6)-55)/60)**2))+.35*sin(x*.21+y*.13)*math.exp(-(math.hypot(x,y)/60)**2); city.hill=h
    terrain(m,-230,230,620,cut=-70); V=variants(m); R=random.Random(4); P=[]
    for _ in range(5000):
        y=-20+520*R.random()**1.15; x=(R.random()*2-1)*(60+abs(y)*.55)
        if math.hypot(x,y-6)<74 or any(abs(x-a)<12 and abs(y-b)<12 for a,b in P) or len(P)>330: continue
        P.append((x,y)); inst(V[R.choice([0,1,2,6])],(x,y,h(x,y)-.4),R.choice([0,pi/2]),1)
        if R.random()<.5: t,s=R.choice(T); inst(t,(x+7,y,h(x+7,y)-.2),R.random()*6,s)
    for i in range(16): a=R.random()*6.28; d=R.uniform(36,64); x,y=d*cos(a),6+d*sin(a); t,s=R.choice(T); (y>-8) and inst(t,(x,y,h(x,y)-.2),R.random()*6,s*R.uniform(.7,1))
    for i in range(34): x,y=R.uniform(-26,26),R.uniform(-14,34); t,s=R.choice(T); (abs(x+5)+abs(y+7)>9) and inst(t,(x,y,h(x,y)-.1),R.random()*6,s*R.uniform(.10,.22))
    K=kazi(); Y=[(Yuru(K[3],(-8.2,-12,0),2.42,1.75,2.5,i=0),6.4),(Yuru(K[1],(-9.9,-11.2,0),2.42,1.75,2.5,i=1),6.8)]
    cam=camera((0,0,0),(0,1,0),36); world(KL,radians(120),1.0); sun((48,0,-38),4.2)
    def upd(t):
        for j,(w,te) in enumerate(Y):
            q=min(t,te-1.2); w.at(q); x,y,_=w.e.location; w.e.location.z=h(x,y)-.03
            if t>te-1.2: w.e.instance_collection=w.h.col('point' if j==0 else 'stand'); w.e.rotation_euler[2]=2.42+(.9-2.42)*sm(t,te-1.2,te-.6)
        u=sm(t,0,7.25); setcam(cam,mixv((-7,-26,12),(-16,-54,26),u),mixv((-3,4,11.5),(2,20,9),u)); return None,None
    return upd

def W_frig(T):
    nn=yeni(lambda:shots.k_frig()); m=MATS; R=random.Random(8); hl=city.hill
    pots=[]
    for o in nn:
        mt=o.data.materials[0].name if o.type in('MESH','CURVE') and o.data.materials else ''
        if mt.split('.')[0] in ('clay','clay2','bk'):
            a,b=sinir(o); c=(a+b)/2
            for p in pots:
                if math.hypot(p['c'][0]-c[0],p['c'][1]-c[1])<.25: p['o'].append(o); break
            else: pots.append(dict(c=c,o=[o],z=a[2]))
    pots.sort(key=lambda p:p['c'][0]); print('ÇÖMLEK',len(pots))
    # tepedeki sandıklar
    W=AM()['wood']; n=len(pots); cr=[]
    for i in range(5): x=-1.9+i*1.45; z=hl(x,2.6); cr.append((x,2.6,z)); [box((x+dx,2.6+dy,z+.35),(sx,sy,.75),W) for dx,dy,sx,sy in ((-.55,0,.08,1.1),(.55,0,.08,1.1),(0,-.55,1.1,.08),(0,.55,1.1,.08))]
    # mezarı örten toprak parçaları
    so=AM()['soil']; T_=[]; nx,nz=36,14; J={}
    for i in range(nx+1):
        for k in range(nz+1):
            x=-10+20*i/nx+(R.uniform(-.16,.16) if 0<i<nx else 0); z=-7.5+7.9*k/nz+(R.uniform(-.16,.16) if 0<k<nz else 0); e=min(1,min(i,nx-i,k,nz-k)/2.); J[i,k]=(x,-(.17+.55*noise.noise((x*.16,3,z*.16))+.25*noise.noise((x*.5,9,z*.5)))*(1-.0*e)-.85*e,z)
    for i in range(nx):
        for k in range(nz):
            q=[J[i,k],J[i+1,k],J[i+1,k+1],J[i,k+1]]; c=[sum(p[j] for p in q)/4 for j in range(3)]; v=q+[(c[0]+(p[0]-c[0])*.8,p[1]+.45,c[2]+(p[2]-c[2])*.8) for p in q]
            o=mesh('tp',v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],so); T_.append((o,Vector(c),7.9+(nz-1-k)*.085+abs(c[0])*.03+R.uniform(0,.22),R.uniform(-1,1)))
    lamps=[o for o in SC().objects if o.type=='LIGHT' and o.data.type=='POINT']; E0=[o.data.energy for o in lamps]
    cam=SC().camera
    def upd(t):
        for o,c,t0,s in T_:
            d=max(0,t-t0); o.hide_render=d>.95
            if d>0: M_=Matrix.Rotation(d*4*s,4,'X')@Matrix.Rotation(d*2.5*s,4,'Y')@Matrix.Scale(max(.02,1-d*1.03),4); o.matrix_world=Matrix.Translation(c+Vector((s*d*.9,-2.6*d,-7*d*d)))@M_@Matrix.Translation(-c)
        for l,e in zip(lamps,E0): l.data.energy=e*2.2*sm(t,8.2,9.6)
        for i,p in enumerate(pots):
            t0=12.75+i*.16; u=sm(t,t0,t0+.75); c=p['c']; g=cr[i%5]
            # önce öne ve yukarı, sonra sandığa
            pos=(c[0]+(g[0]-c[0])*sm(t,t0+.15,t0+.75), c[1]+(g[1]-c[1])*u - 3.4*sin(pi*u), p['z']+(g[2]+.12-p['z'])*u+1.6*sin(pi*u)); k=1-.62*u
            hide=u>=1 and i>=5
            for o in p['o']: o.scale=(k,)*3; o.location=(pos[0]-c[0]*k,pos[1]-c[1]*k,pos[2]-p['z']*k); o.hide_render=hide
        u=sm(t,7.25,12.2); w=sm(t,12.5,14.6); setcam(cam,mixv(mixv((-6,-41,13),(-1.5,-29,5),u),(-1.5,-35,9),w),mixv(mixv((0,5,2.2),(0,5,-1.8),u),(0,5,1.0),w)); return ('frig' if 9.55<t<12.5 else None),'top'
    return upd

def yolkur(m,bitis=None):
    n=yeni(lambda:road(m)); G=dict(slab=None,jun=[],lion=[],ped=[],kule=[],kenar=[])
    for o in n:
        if o.instance_type=='COLLECTION': G['lion' if o.instance_collection.name.startswith('lion') else 'jun'].append(o); continue
        if o.name.startswith('slab'): G['slab']=o; continue
        a,b=sinir(o); d=b-a
        if o.name.startswith('box') and abs(d[0]-2.3)<.02 and abs(d[1]-5.4)<.02: G['ped'].append((o,(a[0]+b[0])/2))
        elif d[0]>200: G['kenar'].append(o)
        else: G['kule'].append(o)
    return G
def W_yol(T):
    m=AM(); city.hill=ahill; terrain(m,-420,200,420,cut=-13); V=variants(m); scatter(V,T,200,ymax=400); wood_(T,170,(-335,-75,-8,100),ok=lambda x,y:not 24<y<60)
    G=yolkur(m); [setattr(o,'hide_render',True) for o in G['kule']]; X0=RX[0]+97
    S=Parca(G['slab'],12); R=np.random.default_rng(1); gec=R.uniform(0,.35,len(S.c)); grass=[o for o in G['kenar'] if sinir(o)[1][2]<.2]; ken=[o for o in G['kenar'] if o not in grass]
    toprak=mesh('patika',[(RX[0],RY-3.2,.075),(RX[1],RY-3.2,.075),(RX[1],RY+3.2,.075),(RX[0],RY+3.2,.075)],[(0,1,2,3)],m['soil'])
    hz=ziyaretci(True); Rn=random.Random(5); Y=[]
    for i in range(15): Y.append(Yuru(hz[(i*3+1)%10],(X0+9+i*5.2-16,RY+Rn.uniform(-4.6,4.6),.16),pi/2,Rn.uniform(1.1,1.3),1.95,i=i))
    cam=camera((0,0,0),(0,1,0),30); world(KL,radians(30),.9); sun((50,0,40),4.2)
    front=lambda t: X0-30+300*sm(t,14.6,20.7)**1.25
    def upd(t):
        f=front(t); w=np.clip((f-S.c[:,0])/9-gec,0,1); S.koy(w*w*(3-2*w),dz=.5)
        k=cl((f-9.5-RX[0])/262); toprak.scale.x=max(.001,1-k); toprak.location.x=RX[1]*(1-toprak.scale.x); toprak.hide_render=k>.99
        for o in ken: k=cl((f-RX[0])/262); o.scale.x=max(k,.001); o.location.x=RX[0]*(1-o.scale.x)
        for o in G['jun']:
            if 'q' not in o: o['q']=o.scale.x
            k=back(f-o.location.x-4,0,14); o.hide_render=k<.01; o.scale=(o['q']*max(k,.01),)*3
        for L in (G['lion'],):
            for o in L: t0=21.35+(o.location.x-X0)*.0105; k=lin(t,t0,t0+.45); o.hide_render=k<=0; o.location.z=.6+7*(1-k*k)
        for o,x in G['ped']: t0=20.9+(x-X0)*.0105; zbuy(o,0,back(t,t0,t0+.4))
        for y in Y: y.at(t-14.8,on=f-13>y.p[0]+y.v*(t-14.8)); 
        u=sm(t,14.8,23.95); setcam(cam,mixv((X0-4,RY-1.0,4.2),(X0+4,RY-1.6,6.4),u),mixv((X0+50,RY+.4,4.0),(X0+62,RY+.4,4.6),u))
        return ('m%d'%round(262*sm(t,17.9,19.6)) if 17.95<t<21.2 else None),'top'
    return upd

def W_derz(T):
    m=AM(); city.hill=ahill; terrain(m,-420,200,420,cut=-13); complex_(m,front=True,rd=False); V=variants(m); scatter(V,T,120,ymax=400); wood_(T,170,(-335,-75,-8,100),ok=lambda x,y:not 24<y<60)
    G=yolkur(m); S=Parca(G['slab'],12); X=RX[0]+113; hz=ziyaretci(True); Y=[]
    for i,(dx,dy,v) in enumerate([(6.5,1.9,1.0),(7.4,.75,1.0),(9.5,-1.9,.95),(11.8,-.5,1.0),(14,2.7,1.0),(16,1.2,.95),(19,-2.6,1.0),(22,.3,1.0),(25,3.2,.95),(28,-1.2,1.0),(32,1.6,1.0),(36,-3,1.0),(40,.6,1.0),(46,2.2,1.0),(52,-1,1.0)]): Y.append(Yuru(hz[[1,2,4,3,6,8,5,7,0,9][i%10]],(X+dx,RY+dy,.16),-pi/2,v,1.85,'walkd',i))
    boy=S.P.max(1)-S.P.min(1); cam=camera((0,0,0),(0,1,0),30); world(KL,radians(30),.9); sun((50,0,-60),4)
    # taşlar arası boşluk: önce bitişik, sonra açılır
    base=S.P.copy()
    def upd(t):
        u=sm(t,27.0,29.2); g=(1+(.07/np.minimum(boy[:,0],boy[:,1]))*(1-u))[:,None]; S.koy(np.ones(len(S.c),'f4'),gen=np.round(g,4))
        for y in Y: y.at(t-23.95)
        a=sm(t,26.3,28.4); setcam(cam,mixv((X-5.0,RY-.4,2.0),(X-5.6,RY-.2,1.75),a),mixv((X+6,RY+.3,1.55),(X-1.9,RY+.1,.1),a)); return ('santim' if 28.4<t<30.8 else None),[.5,.52]
    return upd

def ayir(m,T,rd=False,scn=520,lit=0):
    """bütün külliye; mozole parçalarına ayrılmış"""
    city.hill=ahill; terrain(m,-300 if rd else -230,300 if rd else 230,640,cut=-13); K=dict(kaide=[],ayak=[],ust=[],ic=[],revak=[],bayrak=[])
    K['plaza']=Parca(yeni(lambda:plaza(m))[0],16,4)
    for o in yeni(lambda:mozole(m)):
        a,b=sinir(o); d=b-a
        if b[2]<13.2 and a[2]<7.9: K['kaide'].append(o)
        elif abs(d[0]-1.95)<.02 and abs(d[1]-1.95)<.02 and abs(d[2]-14.4)<.05: K['ayak'].append((o,(a+b)/2))
        elif a[2]>=MZ+14.3 and d[0]>20 or o.name.startswith('mukarnas') or a[2]>=MZ+14.39: K['ust'].append(o)
        else: K['ic'].append(o)
    print({k:(len(v) if isinstance(v,list) else 1) for k,v in K.items()})
    def yan():
        for s in (-1,1):
            X=s*69.5
            for y in (-4,29.5,54.5,88): tower(m,X,y,rz=1)
            gallery(m,1.5,24,'y',X,-s); gallery(m,60,82.5,'y',X,-s)
        gallery(m,-64,-20,'x',-4,1); gallery(m,20,64,'x',-4,1); gallery(m,-20,20,'x',-4,1,both=True)
    for o in yeni(yan): a,b=sinir(o); K['revak'].append((o,(a+b)/2))
    box((0,85.4,.2),(129,3.2,.4),m['bej']); K['bayrak']=yeni(lambda:flag(m,80,RY)); box((72,RY,.1),(16,16,.2),m['bej']); box((-72,RY,.1),(16,13,.2),m['bej'])
    if rd: road(m)
    V=variants(m,lit); scatter(V,T,scn); wood_(T,330,(-190 if rd else -170,170,88,260),ok=free); return K
def W_yapi(T):
    m=AM(); K=ayir(m,T); P=K['plaza']; d=np.hypot(P.c[:,0]*.8,P.c[:,1]-6); hz=ziyaretci(); R=random.Random(3); Y=[]
    for i in range(30):
        x,y=(R.uniform(-50,50),R.uniform(6,78)) if i%2 else (R.uniform(-20,18),R.uniform(44,80)); Y.append((Yuru(hz[i%10],(x,y,.07),R.uniform(-pi,pi),R.uniform(.9,1.2),2.1,i=i),33.0+R.uniform(0,1.0)))
    cam=camera((0,0,0),(0,1,0),37); world(KL,radians(120),.9); sun((48,0,-38),4.2)
    def upd(t):
        w=np.clip((t-30.95-d*.017)/.45,0,1); w=w.astype('f4'); P.koy(w*w*(3-2*w))
        for o,c in K['revak']: t0=32.1+(c[1]+4)*.008+abs(c[0])*.002; zbuy(o,0,sm(t,t0,t0+.55))
        for o in K['bayrak']: o.hide_render=t<32.9
        for o in K['kaide']: zbuy(o,0,sm(t,33.7,34.45))
        for o in K['ic']: o.hide_render=t<34.4; zbuy(o,MZ,sm(t,34.4,35.1))
        for o,c in K['ayak']: t0=34.55+(c[0]+21)*.012+(c[1]-112)*.004; zbuy(o,MZ,back(t,t0,t0+.5,.6))
        k=lin(t,35.35,35.85); [indir(o,26*(1-k)**2*(1 if k<1 else 0),k>0) for o in K['ust']]
        for y,t0 in Y: y.at(t-30.8,on=t>t0)
        u=sm(t,30.8,36.3); setcam(cam,mixv((-34,-52,40),(-21,-2,21),u),mixv((-1,56,1),(-1,104,15.5),u)); return ('kisi' if 31.8<t<34.2 else None),'top'
    return upd
def W_insaat(T):
    m=AM(); K=ayir(m,T); W=m['wood']; isk=[]; y0,y1=MY; H1=MZ+17
    seg=[]
    for z in np.arange(MZ,H1+1,2.6): seg.append([(-MX-1.6,y0-1.6,z),(MX+1.6,y0-1.6,z),(MX+1.6,y1+1,z)]); seg.append([(-MX-1.6,y0-1.6,z),(-MX-1.6,y1+1,z)])
    for x in np.arange(-MX-1.6,MX+1.7,2.94): seg.append([(x,y0-1.6,MZ),(x,y0-1.6,H1)])
    for y in np.arange(y0-1.6,y1,4.5): seg.append([(-MX-1.6,y,MZ),(-MX-1.6,y,H1)])
    isk.append(tubes(seg,.13,W)); vinc=[]
    for x,y in ((-34,100),(36,128)):
        q=[[(x+a,y+b,0),(x+a,y+b,36)] for a in(-.8,.8) for b in(-.8,.8)]+[[(x-.8,y-.8,k*2),(x+.8,y-.8,k*2+2)] for k in range(18)]; isk.append(tubes(q,.12,m['steel'])); e=tubes([[(-12,0,0),(30,0,0)],[(-12,0,0),(0,0,5),(30,0,0)],[(24,0,0),(24,0,-14)]],.17,m['steel']); e.location=(x,y,36); vinc.append(e)
    cam=camera((0,0,0),(0,1,0),37); world(KL,radians(120),.9); sn=sun((48,0,-38),4.2)
    def upd(t):
        x=lin(t,43.0,44.9); [zbuy(o,MZ,sm(t,43.05,44.1)*.999+.001) for o in K['ic']]
        for o,c in K['ayak']: t0=43.0+(c[0]+21)*.014+(c[1]-112)*.004; zbuy(o,MZ,sm(t,t0,t0+.4))
        k=sm(t,43.95,44.4); [indir(o,20*(1-k),k>0) for o in K['ust']]
        for o in isk: o.hide_render=t>44.62
        for i,e in enumerate(vinc): e.hide_render=t>44.62; e.rotation_euler[2]=1.2+i*1.6+sin(t*3+i)*.9
        a=x*3*2*pi; sn.rotation_euler=(radians(50+12*sin(a)),0,radians(-38+75*sin(a))); sn.data.energy=4.2*(.62+.38*cos(a)); SC().world.node_tree.nodes['Background'].inputs[1].default_value=.9*(.66+.34*cos(a))
        u=sm(t,43,45.05); setcam(cam,mixv((-40,24,13),(-33,20,12),u),mixv((0,118,15),(0,118,16),u),32); return 'y%d'%min(1953,1944+int(x*9.99)),'top'
    return upd
def W_tas(T):
    nn=yeni(lambda:shots.k_tas()); lah=[o for o in nn if o.type=='MESH' and o.data.materials and o.data.materials[0].name.startswith('lah')]; tas=[o for o in lah if o.name.startswith('lahit')][0]; cam=SC().camera
    ins=[o for o in nn if o.instance_type=='COLLECTION' and o.instance_collection.name.startswith('human')]
    W=m_=AM()['steel']; a,b=sinir(tas); hal=tubes([[(x,a[1]-.04,a[2]),(x,a[1]-.04,b[2]+.03),(x,b[1]+.04,b[2]+.03),(x,b[1]+.04,a[2])] for x in (-1.5,1.5)]+[[(x,(a[1]+b[1])/2,b[2]),(0,(a[1]+b[1])/2,b[2]+3.2)] for x in (-1.5,1.5)]+[[(0,(a[1]+b[1])/2,b[2]+3.2),(0,(a[1]+b[1])/2,30)]],.045,W)
    def upd(t):
        z=7.2*(1-sm(t,36.3,38.55)); tas.location.z=z; hal.location.z=z+9*sm(t,38.85,39.55)**2
        u=sm(t,36.3,39.55); setcam(cam,mixv((-3.4,-10.5,7.2),(-2.0,-3.5,5.4),u),mixv((.2,22,6.6),(.1,22,4.6),u)); return ('ton' if t>36.8 else None),'top'
    return upd
IL=['EDİRNE','İZMİR','KONYA','ANKARA','SİVAS','TRABZON','VAN','HATAY','KARS']
def W_toprak(T):
    m=AM(); W=marble('dkm',(.20,.17,.145),(.34,.29,.24),1.2,.3); rm=marble('krm',(.17,.032,.026),(.32,.14,.11),1.3,.2); R=random.Random(4); V=[]
    box((0,4,-.2),(40,20,.4),marble('zem2',(.06,.05,.045),(.13,.11,.09),.8,.12)); box((0,7,4),(40,.6,9),marble('dkw',(.40,.35,.28),(.50,.45,.37),.7,.35)); tubes([[(-20,6.69,.9+q*1.5),(20,6.69,.9+q*1.5)] for q in range(1,6)],.02,mat('drz2',(.12,.10,.08),.9))
    for i in range(-5,6): box((i*3.3+1.65,6.6,4),(.7,.5,8.4),rm)
    box((0,4.9,.45),(38,2.6,.9),W,bevel=.04); box((0,2.9,.22),(38,1.5,.44),rm,bevel=.03)
    pr=[(0,0),(.30,0),(.33,.05),(.20,.13),(.17,.2),(.34,.42),(.45,.72),(.43,.95),(.30,1.10),(.28,1.18),(.40,1.27),(.38,1.27),(.24,1.17),(.24,1.05),(0,1.05)]
    so=m['soil']
    for i in range(9):
        x=(i-4)*1.65; lathe(pr,m['gold'],n=48,c=(x,4.6,.9)); tubes([[(x+.44*cos(a*pi/20),4.6+.44*sin(a*pi/20),.9+z) for a in range(41)] for z in (.66,.80)],.018,m['brz'])
        box((x,3.58,.66),(1.18,.05,.26),m['brz'],bevel=.01); yazi(IL[i],(x,3.54,.66),.17,m['gold'])
        k=ball_((0,0,0),(.37,.37,.17),so); k.location=(x,4.6,2.02)
        pt=[]
        for j in range(26):
            bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=R.uniform(.022,.06)); me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(so); o=bpy.data.objects.new('t',me); SC().collection.objects.link(o); pt.append((o,R.uniform(-.14,.14),R.uniform(-.14,.14),R.uniform(0,.55)))
        V.append((x,k,pt,39.75+i*.27))
    for x in (-6,-2,2,6): lamp((x,.6,5.2),620,(1,.78,.52),.5)
    lamp((0,-3.5,3.5),520,(1,.85,.68),1.5); world(KL,0,.05); cam=camera((0,0,0),(0,1,0),44)
    def upd(t):
        for x,k,pt,t0 in V:
            q=sm(t,t0+.25,t0+.95); k.hide_render=q<=0; k.scale=(max(.01,q),)*2+(max(.01,q),); k.location.z=1.98+.10*q
            for o,dx,dy,d in pt: u=(t-t0-d)/.42; o.hide_render=not 0<u<1; o.location=(x+dx,4.6+dy,4.6-2.5*u*u) 
        u=(t-39.55)/3.45; u=u*.8+.2*sm(u,0,1); setcam(cam,mixv((-5.6,-3.4,2.9),(2.4,-4.4,3.1),u),mixv((-3.9,4.6,1.75),(1.6,4.6,1.75),u)); return None,None
    return upd
def W_veda(T):
    m=AM(); K=ayir(m,T,scn=300); L=resmi(); R=random.Random(12)
    for r in range(17):
        for c in range(26):
            s=-1 if c<13 else 1; x=s*(4.6+(c%13)*1.75)+R.uniform(-.25,.25); y=42+r*2.35+R.uniform(-.3,.3)
            if R.random()<.05: continue
            k=L[R.randrange(6)]; k.put((x,y,.07),1.95*(.94 if k.sexf else 1)*R.uniform(.97,1.03),pi+R.uniform(-.1,.1),'saygi')
    Y=[Yuru(L[i%6],((-1.6,1.6)[i%2]+0,36+3.2*(i//2),.07),pi,.8,1.95,'walk',i//2) for i in range(12)]
    # çelenk taşıyan iki sıra + düşen yapraklar
    yp=mat('yaprak',(.55,.22,.04),.8); Lf=[]
    for i in range(60):
        o=mesh('yp',[(-.09,0,0),(0,-.05,.02),(.11,0,0),(0,.05,.02)],[(0,1,2,3)],yp); Lf.append((o,R.uniform(-14,14),R.uniform(32,70),R.uniform(0,12),R.uniform(.7,1.2),R.random()*6))
    cam=camera((0,0,0),(0,1,0),32); world(KL,radians(120),.75,.75); sun((64,0,-62),3.4,(1,.80,.58),2)
    def upd(t):
        for y in Y: y.at(t-45.05)
        for o,x,y,z,v,p in Lf: q=(z-v*(t-45)*1.4)%12; o.location=(x+.8*sin(t*1.3+p),y+.3*cos(t+p),q+.1); o.rotation_euler=(t*2+p,t*1.4,p)
        u=sm(t,45.05,49.6); setcam(cam,mixv((-2.6,28,3.4),(-1.2,33,6.8),u),mixv((0,100,10.5),(0,104,14.5),u)); return ('kasim' if t>47.2 else None),'top'
    return upd
def W_final(T):
    m=AM(); K=ayir(m,T,rd=True,lit=.35); hz=ziyaretci(); R=random.Random(5)
    for i in range(8): lamp((-17.8+i*35.6/7,114.2,9),1500,(1,.55,.22),.4)
    for s in (-1,1):
        for y in (12,40,70): lamp((s*63,y,2),350,(1,.55,.22),.4)
    for x in (-50,-30,-10,10,30,50): lamp((x,-4,3),260,(1,.55,.22),.4)
    Y=[Yuru(hz[i%10],(R.uniform(-56,56),R.uniform(6,78),.07),R.choice((pi,pi,0,pi/2,-pi/2))+R.uniform(-.4,.4),R.uniform(.9,1.25),2.1,i=i) for i in range(34)]
    crowd([(R.uniform(-50,50),R.uniform(6,78)) for _ in range(18)],2.1,poses=('stand','talk','photo'),H=hz)
    cam=camera((0,0,0),(0,1,0),36); world('belfast_sunset_puresky',radians(200),.45,1.5); sun((70,0,-52),3.2,(1,.58,.28),2)
    def upd(t):
        for y in Y: y.at(t-49.6)
        u=sm(t,49.3,57.8); setcam(cam,mixv((-13,34,9),(-50,-86,54),u),mixv((0,112,16.5),(4,87,12),u),36+2*u); return None,None
    return upd
def fast():
    s=SC(); s.cycles.denoising_quality='FAST'; s.cycles.denoising_prefilter='FAST'; s.cycles.denoising_input_passes='RGB_ALBEDO'
if __name__=='__main__':
    sh,pct,spp,fps,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]; a,b=CUTS[sh]; os.makedirs(out,exist_ok=True)
    N=list(range(math.ceil(a*fps-1e-6),math.ceil(b*fps-1e-6)))
    if len(sys.argv)>6: N=[round(float(x)*fps) for x in sys.argv[6].split(',')]
    N=[f for f in N if len(sys.argv)>6 or not os.path.exists(f'{out}/{f:05d}.json')]
    if os.environ.get('PAR'): i,n=map(int,os.environ['PAR'].split('/')); N=[f for f in N if f%n==i]
    if not N: sys.exit()
    reset(); T=trees(); t0=time.time(); upd=globals()['W_'+sh](T); s=SC(); s.render.use_persistent_data=True; print('KUR',sh,round(time.time()-t0,1),flush=True)
    for f in N:
        p=f'{out}/{f:05d}'; t=f/fps; tt=time.time(); lab,pos=upd(t)
        os.environ.get('FAST') and fast(); render(p+'.png',pct,spp,EXPO.get(sh,0)); json.dump([lab,pos],open(p+'.json','w')); print('KARE',sh,f,round(time.time()-tt,1),flush=True)
