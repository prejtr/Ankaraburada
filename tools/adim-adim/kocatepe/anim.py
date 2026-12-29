"""Kocatepe hareketli sahneler. python anim.py SAHNE pct spp fps outdir [t1,t2,...]"""
import sys,json,time
from yard import *
import ic,desen,model
from humans import Yuru,halk,kazi,Human
from mathutils import noise
CUTS=dict(arsa=(0,3.95),kabuk=(3.95,7.95),temel=(7.95,9.95),cokus=(9.95,14.7),ayak=(14.7,22.8),kubbe=(22.8,26.9),minare=(26.9,30.55),asansor=(30.55,33.65),avlu=(33.65,36.1),kesit=(36.1,42.0),insaat=(42.0,43.9),ic=(43.9,47.85),final=(47.85,55.5))
EXPO=dict(final=.15)
def gok(rz=120,g=.95,s=(50,0,40),e=4.2): world(KL,radians(rz),g); return sun(s,e)
def sehirli(m,x0=-520,y1=900,keep=None,yol=lambda a,b:False): city.hill=khill; terrain(m,-560,560,1000,cut=-330); sehir(m,[(basit_agac(m),1.0)],x=440,y1=y1,yol=yol)
def cim(m): m['grass']=mat('cimen',tex='leafy_grass',scale=.10,tint=(.50,.62,.26)); return m
def nokta(o,c,k): k=float(k); o.hide_render=k<=.01; k=max(k,.01); o.scale=(k,)*3; o.location=(c[0]*(1-k),c[1]*(1-k),c[2]*(1-k))
def parcalar(m,ortu=True,av=True,mi=True,pl=True):
    K=dict(harim=yeni(lambda:harim(m)),kose=yeni(lambda:koseler(m)),govde=yeni(lambda:govde(m)),yarim=[yeni(lambda:yarim(m,i)) for i in range(4)],ana=yeni(lambda:anakubbe(m)))
    if mi: K['minare']=[yeni(lambda:minare(m,sx*(HW+1.5),sy*(HW+1.5))) for sx,sy in ((1,-1),(-1,-1),(1,1),(-1,1))]
    if av: r=[]; K['avlu']=yeni(lambda:r.append(avlu(m,ortu))); K['kub']=r[0]
    if pl: K['pl']=yeni(lambda:platform(m))
    return K
def W_arsa():
    m=cim(KM()); sehirli(m); R=random.Random(7); A=basit_agac(m)
    for i in range(46): x,y=R.uniform(-60,112),R.uniform(-104,72); inst(A,(x,y,khill(x,y)-.1),R.random()*6,R.uniform(.5,1.0))
    al=mat('cizgi',(1,.62,.08),.4,emit=3.2); x0,x1,y0,y1=-52,102,-84,58; L=[box((0,0,0),(1,1.1,1.0),al) for _ in range(4)]; D=[((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))]
    for o,(a,b) in zip(L,D): o.rotation_euler[2]=math.atan2(b[1]-a[1],b[0]-a[0])
    cam=camera((0,0,0),(0,1,0),32); gok()
    def upd(t):
        p=4*sm(t,1.7,3.3)
        for i,(o,(a,b)) in enumerate(zip(L,D)): k=cl(p-i); o.hide_render=k<=0; o.scale.x=max(.01,k*math.hypot(b[0]-a[0],b[1]-a[1])); o.location=(a[0]+(b[0]-a[0])*k/2,a[1]+(b[1]-a[1])*k/2,.6)
        u=sm(t,-.5,4.2); setcam(cam,mixv((190,-300,175),(140,-215,120),u),mixv((20,10,0),(22,-8,2),u)); return None,None
    return upd
