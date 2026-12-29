"""anim.py SAHNE pct spp fps outdir [baslangic bitis | t1,t2,...]"""
import sys,json,time
import shots; from shots import *
import city
from bpy_extras.object_utils import world_to_camera_view as w2c
SC=lambda: bpy.context.scene
CUTS=dict(open=(0,8.9),build=(8.9,13.75),old=(13.75,19.85),terr=(19.85,23.2),rest=(23.2,33.9),empt=(33.9,38.2),demo=(38.2,42.75),elev=(42.75,48.7),final=(48.7,56.6))
cl=lambda x:max(0,min(1,x)); lin=lambda t,a,b:cl((t-a)/(b-a))
sm=lambda t,a,b:(lambda x:x*x*(3-2*x))(lin(t,a,b)); mixv=lambda a,b,k:tuple(p+(q-p)*k for p,q in zip(a,b))
def back(t,a,b,s=1.5):
    x=lin(t,a,b)-1; return 1+(s+1)*x**3+s*x*x if x>-1 else 0
def top(): return [o for o in SC().collection.objects if o.parent is None]
def wrap(new,pivot=(0,0,0),name='G'):
    e=bpy.data.objects.new(name,None); SC().collection.objects.link(e); e.location=pivot; I=Matrix.Translation(-Vector(pivot))
    for o in new: o.parent=e; o.matrix_parent_inverse=I
    e['p']=pivot; return e
def grp(fn,pivot=(0,0,0),name='G'):
    b=set(o.name for o in SC().collection.objects); fn(); return wrap([o for o in SC().collection.objects if o.name not in b and o.parent is None],pivot,name)
def vis(e,on):
    e.hide_render=not on
    for c in e.children: vis(c,on)
def scl(e,k): vis(e,k>.004); e.scale=(max(k,.004),)*3
def mv(e,dx=0,dy=0,dz=0): p=e['p']; e.location=(p[0]+dx,p[1]+dy,p[2]+dz)
SHP=[(.1,.12,.25),(.2,.16,.12),(.12,.12,.14)]; HA=[(.05,.03,.02),(.25,.12,.05),(.4,.25,.1)]
class Walker:
    def __init__(s,x,y,v,i,h=2.7,z=.18):
        kw=dict(shirt=SHC[i%7],pants=SHP[i%3],hair=HA[i%3],long=i%2==1); s.c=[]
        for p in ('walk','stand','walkB'): e=person((0,0,-500),h,0,p,**kw); s.c.append(e.instance_collection); s.e=e if p=='walk' else s.e; (p!='walk') and bpy.data.objects.remove(e)
        s.x,s.y,s.v,s.i,s.z,s.on=x,y,v,i,z,True
    def at(s,t,rng=34):
        x=(s.x+s.v*t+rng)%(2*rng)-rng; k=int(t*7+s.i*1.3)%4; s.e.instance_collection=s.c[[0,1,2,1][k]]; s.e.location=(x,s.y,s.z+(.07 if k%2 else 0)); s.e.rotation_euler[2]=pi/2 if s.v>0 else -pi/2; s.e.hide_render=not s.on
def puffs(n,pos,seed=1):
    M1=mat('dust',(.50,.39,.28),1,alpha=.5); R=random.Random(seed); L=[]
    for i in range(n):
        c=newcol('pf'); 
        for k in range(9): ball((R.uniform(-1.1,1.1),R.uniform(-.7,.7),R.uniform(-.3,.7)),R.uniform(.22,.62),M1,c)
        p=pos(R,i); L.append((inst(c,p,R.random()*6),p,R.uniform(1.4,2.9),R.random()*.5,R.uniform(1,3.2)))
    return L
def puff_at(L,t,t0,dur=1.5):
    for e,p,s,d,up in L:
        x=(t-t0-d)/dur; on=0<x<1; e.hide_render=not on
        if on: k=s*min(1,x*5)*(1-x)**.6; e.scale=(k,)*3; e.location=(p[0]*(1+.10*x),p[1],p[2]+up*x*1.6)
class Cars:
    def __init__(s,m):
        TX=car(m,(.95,.55,.02),True); cs=[TX,car(m,(.75,.75,.76)),car(m,(.55,.04,.03)),TX,car(m,(.04,.13,.36))]; s.L=[]
        for i,(x,y) in enumerate([(-34,6.2),(-15,6.2),(3,6.2),(24,6.2),(-29,10.8),(-6,10.8),(11,10.8),(33,10.8)]): s.L.append((inst(cs[i%5],(x,y,.08),0 if y<8 else pi),x,y,i))
    def at(s,t,keep=1.):
        for e,x,y,i in s.L: v=7 if y<8 else -6; e.location.x=(x+v*t+44)%88-44; e.hide_render=(i+.5)/8>keep
def nostreetcars(m):
    a=shots.car; b=set(o.name for o in SC().collection.objects); street(m)
    for o in list(SC().collection.objects):
        if o.name not in b and o.instance_type=='COLLECTION' and o.instance_collection.name.startswith('car'): bpy.data.objects.remove(o)
SKY=None
def setsky(k): bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=k

# ------------------------------------------------------------------ sahneler
def W_open(T):
    m=M(); terrain(m,flat=9); V=variants(m); city.FLAT=9; scatter_city(V,T,6,rmin=46,n=430,y0=45)
    B=[(apartment(m,10,9,12,(.62,.42,.24),False,31),(8.5,30,-11),5.75),(apartment(m,9,9,15,(.50,.20,.12),False,32),(20,27,-13),6.15),(apartment(m,10,9,10,(.30,.42,.45),False,33),(-2.5,42,-14),5.45),(apartment(m,9,9,13,(.66,.60,.50),False,34),(-13,45,-14),6.5)]
    B=[(inst(c,p),p,t) for c,p,t in B]; s=T[1][1]; inst(T[1][0],(-14.5,6,hill(-14.5,6)-.2),1,s*1.5)
    kw=dict(shirt=(.80,.16,.08),pants=(.08,.12,.25)); P={}
    for p in ('walk','stand','walkB','shade'): e=person((0,0,-500),5.2,0,p,**kw); P[p]=e.instance_collection; last=e
    me=last; D=puffs(44,lambda R,i:(B[i%4][1][0]+R.uniform(-6,6),B[i%4][1][1]-7,hill(B[i%4][1][0],B[i%4][1][1]-7)+1),2)
    cam=camera((0,0,0),(0,1,0),36); world('kloofendal_48d_partly_cloudy_puresky',radians(200),1.0); sun((50,0,-28),4.2)
    def upd(t):
        for e,p,t0 in B: k=back(t,t0,t0+.9,.9); mv_z=-42*(1-k); e.location=(p[0],p[1],p[2]+mv_z); e.hide_render=t<t0
        for i,(e,p,sz,d,up) in enumerate(D): puff_at([(e,p,sz,0,up)],t,B[i%4][2]-.05+d*.4,1.2)
        x=-12.5+8.9*sm(t,-.8,3.5); wk=t<3.45; k=int(t*6)%4
        me.instance_collection=P[['walk','stand','walkB','stand'][k]] if wk else P['shade' if t<7.4 else 'stand']; me.location=(x,2.0,hill(x,2.0)+.05+(.1 if wk and k%2 else 0)+(.28*abs(sin((t-5.7)*9)) if 5.7<t<6.4 else 0))
        me.rotation_euler[2]=pi/2 if wk else 2.1+(.35-2.1)*sm(t,7.3,7.75)
        u=sm(t,0,8.9); setcam(cam,mixv((-6.5,-29,8.5),(-1.5,-36,11),u),mixv((-3,10,5.6),(3.0,10,7.4),u))
        return None,None
    return upd
def setcam(c,loc,look,lens=None):
    c.location=loc; c.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if lens: c.data.lens=lens