def kabukz(x,y,a,H): return H*max(0,1-(x*x+y*y)/(2*a*a))**.62
def cizim(n=1024):
    from PIL import Image,ImageDraw
    i=Image.new('RGB',(n*3//2,n),(28,62,112)); d=ImageDraw.Draw(i); w=(205,222,240)
    for k in range(0,n*3//2,32): d.line([(k,0),(k,n)],fill=(44,80,130)); d.line([(0,k),(n*3//2,k)],fill=(44,80,130))
    d.rectangle([30,30,n*3//2-30,n-30],outline=w,width=4); c=(520,512)
    d.rectangle([c[0]-330,c[1]-330,c[0]+330,c[1]+330],outline=w,width=4)
    for r in (120,220,330): d.ellipse([c[0]-r,c[1]-r,c[0]+r,c[1]+r],outline=w,width=3)
    d.line([(c[0]-330,c[1]-330),(c[0]+330,c[1]+330)],fill=w,width=2); d.line([(c[0]-330,c[1]+330),(c[0]+330,c[1]-330)],fill=w,width=2)
    d.arc([960,300,1440,780],180,360,fill=w,width=5); d.line([(940,540),(1460,540)],fill=w,width=4); [d.line([(x,540),(x,190)],fill=w,width=4) for x in (965,1435)]; [d.line([(960,620+k*36),(1400-k*40,620+k*36)],fill=w,width=3) for k in range(6)]
    return i
def W_kabuk():
    m=KM(); wd=mat('masa',(.30,.16,.07),.45,tex='wood_planks_dirt',scale=.8,tint=(.95,.70,.50)); bx=mat('maket',(.86,.85,.82),.55); dv=mat('oda',(.42,.47,.44),.85)
    box((0,.22,.76),(2.6,1.7,.07),wd,bevel=.012); [box((a,b,.36),(.08,.08,.72),wd) for a in (-1.2,1.2) for b in (-.4,.9)]; box((0,3.4,1.6),(9,.1,3.4),dv); box((0,1,-.03),(9,9,.06),mat('zem',(.28,.17,.09),.4)); box((0,3.32,1.0),(9,.06,.10),wd)
    # duvarda raf ve çizimler
    box((-1.75,3.15,1.75),(1.5,.35,.05),wd); R=random.Random(2); [box((-2.4+i*.095,3.15,1.78+.15),(.07,.24,.26+.05*R.random()),mat('d%d'%(i%4),((.35,.08,.06),(.08,.16,.28),(.45,.36,.20),(.12,.22,.14))[i%4],.7)) for i in range(14)]
    cz=desen.imat('i_ciz',cizim(),.7); ic.surf(lambda u,v:(-.90+1.8*u,-.42+1.2*v,.802),1,1,cz); ic.surf(lambda u,v:(.75+1.5*u,3.33,1.35+1.0*v),1,1,cz)
    a=.36; H_=.25; c=(0,.22,.83); n=48
    box((c[0],c[1],.812),(1.02,1.02,.024),bx,bevel=.004); K=[]
    v=[];f=[]
    for j in range(n+1):
        for i in range(n+1): x,y=-a+2*a*i/n,-a+2*a*j/n; v.append((c[0]+x,c[1]+y,c[2]+kabukz(x,y,a,H_)))
    f=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)]; sh=mesh('kab',v,f,bx,True); q=sh.modifiers.new('s','SOLIDIFY'); q.thickness=.008
    te=[]
    for i in range(0,n+1,6): te+=[[v[j*(n+1)+i] for j in range(n+1)],[v[i*(n+1)+j] for j in range(n+1)]]
    te=tubes(te,.0022,mat('telm',(.75,.40,.06),.4,.3)); mn=yeni(lambda:[lathe([(0,0),(.020,0),(.013,.10),(.011,.40),(.016,.41),(.010,.43),(.0,.60)],bx,n=24,c=(c[0]+s*.455,c[1]+r*.455,.824)) for s in (-1,1) for r in (-1,1)])
    # kalem, cetvel, rulo, lamba
    pn=tubes([[(0,0,0),(.17,0,.0)]],.0045,mat('kalem',(.75,.42,.03),.4)); pn.location=(-.62,-.22,.812); pn.rotation_euler[2]=.6; box((.72,-.12,.81),(.42,.035,.006),mat('cetvel',(.72,.55,.28),.4),rz=-.35); [tubes([[(-1.0,.35+k*.085,.835),(-1.0+.0,.95+k*.02,.835)]],.032,mat('rulo',(.80,.77,.68),.8)) for k in range(3)]
    w=halk(7)[6].put((.42,1.45,0),1.76,-.18,'talk',0)
    lathe([(0,0),(.09,0),(.09,.02),(.012,.03),(.012,.45),(0,.45)],m['steel'],n=24,c=(-.95,.78,.795)); lathe([(.03,.50),(.13,.40),(.125,.40),(.025,.49)],mat('abaj',(.05,.20,.13),.4),n=32,c=(-.95,.78,.795))
    lamp((-.93,.74,1.18),11,(1,.80,.55),.05); alan((-2.2,-1.6,2.8),(0,.3,.9),95,1.4,(1,.95,.88)); alan((2.8,-.5,2.4),(0,.6,1.0),36,1.6,(.80,.90,1)); world(KL,0,.18)
    cam=camera((0,0,0),(0,1,0),34,fstop=4,focus=(0,.05,.95))
    def upd(t):
        g=sm(t,4.15,5.1); te.hide_render=g<=0 or t>6.9; te.scale=(1,1,max(.01,g)); te.location.z=c[2]*(1-max(.01,g))
        k=sm(t,5.35,6.3); sh.hide_render=k<=0; k=max(.01,k); sh.scale=(1,1,k); sh.location.z=c[2]*(1-k)
        for i,o in enumerate(mn): z=lin(t,6.2+i*.18,6.65+i*.18); o.hide_render=z<=0; o.location.z=.5*(1-z)**2
        u=(t-3.95)/4; setcam(cam,mixv((-.80,-2.05,1.95),(.35,-1.90,1.62),u),mixv((.02,.30,1.02),(.06,.36,1.08),u)); cam.data.dof.focus_distance=2.2; return None,None
    return upd
def kaidebloklari(m):
    B=mat('bet',(.36,.35,.33),.9,tex='concrete_wall_004',scale=.12,tint=(1.7,1.66,1.58),bump=.6); return [box((sx*22,sy*22,1.6),(9,9,3.2),B,rz=pi/4,bevel=.15) for sx in (-1,1) for sy in (-1,1)],B
def W_temel():
    m=cim(KM()); sehirli(m,y1=500); S_=m['soil']; ic.surf(lambda u,v:(-44+88*u,-44+88*v,.05+.35*noise.noise((u*20,v*20,1))),80,80,S_); sl=box((0,0,.35),(62,62,.7),kaidebloklari(m)[1]); bl=[o for o in SC().collection.objects if o.name.startswith('box')][:0]
    bk,B=[],mat('bet'); 
    bk=[o for o in SC().collection.objects if o.type=='MESH' and len(o.modifiers) and o.data.materials and o.data.materials[0]==B]
    dm=mat('demir',(.20,.09,.05),.7,.4); R=random.Random(2); G=[]
    for sx in (-1,1):
        for sy in (-1,1): G.append(tubes([[(sx*22+a*.8,sy*22+b*.8,3.0),(sx*22+a*.8,sy*22+b*.8,7.4+R.uniform(-.3,.3))] for a in range(-3,4) for b in range(-3,4)]+[[(sx*22-2.5,sy*22+b*.8,z),(sx*22+2.5,sy*22+b*.8,z)] for z in (4.2,5.4,6.6) for b in (-3,3)],.06,dm,res=1))
    ag=tubes([[(-30,y,.85),(30,y,.85)] for y in range(-30,31,2)]+[[(x,-30,.88),(x,30,.88)] for x in range(-30,31,2)],.05,dm,res=0); kz=kazi(); [kz[i%3].put((x,y,.7),1.9,r,p,0) for i,(x,y,r,p) in enumerate(((10,-26,1.2,'point'),(12.4,-25,-2,'stand'),(27,-13,2.4,'stand'),(-6,-20,.6,'talk'),(1,-6,2,'stand'),(15,-14,-1,'point')))]
    for x,y,s in ((36,-20,1),(38,-6,1.3),(-38,-10,1.4)): ic.surf(lambda u,v:(x+s*5*v*cos(2*pi*u),y+s*5*v*sin(2*pi*u),3.2*s*(1-v)**1.2+.3*noise.noise((u*9,v*5,x))),30,8,S_)
    cam=camera((0,0,0),(0,1,0),30); gok(e=4)
    def upd(t):
        k=max(.01,sm(t,7.6,8.7)); sl.scale.x=k; sl.location.x=-31*(1-k)
        for i,o in enumerate(bk): zbuy(o,0,back(t,8.3+i*.13,8.8+i*.13))
        for i,o in enumerate(G): zbuy(o,3,sm(t,8.75+i*.1,9.3+i*.1))
        u=(t-7.95)/2; setcam(cam,mixv((58,-72,26),(48,-62,19),u),mixv((4,-4,1),(4,-6,3),u)); return None,None
    return upd
def W_cokus():
    m=cim(KM()); sehirli(m,y1=600); B=mat('salon',(.62,.60,.56),.7,tex='concrete_wall_004',scale=.1,tint=(2.6,2.5,2.35),bump=.3); a=26; H_=15; n=15; z0=1.2; R=random.Random(6); box((0,0,.0),(74,74,1.0),m['kon']); box((0,0,.6),(56,56,.5),B); P=[]
    for i in range(n):
        for j in range(n):
            c0=((i+.5)/n*2-1)*a,((j+.5)/n*2-1)*a; J=lambda p,q:((p/n*2-1)*a+(.45*noise.noise((p*1.7,q*1.3,4)) if 0<p<n else 0),(q/n*2-1)*a+(.45*noise.noise((p*1.1,q*1.9,9)) if 0<q<n else 0)); g=4; v=[];f=[]
            c=J(i,j),J(i+1,j),J(i+1,j+1),J(i,j+1); zc=z0+kabukz(*c0,a,H_)
            for w in (0,-.55):
                for q in range(g+1):
                    for p in range(g+1): u_,v_=p/g,q/g; x=sum(k*e for k,e in zip([z[0] for z in c],((1-u_)*(1-v_),u_*(1-v_),u_*v_,(1-u_)*v_))); y=sum(k*e for k,e in zip([z[1] for z in c],((1-u_)*(1-v_),u_*(1-v_),u_*v_,(1-u_)*v_))); v.append((x-c0[0],y-c0[1],z0+kabukz(x,y,a,H_)+w-zc))
            k=g+1; N=k*k; f=[(q*k+p,q*k+p+1,(q+1)*k+p+1,(q+1)*k+p) for q in range(g) for p in range(g)]; f+=[tuple(x+N for x in z[::-1]) for z in f]; e=[p for p in range(g)]+[q*k+g for q in range(g)]+[g*k+g-p for p in range(g)]+[(g-q)*k for q in range(g)]; f+=[(e[(s+1)%len(e)],e[s],e[s]+N,e[(s+1)%len(e)]+N) for s in range(len(e))]
            o=mesh('kbk',v,f,B,False); o.location=(*c0,zc); d=math.hypot(*c0)/a; P.append((o,c0,zc,12.8+d*.30+R.uniform(0,.12),R.uniform(-1,1),R.uniform(-1,1),.9+R.uniform(0,2.2)*(1.2-min(1,d))))
    for s in (-1,1):   # cam cephe ve sıralar
        for ax in (0,1):
            v=[];f=[]
            for q in range(25): x=-a+2*a*q/24; z=z0+kabukz(x,a,a,H_)-.6; v+=[(x,s*(a-1),z0),(x,s*(a-1),max(z0,z))] if ax==0 else [(s*(a-1),x,z0),(s*(a-1),x,max(z0,z))]
            f=[(2*q,2*q+2,2*q+3,2*q+1) for q in range(24)]; mesh('cc',v,f,mat('scam',(.10,.17,.20),.08,alpha=.55)); tubes([[v[2*q],v[2*q+1]] for q in range(0,25,2)],.10,m['steel'])
    [box((sx*a,sy*a,1.6),(4.2,4.2,3.2),B,rz=pi/4) for sx in (-1,1) for sy in (-1,1)]; dm=bpy.data.materials.new('toz'); dm.use_nodes=True; N,L=dm.node_tree.nodes,dm.node_tree.links; N.clear(); o_=N.new('ShaderNodeOutputMaterial'); vl=N.new('ShaderNodeVolumePrincipled'); vl.inputs['Color'].default_value=(.62,.55,.46,1); vl.inputs['Density'].default_value=.0; L.new(vl.outputs[0],o_.inputs['Volume']); tx=N.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value=.11; tx.inputs['Detail'].default_value=4; mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.42; mr.inputs['From Max'].default_value=.72; mr.inputs['To Max'].default_value=0; co=N.new('ShaderNodeTexCoord'); L.new(co.outputs['Object'],tx.inputs['Vector']); L.new(tx.outputs[0],mr.inputs['Value']); L.new(mr.outputs[0],vl.inputs['Density']); T_=ball((0,0,5),1,dm,SC().collection,s=(46,46,13)); SC().cycles.volume_step_rate=4; SC().cycles.volume_max_steps=48
    cam=camera((0,0,0),(0,1,0),30); gok(e=3.6)
    def upd(t):
        for o,c,z,t0,r1,r2,zr in P:
            d=max(0,t-t0); fall=min(max(0,z-zr),8.5*d*d); k=fall/max(.1,z-zr) if z>zr else 1; sar=.10*sin(t*55+c[0])*lin(t,12.0,12.75)*(d<=0); o.location=(c[0]+r1*.8*k,c[1]+r2*.8*k,z-fall+sar); o.rotation_euler=(r1*.55*k,r2*.55*k,r1*.3*k)
        q=lin(t,13.15,14.5); T_.hide_render=t<13.1; mr.inputs['To Max'].default_value=.10*sm(t,13.1,13.6)*(1-.45*q); s=.55+.55*q; T_.scale=(s,s,.6+.6*q)
        u=sm(t,9.95,13); tr=.25*lin(t,12.8,13.1)*(1-lin(t,13.8,14.6)); setcam(cam,tuple(p+tr*sin(t*47+i*2) for i,p in enumerate(mixv((66,-88,30),(50,-68,17),u))),mixv((0,0,7),(0,0,6),u)); return None,None
    return upd
def W_ayak():
    m=ic.IM(); m2=KM(); sehirli(m,y1=600); box((0,0,-.1),(62,62,.6),m['mer']); tubes([[(-31,-31+i*4.4,.205),(31,-31+i*4.4,.205)] for i in range(15)]+[[(-31+i*4.4,-31,.205),(-31+i*4.4,31,.205)] for i in range(15)],.03,m['dos'],res=0); ic.surf(lambda u,v:(-70+140*u,-70+140*v,-.3+.1*noise.noise((u*20,v*20,1))),40,40,m['dos2']); A=[]
    for q in ((-1,-1),(1,-1),(1,1),(-1,1)):
        L=[]
        for o in yeni(lambda:ic.ayaklar(m,yer=[q])):
            if o.name.startswith(('panel','karin','sove')): bpy.data.objects.remove(o)
            else: L.append(o)
        A.append(((q[0]*13.75,q[1]*13.75),L))
    H=halk(10); c=A[0][0]; W=[(-1.75,.8,2,'stand'),(-1.0,1.6,0,'talk'),(-.3,.7,4,'stand'),(.45,1.5,6,'stand'),(1.05,.8,7,'talk'),(1.75,1.5,9,'stand')]; dr=(Vector((c[0]-3,-46,0))-Vector((*c,0))).normalized()
    sd=Vector((-dr.y,dr.x,0)); [H[i].put(tuple(Vector((*c,.2))-dr*(5.2+b)+sd*a*1.9),1.9,.05,p,0) for a,b,i,p in W]
    cam=camera((0,0,0),(0,1,0),30); gok()
    def upd(t):
        g=1+1.15*(1-sm(t,20.8,22.2))
        for i,(c,L) in enumerate(A):
            k=max(.004,float(back(t,17.3+i*.32,18.3+i*.32,.7)))
            for o in L: o.hide_render=k<=.01; o.scale=(g,g,k); o.location=(c[0]*(1-g),c[1]*(1-g),.2)
        u=sm(t,14.7,18.8); w=sm(t,19.2,20.9); c=A[0][0]; setcam(cam,mixv(mixv((44,-92,40),(20,-60,13),u),(c[0]-3,-36,3.1),w),mixv(mixv((0,0,2),(0,0,8.5),u),(c[0]+.1,-12,3.9),w),30); return ('cap' if 21.7<t<22.8 else None),'top'
    return upd
def insan(n=26,seed=2):
    R=random.Random(seed); crowd([(R.uniform(38,98),R.uniform(-26,54),.08) for _ in range(n)],2.0,seed); crowd([(R.uniform(34,80),R.uniform(PY[0]+2,YA+30),.02) for _ in range(12)],2.0,3)
def W_kubbe():
    m=KM(); sehirli(m,y1=700,yol=lambda a,b:a>85 and b<-60); K=parcalar(m,av=False,mi=False); insan()
    cam=camera((0,0,0),(0,1,0),33); gok()
    def upd(t):
        k=lin(t,22.95,24.15); [indir(o,34*(1-k)**2.2,True) for o in K['ana']]
        for i,L in enumerate((K['yarim'][3],K['yarim'][0],K['yarim'][2],K['yarim'][1])):
            k=lin(t,24.35+i*.27,25.0+i*.27); a=(3,0,2,1)[i]*pi/2
            for o in L: o.hide_render=k<=0; q=(1-k)**2; o.location=(26*q*cos(a),26*q*sin(a),16*q)
        k=lin(t,25.75,26.3); [indir(o,14*(1-k)**2,k>0) for o in K['kose']]
        u=sm(t,22.8,26.9); setcam(cam,mixv((92,-104,66),(66,-88,56),u),mixv((0,-2,25),(0,0,23),u)); return None,None
    return upd
def W_minare():
    m=KM(); sehirli(m,y1=500,yol=lambda a,b:a>20 and b<-60); K=parcalar(m,av=False); insan(); cam=camera((0,0,0),(0,1,0),26); gok()
    def upd(t):
        k=sm(t,27.1,29.6)
        for L in K['minare']:
            for o in L: zbuy(o,0,max(k,.002))
        u=sm(t,26.9,30.55); setcam(cam,mixv((92,-108,24),(78,-96,9),u),mixv((0,0,22),(4,-4,40),u)); return ('m%d'%round(88*k) if t>27.25 else None),'top'
    return upd
def W_asansor():
    m=KM(); sehirli(m,y1=500,yol=lambda a,b:b<-90); K=parcalar(m); X,Y=HW+1.5,-(HW+1.5); [bpy.data.objects.remove(o) for o in K['minare'][0]]; c=(X,Y,0); yz=mat('kesit',(.60,.53,.44),.8); a0=radians(-20); a1=radians(155); P_=mat('icd',(.52,.50,.46),.8)
    def H_(pr,mm):
        lathe(pr,mm,n=48,a0=a0,a1=a1,c=c,sharp=25)
        if len(pr)>5 or pr[0][0]>2: q=pr if pr[0]!=pr[-1] else pr[:-1]; [mesh('kp',[(X+cos(a)*r+sin(a)*e,Y+sin(a)*r-cos(a)*e,z) for r,z in q],[tuple(range(len(q)))],yz) for a,e in ((a0,.01),(a1,-.01))]
    zs=[21.5,36.5,47,58]; rs=[1.42,1.36,1.28,1.14]; box((X,Y,8),(5.6,5.6,16),m['tas']); lathe([(0,16.4),(2.75,16.4),(1.62,21.5),(0,21.5)],m['tas'],n=8,c=c,sharp=25)
    for i in range(4):
        z0=zs[i]; z1=zs[i+1] if i<3 else 69.5; r=rs[i]; H_([(r-.22,z0),(r,z0),(r,z1),(r-.22,z1),(r-.22,z0)],m['beyaz'])
        for a in (a0,a1): d=(cos(a),sin(a)); w=.24; mesh('ky',[(X+d[0]*(r-.24)+p*0,Y+d[1]*(r-.24),z0),(X+d[0]*(r+.02),Y+d[1]*(r+.02),z0),(X+d[0]*(r+.02),Y+d[1]*(r+.02),z1),(X+d[0]*(r-.24),Y+d[1]*(r-.24),z1)] if False else [(X+d[0]*q-d[1]*e,Y+d[1]*q+d[0]*e,z) for e in (-.02,.02) for q,z in ((r-.24,z0),(r+.02,z0),(r+.02,z1),(r-.24,z1))],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],yz)
        if i<3:
            q=[(r,z1-3.0)]
            for k in range(5): q+=[(r+.25*(k+1),z1-3.0+.55*k+.28),(r+.25*(k+1),z1-3.0+.55*(k+1))]
            H_(q+[(r+1.38,z1-.2),(r+1.38,z1+.05),(r-.2,z1+.05)],m['beyaz']); H_([(r+1.26,z1),(r+1.26,z1+1.1),(r+1.36,z1+1.1),(r+1.36,z1)],m['tas'])
    lathe([(0,69.3),(1.42,69.3),(1.46,69.9),(1.24,70.1),(.10,85),(0,85)],m['kulah'],n=32,c=c); ST=mat('celik',(.45,.46,.48),.35,.8); d=Vector((cos((a0+a1)/2),sin((a0+a1)/2),0)); s_=Vector((-d.y,d.x,0)); Cx=Vector(c)+d*.12
    tubes([[tuple(Cx+s_*q+d*.45+Vector((0,0,21.5))),tuple(Cx+s_*q+d*.45+Vector((0,0,58)))] for q in (-.62,.62)],.035,ST); tubes([[tuple(Cx+s_*-.62+d*.45+Vector((0,0,z))),tuple(Cx+s_*.62+d*.45+Vector((0,0,z)))] for z in np.arange(22,58,1.6)],.025,ST,res=0)
    cb=newcol('kabin'); g=math.atan2(d.y,d.x); box((0,0,.04),(.95,1.12,.08),ST,col=cb); box((0,0,2.16),(.95,1.12,.10),ST,col=cb); box((.44,0,1.1),(.05,1.1,2.1),mat('kabinic',(.60,.36,.14),.4),col=cb); [box((q,w,1.1),(.05,.05,2.1),ST,col=cb) for q in (-.45,.45) for w in (-.54,.54)]; box((0,0,2.09),(.6,.7,.03),mat('kabl',(1,.92,.75),.4,emit=9),col=cb); kb=inst(cb,tuple(Cx),g); lt=lamp((0,0,0),60,(1,.88,.68),.2); lt=[o for o in SC().collection.objects if o.type=='LIGHT'][-1]
    hl=tubes([[(Cx.x,Cx.y,0),(Cx.x,Cx.y,60)]],.03,ST); h=halk(1)[0]; ad=h.put((0,0,0),1.72,math.atan2(-(-d.x),-d.y)*1.0,'stand',0); yon=math.atan2(-d.x,d.y); ad.rotation_euler[2]=yon
    cam=camera((0,0,0),(0,1,0),32); gok(s=(55,0,30)); alan((X+6,Y-18,40),(X,Y,38),2600,8)
    def upd(t):
        z=24.5+19*sm(t,30.9,33.75); kb.location.z=z; ad.location=tuple(Cx-d*.10+Vector((0,0,z+.08))); lt.location=tuple(Cx-d*.5+Vector((0,0,z+1.95))); hl.location.z=0; hl.scale.z=max(.01,(58-z-2.2)/60); hl.location.z=z+2.2
        u=sm(t,30.55,33.65); v=-d*mixv((17.5,),(13.5,),u)[0]; setcam(cam,(X+v.x+3.0,Y+v.y,z+1.2+1.6*u),(X-.3,Y,z+1.6)); return None,None
    return upd
def W_avlu():
    m=KM(); sehirli(m,y1=500,yol=lambda a,b:b<-60); K=parcalar(m,ortu=False); KB=[(c,L) for c,L in K['kub']]; hep=set(o.name for _,L in KB for o in L); duv=[o for o in K['avlu'] if o.name not in hep]
    KB.sort(key=lambda q:-math.atan2(q[0][0],-(q[0][1]+51))); R=random.Random(4); crowd([(R.uniform(-20,20),R.uniform(YA+10,-40),.08) for _ in range(16)],1.95,2); insan(14)
    cam=camera((0,0,0),(0,1,0),30); gok()
    def upd(t):
        k=sm(t,33.4,34.1); [zbuy(o,0,k) for o in duv]; n=0
        for i,(c,L) in enumerate(KB): t0=34.05+i*.048; k=back(t,t0,t0+.32,1.6); n+=t>=t0+.05; [nokta(o,(c[0],c[1],12.4),k) for o in L]
        u=sm(t,33.65,36.1); setcam(cam,mixv((52,-138,58),(20,-124,76),u),mixv((0,-46,8),(0,-46,7),u)); return ('d%d'%n if n else None),'top'
    return upd
def W_kesit():
    m=ic.IM(); sc=SC().collection; model.KAP=True
    def dis(): model.harim(m); model.koseler(m); model.govde(m); [model.yarim(m,i) for i in (0,1,2)]; model.anakubbe(m); [model.minare(m,sx*(HW+1.5),HW+1.5) for sx in (-1,1)]; model.platform(m)
    ic.kesitle(yalniz(dis),m); model.KAP=False; ic.biseckt(yalniz(lambda:ic.harim_ic(m,'NEW'))); ic.avize(m); ic.yeralti(m)
    city.hill=khill; terrain(m,-300,300,700,cut=0,bottom=-60,hole=(-32.6,32.6,-22.6,.2)); sehir(m,[(basit_agac(m),1.0)],x=300,y0=70,y1=420)
    erkek([(-8,12,.04),(-6.5,12.6,.04),(6,8,.04),(10,16,.04),(-18,4,.04),(19,5,.04)],1.95); f=ic.KT[2]+.06; R=random.Random(4); crowd([(R.uniform(-27,27),R.uniform(1.2,7),f) for _ in range(16)],1.9,5); crowd([(5.6,5.6,ic.KT[1]+.92),(-17,6.6,ic.KT[1]+.06),(-25,4,ic.KT[1]+.06)],1.9,2,('talk','stand'),0)
    # odaları örten toprak
    so=m['soil']; T_=[]; nx,nz=52,18; J={}
    X0,X1,Z0_,Z1=-35.6,35.6,-25.4,-.5
    for i in range(nx+1):
        for k in range(nz+1):
            e=min(1,min(i,nx-i,k,nz-k+1)); x=X0+(X1-X0)*i/nx+(R.uniform(-.3,.3) if 0<i<nx else 0); z=Z0_+(Z1-Z0_)*k/nz+(R.uniform(-.25,.25) if 0<k<nz else 0); J[i,k]=(x,-.45-1.55*e-.4*noise.noise((x*.16,3,z*.16)),z)
    for i in range(nx):
        for k in range(nz):
            q=[J[i,k],J[i+1,k],J[i+1,k+1],J[i,k+1]]; c=[sum(p[j] for p in q)/4 for j in range(3)]; v=q+[(c[0]+(p[0]-c[0])*.8,p[1]+.42,c[2]+(p[2]-c[2])*.8) for p in q]
            t0,xc=(37.7,0) if c[2]<-12.3 else (40.35,0) if c[2]<-6.0 else (38.3,-16) if c[0]<0 else (39.0,16); T_.append((mesh('tp',v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],so),Vector(c),t0+abs(c[0]-xc)*.012+R.uniform(0,.16),R.uniform(-1,1)))
    lamp((0,-3,17),14000,(1,.93,.82),6); lamp((0,3,26),6000,(1,.93,.82),4)
    for z in (ic.KT[1]+3.6,ic.KT[2]+4.2,ic.KT[3]+3,ic.KT[4]+3):
        for x in (-22,-8,8,22): lamp((x,3,z),420,(1,.88,.70),.8)
    cam=camera((0,0,0),(0,1,0),46); gok(g=1.0,s=(50,0,28),e=3.6)
    def upd(t):
        for o,c,t0,s in T_:
            d=max(0,t-t0); o.hide_render=d>.9
            if d>0: o.matrix_world=Matrix.Translation(c+Vector((s*d*2,-7*d,-13*d*d)))@Matrix.Rotation(d*4*s,4,'X')@Matrix.Rotation(d*2.5*s,4,'Y')@Matrix.Scale(max(.02,1-d*1.08),4)@Matrix.Translation(-c)
        u=sm(t,36.1,37.9); w=sm(t,37.9,42); setcam(cam,mixv(mixv((24,-150,30),(12,-138,6),u),(-10,-130,3),w),mixv(mixv((0,4,30),(0,2,8),u),(0,2,4),w)); return None,None
    return upd
def W_insaat():
    m=KM(); sehirli(m,y1=600,yol=lambda a,b:a>85 and b<-60); K=parcalar(m); sn=gok(); W=mat('isk',(.42,.27,.12),.8); seg=[]
    for z in np.arange(0,33,3.2): h=HW+1.4 if z<16 else 27.8 if z<20 else 15.2; seg+=[[(-h,-h,z),(h,-h,z),(h,h,z),(-h,h,z),(-h,-h,z)]]
    for h,a,b in ((HW+1.4,0,16),(27.8,16,20),(15.2,20,33)): seg+=[[(x,y,a),(x,y,b)] for q in np.linspace(-h,h,15) for x,y in ((q,-h),(q,h),(-h,q),(h,q))]
    isk=[tubes(seg,.13,W,res=1)]; vinc=[]
    for x,y,h in ((-44,-20,62),(47,28,70)):
        q=[[(x+a,y+b,0),(x+a,y+b,h)] for a in (-.9,.9) for b in (-.9,.9)]+[[(x-.9,y-.9,k*2),(x+.9,y-.9,k*2+2)] for k in range(h//2)]; isk.append(tubes(q,.15,m['yellow'],res=1)); e=tubes([[(-14,0,0),(44,0,0)],[(-14,0,0),(0,0,6),(44,0,0)],[(34,0,0),(34,0,-16)]],.22,m['yellow'],res=1); e.location=(x,y,h); vinc.append(e)
    cam=camera((0,0,0),(0,1,0),31)
    def upd(t):
        x=lin(t,42.0,43.75); [zbuy(o,0,sm(x,0,.42)) for o in K['harim']]; [zbuy(o,HH,sm(x,.36,.6)) for o in K['govde']]; [zbuy(o,HH,sm(x,.46,.66)) for o in K['kose']]; [zbuy(o,HH,sm(x,.5+.04*i,.72+.04*i)) for i,L in enumerate(K['yarim']) for o in L]; [zbuy(o,ZD,sm(x,.66,.86)) for o in K['ana']]; [zbuy(o,0,max(.002,sm(x,.30,.92))) for L in K['minare'] for o in L]; [zbuy(o,0,sm(x,.12,.6)) for o in K['avlu']]
        for o in isk+vinc: o.hide_render=t>43.6
        for i,e in enumerate(vinc): e.rotation_euler[2]=1.2+i*1.6+sin(t*3+i)*.9
        a=x*4*2*pi; sn.rotation_euler=(radians(50+12*sin(a)),0,radians(40+75*sin(a))); sn.data.energy=4.2*(.80+.20*cos(a)); SC().world.node_tree.nodes['Background'].inputs[1].default_value=.95*(.84+.16*cos(a))
        u=sm(t,42,43.9); setcam(cam,mixv((108,-136,58),(96,-122,46),u),mixv((4,-12,26),(4,-12,30),u)); return 'y%d'%min(1987,1967+int(x*20.99)),'top'
    return upd
def W_ic():
    m=ic.IM(); ic.harim_ic(m,'NEW'); ic.avize(m); H=halk(8); H=[H[i] for i in (0,2,4,6,7)]; R=random.Random(9); P=[]
    for r in range(23):
        y=21.5-r*1.5
        for k in range(-24,25):
            x=k*.98+R.uniform(-.06,.06)
            if any(math.hypot(x-sx*13.75,y-sy*13.75)<2.9 for sx in (-1,1) for sy in (-1,1)) or (-20.3<x<-12.7 and 4.8<y<10.3) or (abs(x-8.6)<1.6 and y>16) or R.random()<.02: continue
            e=H[R.randrange(5)].put((x,y+R.uniform(-.06,.06),.03),1.82*R.uniform(.96,1.04),pi+R.uniform(-.05,.05),'saygi'); P.append((e,44.1+r*.055+abs(x)*.008))
    print('kişi',len(P)); cam=camera((0,0,0),(0,1,0),17.5); w=bpy.data.worlds.new('w'); SC().world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.85,.90,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.0
    alan((0,-34,14),(0,16,6),21000,26); alan((0,0,16.5),(0,0,40),2200,14); lamp((0,0,8.4),2500,(1,.82,.55),2)
    def upd(t):
        for e,t0 in P: e.hide_render=t<t0
        u=sm(t,43.7,48); setcam(cam,mixv((1.8,-25.2,3.2),(-1.2,-24.2,8.6),u),mixv((0,3,15.5),(0,4,15.0),u)); return ('kisi' if 45.1<t<47.7 else None),'top'
    return upd
def W_final():
    m=KM(); sehirli(m,y1=1000,yol=lambda a,b:a>95 and b<-70); K=parcalar(m); hz=halk(); R=random.Random(5); Y=[]
    for i in range(30): x,y=(R.uniform(40,96),R.uniform(-26,50)) if i%3 else (R.uniform(34,70),R.uniform(PY[0]+4,YA+24)); Y.append(Yuru(hz[i%10],(x,y,.09),R.uniform(-pi,pi),R.uniform(.9,1.25),2.0,i=i))
    crowd([(R.uniform(40,96),R.uniform(-26,50),.09) for _ in range(16)],2.0,poses=('stand','talk','photo'),H=hz)
    for a in range(12): b=a*pi/6; lamp((17.5*cos(b),17.5*sin(b),32.8),420,(1,.62,.28),.5)
    for x in (-26,-13,0,13,26): lamp((x,YA-5,2.4),420,(1,.58,.25),.4)
    for y in (-66,-52,-18,-6,6,18): lamp((HW+10,y,2.4),420,(1,.58,.25),.4)
    for sx in (-1,1):
        for sy in (-1,1): [lamp((sx*(HW+1.5)+2.9*cos(q),sy*(HW+1.5)+2.9*sin(q),z),300,(1,.62,.30),.3) for z in (22.5,38,48.5) for q in (-pi/3,pi/3+pi)]
    cam=camera((0,0,0),(0,1,0),30); world('belfast_sunset_puresky',radians(200),.55,1.4); sun((66,0,42),3.4,(1,.66,.38),2)
    def upd(t):
        for y in Y: y.at(t-47.85)
        u=sm(t,47.4,56); a=radians(-62+24*u); r=118+62*u; setcam(cam,(8+r*cos(a)*.95,-14+r*sin(a),16+62*u),mixv((4,-10,32),(8,-13,27),u)); return None,None
    return upd
if __name__=='__main__':
    sh,pct,spp,fps,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]; a,b=CUTS[sh]; os.makedirs(out,exist_ok=True)
    N=list(range(math.ceil(a*fps-1e-6),math.ceil(b*fps-1e-6)))
    if len(sys.argv)>6: N=[round(float(x)*fps) for x in sys.argv[6].split(',')]
    N=[f for f in N if len(sys.argv)>6 or not os.path.exists(f'{out}/{f:05d}.json')]
    if os.environ.get('PAR'): i,n=map(int,os.environ['PAR'].split('/')); N=[f for f in N if f%n==i]
    if not N: sys.exit()
    reset(); t0=time.time(); upd=globals()['W_'+sh](); s=SC(); s.render.use_persistent_data=True; print('KUR',sh,round(time.time()-t0,1),flush=True)
    for f in N:
        p=f'{out}/{f:05d}'; t=f/fps; tt=time.time(); lab,pos=upd(t); s.cycles.denoising_quality='FAST'; s.cycles.denoising_prefilter='FAST'
        render(p+'.png',pct,spp,EXPO.get(sh,0)); json.dump([lab,pos],open(p+'.json','w')); print('KARE',sh,f,round(time.time()-tt,1),flush=True)