def W_build(T):
    m=M(); city.FLAT=38; base(m,T,seed=4,rmin=58); foundation(m,C)
    mat('rebar',(.23,.10,.05),.7,.5); mat('form',(.55,.13,.05),.6)
    HY=(.95,.6,.02); HW=(.9,.9,.88); OR=(.9,.25,.03); NV=(.07,.11,.22); tp=27.5
    def plat():
        for z,w in ((tp-1.2,10.6),(tp-4.0,9.6)):
            box((C[0],C[1],z),(w,w,.18),m['wood']); r=[[(C[0]+a*w/2,C[1]+b*w/2,z+dz) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))] for dz in (.6,1.15)]
            for i in range(9):
                t=-w/2+w*i/8
                for a in ((t,-w/2),(t,w/2),(-w/2,t),(w/2,t)): r.append([(C[0]+a[0],C[1]+a[1],z-(2.9 if z>tp-2 and i%2==0 else 0)),(C[0]+a[0],C[1]+a[1],z+1.15)])
            tubes(r,.055,m['yellow'])
        box((C[0],C[1],tp-.1),(7.5,7.5,1.5),mat('form')); R=random.Random(1); rb=[]
        for i in range(15):
            for s in (-1,1):
                t=-3.1+6.2*i/14; rb+=[[(C[0]+t,C[1]+s*3.1,tp),(C[0]+t,C[1]+s*3.1,tp+2.6+R.uniform(-.4,.4))],[(C[0]+s*3.1,C[1]+t,tp),(C[0]+s*3.1,C[1]+t,tp+2.6+R.uniform(-.4,.4))]]
        tubes(rb,.05,mat('rebar'))
        person((-3.4,.9,tp-1.1),2.3,.5,'wave',OR,NV,helmet=HY); person((2.8,.9,tp-1.1),2.3,-.6,'carry',OR,NV,helmet=HY); person((-1.8,.5,tp-3.9),2.2,1.6,'walk',OR,NV,helmet=HY)
    PL=grp(plat); crane(m,-13,14,54,0,1.6) if False else None
    CR=(-13,14); MA=grp(lambda:crane(m,CR[0],CR[1],54,0,27),(CR[0],CR[1],0))
    for k in range(3):
        z=.1+k*3.1; box((24,24,z+2.9),(26 if k<2 else 17,22,.4),m['rawconc'])
        for i in range(6):
            for j in range(4):
                if k==2 and i>3: continue
                box((12+i*4.8,14.5+j*6.3,z+1.4),(.6,.6,3.0),m['rawconc'])
    tubes([[(12+i*4.8+dx,14.5+j*6.3+dy,9),(12+i*4.8+dx,14.5+j*6.3+dy,11.6)] for i in range(4) for j in range(4) for dx in (-.2,.2) for dy in (-.2,.2)],.045,mat('rebar'))
    person((8.8,1.6,.1),3,-1.0,'point',(.75,.78,.8),(.16,.14,.12),helmet=HW); person((11.4,1.9,.1),3,.7,'stand',(.10,.22,.42),(.18,.17,.16),helmet=HW); person((-9.2,1.4,.1),3,1.3,'carry',OR,NV,helmet=HY); box((-7.9,1.3,2.0),(3,.3,.14),m['wood'])
    for i in range(5): box((14.6,3.5,.3+i*.32),(4.2,.5,.26),m['wood'],rz=.05*(i%2))
    for x in (-6,6.2,17): lathe([(.42,.05),(.4,.1),(.08,1.1),(0,1.1)],mat('cone',(.9,.18,.02),.5),n=20,c=(x,.7,0)); lathe([(.31,.4),(.24,.62)],m['white'],n=20,c=(x,.7,.02))
    cam=camera((0,0,0),(0,1,0),36); world('kloofendal_48d_partly_cloudy_puresky',radians(200),1.0); sun((48,0,-34),4.2); old=[]
    def upd(t):
        for o in old: bpy.data.objects.remove(o)
        old.clear(); k=sm(t,9.0,12.7); h=2.5+41*k; b=set(o.name for o in SC().collection.objects)
        shaft(m,h,C,raw=True); old.extend(o for o in SC().collection.objects if o.name not in b)
        mv(PL,dz=h-tp); MA.rotation_euler[2]=radians(-60+75*sm(t,8.9,13.75))
        u=sm(t,9.0,13.2); setcam(cam,mixv((6,-50,10),(12,-92,34),u),mixv((1.5,6,5),(3.5,6,28),u))
        return (f'{round(125*sm(t,9.4,12.9))} METRE' if t>9.4 else None),(C[0]+15.5,C[1],h-2)
    return upd
def W_big(T):
    m=M(); big(T); terrain(m); V=variants(m); scatter_city(V,T,1,rmin=76,n=380); forest(T,60,2,(-75,75,72,108)); forest(T,8,3,(-58,-42,24,60)); forest(T,8,4,(46,60,24,60)); nostreetcars(m)
    X,Y=CF; cc=(X,Y,0); shaft(m,c=CF,z0=-7)
    OM=grp(lambda:(oldmall(m),inst(T[0][0],(-24,16.5,.1),1,T[0][1]),inst(T[0][0],(20,16.6,.1),3,T[0][1]*.9)))
    def nm():
        lathe([(0,.13),(19,.13),(19,-.5)],m['pave'],n=72,c=(0,32,0),smooth=False); newmall(m)
    NM=grp(nm)
    def sk():
        for k in range(3):
            z=.1+k*3.3; box((0,35.5,z+3.1),(54 if k<2 else 38,25,.4),m['rawconc'])
            for i in range(10):
                for j in range(4):
                    if k==2 and not 1<i<8: continue
                    box((-25.5+i*5.66,24+j*7.6,z+1.5),(.6,.6,3.1),m['rawconc'])
        for i,x in enumerate((-20,-7,6,21)): person((x,18.6,.1),2.7,.5*i,['carry','point','stand','carry'][i],(.9,.25,.03),(.07,.11,.22),helmet=(.95,.6,.02))
    SK=grp(sk)
    # kapsül parçaları: tam (FC), kesit (CC)
    FC=grp(lambda:capsule(m,CF)); CC=grp(lambda:capsule(m,CF,cut=True))
    # kesit kapsülü üst/alt ayır (alt = teras ve altı)
    lowp=[];hi=[]
    def zmin(o):
        P=[c.co for c in o.data.vertices] if o.type=='MESH' else [p.co for s in o.data.splines for p in s.points]; return min(p[2] for p in P)
    for o in list(CC.children): (lowp if zmin(o)<49.69 or (o.type=='CURVE' and zmin(o)<50.1) else hi).append(o)
    bowl=[o for o in hi if zmin(o)<50]; dome=[o for o in hi if o not in bowl]
    LO=wrap(lowp,cc,'LO'); BO=wrap(bowl,cc,'BO'); DO=wrap(dome,(X,Y,53.6),'DO')
    # restoran
    marks=[]; shots.HOOK=lambda k,i: marks.append((k,i,set(o.name for o in SC().collection.objects)))
    b0=set(o.name for o in SC().collection.objects); cafe(m,CF,53.72); shots.HOOK=lambda *a:None
    seq=marks+[('end',0,set(o.name for o in SC().collection.objects))]; ring=[o for o in SC().collection.objects if o.name in seq[0][2]-b0]
    n0=set(o.name for o in SC().collection.objects)
    for i in range(22):
        if i%2: continue
        a0,a1=2*pi*i/22,2*pi*(i+1)/22; P=[(X+q*cos(a0+(a1-a0)*k/6),Y+q*sin(a0+(a1-a0)*k/6),54.012) for q in (4.32,8.0) for k in range(7)]; mesh('dl',P,[(k+7,k+8,k+1,k) for k in range(6)],mat('ringd',(.26,.115,.045),.35))
    ring+=[o for o in SC().collection.objects if o.name not in n0]
    RI=wrap(ring,(X,Y,53.72),'RI'); TB=[]; CO=None
    for (k,i,s0),(_,_,s1) in zip(seq,seq[1:]):
        L=[o for o in SC().collection.objects if o.name in s1-s0]
        if k=='table': a=2*pi*i/11-pi/2+pi/11; e=wrap(L,(X+6.75*cos(a),Y+6.75*sin(a),53.72),'TB'); TB.append(e)
        else: CO=wrap(L,(X,Y,53.72),'CO')
    GD=mat('goldcloth',(1,.62,.06),.45)
    for c in TB[0].children:
        if c.type=='MESH' and c.data.materials and c.data.materials[0].name.startswith('cloth'): c.data.materials[0]=GD
    for e in TB: e.parent=RI; e.matrix_parent_inverse=Matrix.Translation((-X,-Y,-53.72))
    ppl=[[c for c in e.children if c.instance_collection and c.instance_collection.name.startswith('person')] for e in TB]; pz={c.name:c.location.z for L in ppl for c in L}
    WA=person((X+.1,Y-3.1,54.0),1.85,.9,'carry',(.9,.9,.9),(.05,.05,.06)); lamp((X,Y-4.5,59),260,(1,.82,.6),1.2); 
    TP=[person((X+5.9*cos(a),Y+5.9*sin(a),49.78),1.75,a+pi/2,p,SHC[i%7],SHP[i%3],HA[i%3],long=i%2==1) for i,(a,p) in enumerate([(-2.55,'point'),(-2.2,'shade'),(-1.85,'photo'),(-1.45,'point'),(-1.1,'stand'),(-.75,'shade'),(-.4,'photo')])]
    tz=[e.location.copy() for e in TP]; lamp((X,Y-9,51.3),160,(1,.9,.75),1)
    # asansörler
    def cab(sx):
        def f():
            cx=X+sx*.62; yy=Y-3.05; box((cx,yy+.25,1.05),(1.02,.1,2.1),mat('cabl',(1,.72,.36),.4,emit=3.5)); g=mat('cabf',(.9,.62,.15),.3,.6)
            for z in (0,2.12): box((cx,yy,z),(1.1,.72,.12),g)
            for q in (-.5,.5): box((cx+q,yy-.3,1.05),(.07,.07,2.1),g)
            person((cx,yy-.05,.06),1.7,.2*sx,'wave' if sx>0 else 'stand',SHC[1 if sx>0 else 2],SHP[0],long=sx<0)
        return grp(f)
    CB=[cab(-1),cab(1)]
    # rakip AVM'ler
    RV=[]
    for i,(x,y,w,h,col) in enumerate([(-34,92,24,17,(.05,.30,.55)),(-6,112,24,21,(.45,.10,.30)),(37,96,22,18,(.05,.42,.35))]):
        def f(x=x,y=y,w=w,h=h,col=col):
            z=hill(x,y); g=mat(f'rv{i}',col,.12); box((x,y,z+h/2),(w,12,h),g,bevel=.6); tubes([[(x-w/2,y-6.05,z+k*2.2),(x+w/2,y-6.05,z+k*2.2)] for k in range(1,int(h/2.2)+1)]+[[(x+k*2-w/2,y-6.05,z),(x+k*2-w/2,y-6.05,z+h)] for k in range(1,int(w/2))],.09,m['white']); box((x,y-6.3,z+h-3),(w*.6,.4,3.4),mat(f'rs{i}',[(1,.8,.2),(1,.95,.9),(1,.5,.15)][i],.4,emit=2.5))
        RV.append(grp(f,(x,y,hill(x,y))))
    W=[Walker(x,y,v,i) for i,(x,y,v) in enumerate([(-12,16.2,2),(-5,16,-2.2),(1,15.6,2.4),(8,15.3,-2),(14,15.8,1.9),(-18,15.4,2.3),(-9,1.2,2.2),(6,1.1,-2.1),(20,1.3,2),(-24,1.2,-2.3)])]; CA=Cars(m)
    per=lambda R,i:(R.uniform(-31,31),20.5 if i%3 else 34,.5) ; D1=puffs(80,per,3); D2=puffs(55,lambda R,i:(R.uniform(-30,30),18.5+abs(R.uniform(-1,1))*8,.5),4)
    cam=camera((0,0,0),(0,1,0),36); world('kloofendal_48d_partly_cloudy_puresky',radians(200),1.0); SU=sun((48,0,-34),4.2)
    allg=dict(SK=SK,OM=OM,NM=NM,FC=FC,LO=LO,BO=BO,DO=DO,RI=RI,CO=CO)
    def show(**k):
        for n,e in allg.items(): vis(e,bool(k.get(n)))
        for e in CB: vis(e,bool(k.get('CB')))
        for e in RV: vis(e,bool(k.get('RV')))
        WA.hide_render=not k.get('WA'); 
        for e in TP: e.hide_render=not k.get('TP')
        for L in (D1,D2):
            for q in L: q[0].hide_render=True
    def upd(t,shot):
        lab=None; pos=None; SU.data.energy=4.2; SU.rotation_euler=[radians(a) for a in (48,0,-34)]; setsky(1.0); CA.at(t)
        for w in W: w.on=True; w.at(t)
        if shot=='old':
            show(OM=t>15.9,SK=t<17.2); k=back(t,16.0,17.7,.6); mv(OM,dz=-17*(1-k)); puff_at(D1,t,16.0,1.5)
            u=sm(t,13.75,19.85); setcam(cam,mixv((2,-78,50),(8,-88,40),u),mixv((6,34,30),(0,30,24),u))
            if t>17.1: lab="ANKARA’NIN İLK AVM’Sİ"; pos='top'
        elif shot=='terr':
            show(OM=1,LO=1,TP=1); mv(LO,dz=26*(1-back(t,20.0,21.0,.5)))
            for i,e in enumerate(TP): e.location=tz[i]; scl(e,1.75*back(t,21.35+i*.13,21.75+i*.13,2))
            u=sm(t,20.6,23.0); setcam(cam,mixv((X-22,Y-74,74),(X-2,Y-34,60),u),mixv((X-5,Y-10,34),(X,Y,48.6),u),35)
        elif shot=='rest':
            show(OM=1,LO=1,BO=1,DO=1,RI=1,CO=1,WA=1,TP=1); 
            for i,e in enumerate(TP): e.scale=(1.75,)*3; e.location=tz[i]
            mv(BO,dz=24*(1-back(t,23.3,24.2,.5))); scl(RI,back(t,24.2,24.8,1.2)); scl(CO,back(t,24.35,24.9,1.2)); scl(WA,1.85*back(t,24.9,25.3,1.5)); scl(DO,back(t,25.75,26.5,.9))
            for i,e in enumerate(TB): scl(e,back(t,24.75+i*.085,25.15+i*.085,1.7))
            a=2*pi*(lambda x:x*x/(.9) if x<.45 else x-.225)(cl((t-30.0)/4.0)*1.0)/.775; RI.rotation_euler[2]=a
            for j,L in enumerate(ppl):
                for q,c in enumerate(L): h=max(0,sin((t*2.6+j*.37+q*.5)*pi)) if 26.9<t<29.6 else 0; c.location.z=pz[c.name]+.38*h
            u=sm(t,23.2,26.6); w=sm(t,26.6,33.9); setcam(cam,mixv(mixv((X-2,Y-34,60),(X+5,Y-31,72),u),(X-4,Y-29,71),w),mixv((X,Y,48.6),(X,Y+1,50.5+.6*w),u),35-2*u)
            if t>32.0: lab='SAATTE 1 TUR'; pos='top'
        elif shot=='empt':
            show(OM=1,FC=1,RV=t>34.9); keep=1-sm(t,35.8,37.8); CA.at(t,keep)
            for w in W: w.on=(w.i+.5)/10<keep
            for i,e in enumerate(RV): scl(e,back(t,35.05+i*.42,35.75+i*.42,1.2))
            ph=(t-33.9)*1.0; th=(ph*150)%360; d=max(0,cos(radians(th))) if t<37.2 else 1; kd=.35+.65*(.5+.5*cos(2*pi*ph/1.1)) if t<37.2 else .8; SU.data.energy=4.2*kd; SU.rotation_euler=[radians(48+14*(1-kd)),0,radians(-34+60*sin(2*pi*ph/1.1))] if t<37.2 else [radians(55),0,radians(-34)]; setsky(.3+.7*kd)
            u=sm(t,33.9,38.2); setcam(cam,mixv((4,-84,44),(-6,-66,34),u),mixv((0,34,26),(-3,34,21),u))
        elif shot=='demo':
            dn=lin(t,38.75,39.75); show(OM=dn<1,NM=t>40.8,FC=1); j=.25*sin(t*70)*(1 if 38.6<t<39.75 else 0); mv(OM,j,0,-17*dn*dn); puff_at(D1,t,38.7,1.7); puff_at(D2,t,40.8,1.3)
            CA.at(t,.3); k=back(t,40.85,42.1,.5); mv(NM,dz=-18*(1-k))
            for w in W: w.on=w.i<4
            u=sm(t,38.2,42.75); setcam(cam,mixv((-6,-66,34),(-9,-86,45),u),mixv((-3,34,21),(2.5,30,23),u),36)
        elif shot=='elev':
            show(NM=1,FC=1,CB=1,TP=1); 
            for i,e in enumerate(TP): e.scale=(1.75,)*3; e.location=tz[i]+Vector((0,0,.12*max(0,sin((t*1.7+i*.4)*pi)) if t>46 else 0))
            z=13.6+25.5*sm(t,42.8,46.4); 
            for q,e in enumerate(CB): zz=z if q==0 else max(13.6,z-4.5+0*t); f=(zz/43.5); e.location=(0,-(8-2*min(1,f))/2*(1-.312)+3.05-.1,zz)
            u=sm(t,45.7,46.9); w=sm(t,46.6,48.7); setcam(cam,mixv((X-9,Y-27,z+5),(X-8+5*w,Y-20,53.2),u),mixv((X,Y,z+1.2),(X,Y-3,50.9),u),35)
        return lab,pos
    return upd
def W_final(T):
    m=M(); big(T); terrain(m,hole=(-19.8,19.8,-10.6,-1.2)); V=variants(m,.3); scatter_city(V,T,1,rmin=76,n=380); forest(T,70,2,(-75,75,68,108)); forest(T,12,3,(-62,-40,30,66)); forest(T,12,4,(44,66,30,66))
    lathe([(0,.13),(19,.13),(19,-.5)],m['pave'],n=72,c=(0,32,0),smooth=False); nostreetcars(m); parking(m); newmall(m); X,Y=CF
    for x in (-27,-21,22,28): inst(T[0][0],(x,16.8,.1),x,T[0][1]*.8)
    shaft(m,c=CF,z0=5); capsule(m,CF,night=True)
    for a in (0,1,2,3): q=a*pi/2+.78; lamp((X+5.6*cos(q),Y+5.6*sin(q),13.4),1300,(1,.40,.12),.4)
    lc=load('street_lamp_01'); a,b=bounds(lc)
    for x in (-30,-12,12,30): inst(lc,(x,1.4,.1),0,6/(b.z-a.z)); lamp((x,1.2,5.4),220,(1,.66,.32),.25)
    for x in (-5,5): lamp((x,17,3.2),260,(1,.7,.4),.4)
    for i,(a,p) in enumerate([(-2.55,'point'),(-2.2,'shade'),(-1.85,'photo'),(-1.45,'point'),(-1.1,'stand'),(-.75,'shade')]): person((X+5.9*cos(a),Y+5.9*sin(a),49.78),1.75,a+pi/2,p,SHC[i%7],SHP[i%3],HA[i%3],long=i%2==1)
    walkers([(-7,1.2,'photo',2.9),(-9.5,1.3,'point',3.3)]); W=[Walker(x,y,v,i+2) for i,(x,y,v) in enumerate([(3,1.2,2),(9,1.4,2.2),(20,1.1,-2),(-19,1.3,2.1),(-3,15.5,1.8),(4,15.9,-2),(12,15.4,-1.8),(-14,15.8,2.1)])]; CA=Cars(m)
    cam=camera((0,0,0),(0,1,0),35); world('belfast_sunset_puresky',radians(200),.42,1.5); sun((72,0,-52),3.4,(1,.55,.24),2)
    def upd(t):
        CA.at(t); [w.at(t) for w in W]; u=sm(t,48.2,51.6); w=sm(t,51.0,56.6); setcam(cam,mixv(mixv((X-16,Y-62,58),(-7,-66,40),u),(-4.5,-49,32.5),w),mixv(mixv((X-1,Y,42),(3,30,25),u),(3,30,24.3),w),31); return None,None
    return upd
def fast():
    s=SC(); s.cycles.denoising_quality='FAST'; s.cycles.denoising_prefilter='FAST'; s.cycles.denoising_input_passes='RGB_ALBEDO'
EXPO=dict(open=0,build=0,final=.1)
if __name__=='__main__':
    sh,pct,spp,fps,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]; a,b=CUTS[sh]; import os; os.makedirs(out,exist_ok=True)
    N=range(math.ceil(a*fps-1e-6),math.ceil(b*fps-1e-6)); 
    if len(sys.argv)>6: N=[round(float(x)*fps) for x in sys.argv[6].split(',')]
    big_=sh in ('old','terr','rest','empt','demo','elev'); reset(); T=trees(); t0=time.time(); upd=(W_big if big_ else globals()['W_'+sh])(T); s=SC(); s.render.use_persistent_data=True; print('KUR',round(time.time()-t0,1),flush=True)
    for f in N:
        p=f'{out}/{f:05d}'
        if os.path.exists(p+'.png') and len(sys.argv)<7: continue
        t=f/fps; tt=time.time(); lab,pos=upd(t,sh) if big_ else upd(t)
        if pos and pos!='top': bpy.context.view_layer.update(); q=w2c(s,s.camera,Vector(pos)); pos=[q.x,1-q.y]
        os.environ.get('FAST') and fast(); render(p+'.png',pct,spp,EXPO.get(sh,0)); json.dump([lab,pos],open(p+'.json','w')); print('KARE',sh,f,round(time.time()-tt,1),flush=True)
