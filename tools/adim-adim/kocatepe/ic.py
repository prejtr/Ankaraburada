"""Kocatepe iç mekân: harim kabuğu, fil ayakları, kalem işi, avize. +y kıble, z=0 zemin."""
from model import *
import numpy as np, desen, bmesh
from desen import imat
from mathutils.geometry import tessellate_polygon
R=12.0; Z0=17.3; CX=13.3; IW=26.4; OW=29.4; ZK=33.6; HK=11.0; EK=.95; ER=4.3   # kemer yarıçapı, üzengi, yarım kubbe merkezi, iç/dış duvar, kubbe üzengisi/yüksekliği, eksedra
def IM():
    m=KM(); m.update(tarla=imat('i_tarla',desen.tarla()),ana=imat('i_ana',desen.anatarla()),bord=imat('i_bord',desen.bordur()),bahar=imat('i_bahar',desen.bahar()),gobek=imat('i_gobek',desen.gobek(),.45),vit=imat('i_vit',desen.vitray(),.3,emit=.95),halis=imat('i_hali',desen.hali(),.95),
      ivory=mat('ivory',(.70,.64,.53),.75),trav=mat('travi',(.72,.65,.54),.6,tex='concrete_wall_004',scale=.12,tint=(2.75,2.45,2.05),bump=.2),mermer=mat('mermer',(.78,.76,.72),.35),gun=mat('gun',(.62,.80,1),.4,emit=1.5),kure=mat('kure',(1,.80,.45),.3,emit=5),altk=mat('altk',(.62,.42,.15),.42,.85)); return m
def surf(P,nu,nv,m,U=1,V=1,keep=None,col=None,name='yuz'):
    v=[P(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]; k=nu+1; f=[]; uv=[]
    for j in range(nv):
        for i in range(nu):
            q=(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i)
            if keep and not keep(*[sum(v[a][c] for a in q)/4 for c in range(3)]): continue
            f.append(q); uv+=[(i/nu*U,j/nv*V),((i+1)/nu*U,j/nv*V),((i+1)/nu*U,(j+1)/nv*V),(i/nu*U,(j+1)/nv*V)]
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(m); l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',[c for p in uv for c in p]); me.polygons.foreach_set('use_smooth',[True]*len(f)); o=bpy.data.objects.new(name,me); (col or bpy.context.scene.collection).objects.link(o); return o
def kpen(P,w,h,m,mm,n=8,cer=.09):
    """yüzeye oturan kemerli vitray: P(a,b)->xyz; a yatay (-w/2..w/2), b dikey (0..h)"""
    r=w/2; H=lambda a:h-r+math.sqrt(max(0,r*r-a*a)); surf(lambda u,v:P((u-.5)*w,v*H((u-.5)*w)),n,6,mm)
    q=[P(-r,h*.0),P(-r,(h-r)*.5)]+[P(-r*cos(t*pi/12),h-r+r*sin(t*pi/12)) for t in range(13)]+[P(r,(h-r)*.5),P(r,0),P(-r,0)]; tubes([q],cer,m['ivory'],res=1)
def panel(O,ux,n,poly,holes,m,mm,d=.8):
    """delikli duvar: O köken, ux yatay birim, n içe bakan normal; kalınlık n'nin tersine d"""
    Q=lambda p,o:(O[0]+ux[0]*p[0]-n[0]*o,O[1]+ux[1]*p[0]-n[1]*o,O[2]+p[1]); L=[poly]+holes; T=tessellate_polygon([[Vector((a,b,0)) for a,b in l] for l in L]); pts=[p for l in L for p in l]
    mesh('panel',[Q(p,0) for p in pts],T,mm); mesh('panela',[Q(p,d) for p in pts],T,mm)
    for h in holes: k=len(h); mesh('sove',[Q(p,0) for p in h]+[Q(p,d) for p in h],[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)],mm)
def kem(x,z,w,h,s=1.15,n=9):
    """sivri kemerli açıklık (alt sol köşeden)"""
    r=w/2; t=h-r*s; L=[(x-r,z),(x-r,z+t)]
    for i in range(1,2*n): a=pi*i/(2*n); c=-cos(a); L.append((x+r*c,z+t+r*s*(sin(a)**.8)))
    return L+[(x+r,z+t),(x+r,z)]
def eks():
    for i in range(4):
        a=i*pi/2; c=(cos(a)*CX,sin(a)*CX)
        for s in (-1,1): b=a+s*EK; yield c,b,(c[0]+R*cos(b),c[1]+R*sin(b))
def harim_ic(m,yuzler='NSEW'):
    t=mat('kapali',(.5,.5,.5)); S=lambda c,r,a,e:(c[0]+r*cos(e)*cos(a),c[1]+r*cos(e)*sin(a),Z0+r*sin(e))
    # ana kubbe + kasnak
    surf(lambda u,v:(R*cos(2*pi*u)*cos(v*pi/2),R*sin(2*pi*u)*cos(v*pi/2),ZK+HK*sin(v*pi/2)),144,36,m['ana'],24,1)
    lathe([(R,Z0+R-.05),(R-.45,Z0+R+.1),(R-.45,Z0+R+.45),(R-.05,Z0+R+.6)],m['ivory'],n=96); surf(lambda u,v:(R*cos(2*pi*u),R*sin(2*pi*u),29.85+v*(ZK-29.85)),144,2,m['ivory'])
    for i in range(36): a=2*pi*(i+.5)/36; kpen(lambda x,z,a=a:((R-.07)*cos(a+x/R),(R-.07)*sin(a+x/R),30.3+z),1.25,2.8,m,m['vit'])
    lathe([(R,ZK-.1),(R-.25,ZK),(R-.25,ZK+.2),(R,ZK+.3)],m['altk'],n=96)
    # pandantifler
    RP=R*math.sqrt(2)
    for q in range(4):
        def P(u,v,q=q):
            z=Z0+v*R; rr=math.sqrt(max(0,RP*RP-(v*R)**2)); lo=math.acos(min(1,R/rr)); a=lo+(pi/2-2*lo)*u+q*pi/2; return (rr*cos(a),rr*sin(a),z)
        surf(P,40,30,m['bahar'],2.2,2.0)
        a=pi/4+q*pi/2; e=radians(32); n=Vector((cos(a)*cos(e),sin(a)*cos(e),sin(e))); c=Vector((0,0,Z0))+n*(RP-.10); X=Vector((-sin(a),cos(a),0)); Y=n.cross(X)*-1
        def disk(u,v): r=1.95*v; w=2*pi*u; p=c+X*(r*cos(w))+Y*(r*sin(w)); d=(p-Vector((0,0,Z0))).normalized()*(RP-.10); return tuple(d+Vector((0,0,Z0)))
        o=surf(disk,48,8,m['gobek']); uvm=[(.5+.49*v*cos(2*pi*u),.5+.49*v*sin(2*pi*u)) for j in range(8) for i in range(48) for u,v in ((i/48,j/8),((i+1)/48,j/8),((i+1)/48,(j+1)/8),(i/48,(j+1)/8))]; o.data.uv_layers[0].data.foreach_set('uv',[k for p in uvm for k in p]); tubes([[disk(i/48,1.02) for i in range(49)]],.10,m['altk'])
    E=list(eks()); LED=[]
    for i in range(4):
        a=i*pi/2; d=(cos(a),sin(a)); w=(-d[1],d[0]); c=(d[0]*CX,d[1]*CX); G=lambda o,y,z:(d[0]*o+w[0]*y,d[1]*o+w[1]*y,z)
        # büyük kemer kuşağı: karın + yüz
        surf(lambda u,v:G(R+v*(CX-R),R*cos(pi*u),Z0+R*sin(pi*u)),72,2,m['bord'],22,1); tubes([[G(R-.02,(R-.02)*cos(pi*k/60),Z0+(R-.02)*sin(pi*k/60)) for k in range(61)]],.22,m['ivory']); surf(lambda u,v:G(R-.12,(R+.15+1.25*v)*cos(pi*u),Z0+(R+.15+1.25*v)*sin(pi*u)),72,1,m['bord'],22,1,keep=lambda x,y,z:abs(x)<R+.02 and abs(y)<R+.02)
        # yarım kubbe
        ex=[q for cc,b,q in E if cc==c]; near=lambda x,y,z:all((x-q[0])**2+(y-q[1])**2+(z-Z0)**2>(ER-.02)**2 for q in ex)
        surf(lambda u,v:S(c,R,a-pi/2+pi*u,v*pi/2),150,72,m['tarla'],12,1,keep=near)
        for k in range(13):
            b=a-pi/2+pi*(k+.5)/13; e0=math.asin(4.75/R); kpen(lambda x,z,b=b:S(c,R-.07,b+x/(R*cos(e0+z/R)),e0+z/R),1.15,2.7,m,m['vit'])
        for b,q in [(b,q) for cc,b,q in E if cc==c]:
            out=lambda x,y,z:(x-c[0])**2+(y-c[1])**2+(z-Z0)**2>(R-.05)**2
            surf(lambda u,v:S(q,ER,b-2*pi/3+4*pi/3*u,v*pi/2),90,36,m['tarla'],9,1,keep=out)
            for k in range(-2,3): f=b+k*.46; kpen(lambda x,z,f=f:S(q,ER-.06,f+x/(ER*cos(.12+z/ER)),.12+z/ER),.85,1.7,m,m['vit'],cer=.06)
            o=(2*R*R-ER*ER)/(2*R); hh=math.sqrt(R*R-o*o); D=(cos(b),sin(b)); tubes([[(c[0]+D[0]*o-D[1]*hh*cos(pi*k/40),c[1]+D[1]*o+D[0]*hh*cos(pi*k/40),Z0+hh*sin(pi*k/40)) for k in range(41)]],.24,m['ivory'])
            th=2*math.asin(ER/(2*R)); f0=[b-pi/2-th/2+(pi+th)*k/30 for k in range(31)]; LED.append([(q[0]+ER*cos(f),q[1]+ER*sin(f),Z0) for f in f0])
        th=2*math.asin(ER/(2*R)); 
        for u0,u1 in ((-pi/2,-EK-th),(-EK+th,EK-th),(EK+th,pi/2)): LED.append([(c[0]+R*cos(a+u0+(u1-u0)*k/20),c[1]+R*sin(a+u0+(u1-u0)*k/20),Z0) for k in range(21)])
    for o,r,mm in ((0,.26,m['ivory']),(-.42,.18,m['ivory']),(-.70,.10,m['altk'])): tubes([[(x,y,z+o) for x,y,z in l] for l in LED],r,mm)
    # köşe kubbecikleri + tavan
    K=[(sx*21.1,sy*21.1) for sx in (-1,1) for sy in (-1,1)]
    for q in K: surf(lambda u,v:(q[0]+4.1*cos(2*pi*u)*cos(v*pi/2),q[1]+4.1*sin(2*pi*u)*cos(v*pi/2),Z0+4.6*sin(v*pi/2)),72,20,m['tarla'],14,1); tubes([[(q[0]+4.1*cos(k*pi/30),q[1]+4.1*sin(k*pi/30),Z0) for k in range(61)]],.22,m['ivory'])
    def tav(x,y,z):
        if abs(x)<CX and abs(y)<CX: return False if (abs(x)<R or abs(y)<R) else True
        for i in range(4):
            c=(cos(i*pi/2)*CX,sin(i*pi/2)*CX)
            if math.hypot(x-c[0],y-c[1])<R: return False
        return all(math.hypot(x-q[0],y-q[1])>ER for _,_,q in E) and all(math.hypot(x-q[0],y-q[1])>4.1 for q in K)
    surf(lambda u,v:(-IW+2*IW*u,-IW+2*IW*v,Z0),200,200,m['ivory'],keep=tav)
    # duvarlar: üç sıra kemer, arkada galeri ve pencereler
    for f in yuzler:
        n=dict(N=(0,-1),S=(0,1),E=(-1,0),W=(1,0))[f]; ux=(n[1],-n[0]); O=(-n[0]*IW,-n[1]*IW,0); H=[]; X=[k*4.7 for k in range(-5,6)]
        for x in X:
            if f=='N' and abs(x)<5: 
                if abs(x)<1: H.append(kem(x,12.4,2.6,3.2))
                else: H.append(kem(x,12.4,2.6,3.2))
                continue
            H+=[kem(x,.02,3.3,4.6),kem(x,6.6,3.1,4.0),kem(x,12.4,2.6,3.2)]
        panel(O,ux,n,[(-IW,0),(IW,0),(IW,Z0),(-IW,Z0)],H,m,m['trav']); B=(-n[0]*(OW-.05),-n[1]*(OW-.05)); g=lambda x,z,o=0:(B[0]+ux[0]*x+n[0]*o,B[1]+ux[1]*x+n[1]*o,z)
        mesh('dis',[g(-OW,0),g(OW,0),g(OW,Z0),g(-OW,Z0)],[(0,1,2,3)],m['trav'])
        for z in (5.4,11.3): c=(B[0]+n[0]*1.6,B[1]+n[1]*1.6,z); box(c,(abs(ux[0])*2*OW+abs(n[0])*3.2,abs(ux[1])*2*OW+abs(n[1])*3.2,.4),m['trav'])
        for z in (5.55,11.5,.0): tubes([[(O[0]+ux[0]*s*IW+n[0]*.05,O[1]+ux[1]*s*IW+n[1]*.05,z+.1) for s in (-1,1)]],.16,m['mermer'])
        for x in X:
            for z,w,h in ((1.1,1.9,3.1),(7.2,1.9,3.0),(12.8,1.7,2.4)): kpen(lambda a,b,x=x,z=z:g(x+a,z+b,.06),w,h,m,m['gun'] if z<12 else m['vit'],cer=.08)
            if f=='N' and abs(x)<5: continue
            tubes([[(O[0]+ux[0]*(x+q)-n[0]*.3,O[1]+ux[1]*(x+q)-n[1]*.3,6.6+k) for q in (-1.5,1.5)] for k in (1.0,)],.07,m['mermer']); tubes([[(O[0]+ux[0]*(x+q)-n[0]*.3,O[1]+ux[1]*(x+q)-n[1]*.3,6.6+k) for k in (0,1)] for q in np.linspace(-1.5,1.5,9)],.045,m['mermer'],res=0)
    ayaklar(m); mihrap(m) if 'N' in yuzler else None
    surf(lambda u,v:(-OW+2*OW*u,-OW+2*OW*v,.02),1,1,m['halis'],2*OW/1.5,2*OW/1.5)
def ayaklar(m,H=1.0,yer=None):
    """dört fil ayağı; H: ne kadarı yükseldi"""
    for sx,sy in (yer or [(a,b) for a in (-1,1) for b in (-1,1)]):
        c=(sx*13.75,sy*13.75,0); N=16; K=lambda pr,mm,n=N,**k: lathe([(r,z) for r,z in pr],mm,n=n,c=c,smooth=False,**k)
        K([(0,0),(2.15,0),(2.15,.5),(1.95,.7),(1.9,1.0),(1.72,1.15),(1.55,1.3),(1.55,11.2)],m['trav']); tubes([[(c[0]+1.56*cos(a),c[1]+1.56*sin(a),1.4),(c[0]+1.56*cos(a),c[1]+1.56*sin(a),11.0)] for a in [k*2*pi/16 for k in range(16)]],.085,m['mermer'],res=1)
        lathe([(1.55,11.0),(1.85,11.2),(1.85,11.5),(1.7,11.7)],m['altk'],n=48,c=c); surf(lambda u,v:(c[0]+(1.68+.35*v)*cos(2*pi*u),c[1]+(1.68+.35*v)*sin(2*pi*u),11.7+4.3*v),48,3,m['bord'],8,2)
        for k in range(5): lathe([(0,16.0+k*.26),(2.05+k*.14,16.0+k*.26),(2.10+k*.14,16.0+k*.26+.2),(0,16.0+k*.26+.2)],m['ivory'],n=16 if k%2 else 32,c=c,smooth=False)
        # ayaktan dış duvara kemerler
        for ax in (0,1):
            s=(sx,sy)[ax]; L=IW-15.2; P=[(0,9.4),(0,Z0),(L,Z0),(L,9.4)]; n=17; A=[(L/2+(L/2-.02)*cos(pi*k/(2*n)),9.4+5.9*sin(pi*k/(2*n))**.85) for k in range(1,2*n)]; pl=[(L,9.4),(L,Z0),(0,Z0),(0,9.4)]+A[::-1]
            O=(s*15.2,c[1]+.6,0) if ax==0 else (c[0]-.6,s*15.2,0); panel(O,(s,0) if ax==0 else (0,s),(0,1) if ax==0 else (-1,0),pl,[],m,m['trav'],d=1.2)
            q=[((O[0]+s*x,c[1]+o,z) if ax==0 else (c[0]+o,O[1]+s*x,z)) for o in (.6,-.6) for x,z in [(0,9.4)]+A[::-1]+[(L,9.4)]]; k=len(q)//2; mesh('karin',q,[(i,i+1,i+1+k,i+k) for i in range(k-1)],m['trav'])
def mihrap(m):
    y=IW-.02; box((0,y-.25,5.6),(8.6,.5,11.2),m['mermer'],bevel=.05); surf(lambda u,v:(-3.9+7.8*u,y-.52,.6+10.1*v),1,1,m['bord'],3,5.5); box((0,y-.55,4.6),(5.4,.25,9.2),m['mermer'],bevel=.04)
    surf(lambda u,v:((u-.5)*3.6,y-.70,.05+5.2*v),1,1,mat('nis',(.05,.11,.20),.45)); [tubes([[(q*.62,y-.72,.1),(q*.62,y-.72,5.1)]],.05,m['altk']) for q in (-2,-1,0,1,2)]; [surf(lambda u,v:(q*.62+.06+.5*u,y-.715,.3+4.6*v),1,1,m['bahar'],.35,2.6) for q in (-2,-1,0,1)]
    for k in range(6): r=1.7*(1-k/6.5); box((0,y-.74,5.25+k*.42+.21),(2*r,.12+.05*k,.42),m['ivory'] if k%2 else m['altk'])
    tubes([[(-2.0,y-.74,.1),(-2.0,y-.74,5.2),(-1.5,y-.74,6.9),(0,y-.74,8.2),(1.5,y-.74,6.9),(2.0,y-.74,5.2),(2.0,y-.74,.1)]],.12,m['altk']); box((0,y-.6,11.4),(9.0,.9,.35),m['mermer'],bevel=.05)
    # minber
    x=8.6; y1=y-.6; n=16
    for k in range(n): box((x,y1-7.6+k*.42,(k+1)*.27/2),(1.3,.42,(k+1)*.27),m['mermer'])
    for s in (-1,1): mesh('yan',[(x+s*.75,y1-8,0),(x+s*.75,y1,0),(x+s*.75,y1,5.6),(x+s*.75,y1-1.2,5.6),(x+s*.75,y1-8,1.3)],[(0,1,2,3,4)],m['mermer']); surf(lambda u,v:(x+s*.80,y1-5.4+4.6*u,.5+2.5*v*(.35+.65*u)),4,1,m['bord'],2,1)
    box((x,y1-.6,4.4),(1.5,1.4,.2),m['mermer']); [box((x+a,y1-.6+b,6.0),(.14,.14,3.0),m['mermer']) for a in (-.65,.65) for b in (-.55,.55)]; box((x,y1-.6,7.6),(1.7,1.6,.25),m['mermer']); lathe([(1.0,7.7),(.95,8.0),(.12,10.6),(0,10.7)],m['kulah'],n=8,c=(x,y1-.6,0),smooth=False); lathe([(0,10.6),(.14,10.7),(.05,11),(.1,11.2),(0,11.6)],m['altk'],n=12,c=(x,y1-.6,0))
    for s in (-1,1): box((x+s*.68,y1-8.1,1.9),(.2,.2,3.8),m['mermer'])
    box((x,y1-8.1,3.9),(1.7,.35,.5),m['mermer'],bevel=.04)
    # müezzin mahfili
    X,Y=-16.5,7.5
    for a in (-3,0,3):
        for b in (-2,2): lathe([(.3,0),(.3,.3),(.17,.4),(.17,2.9),(.32,3.2),(0,3.2)],m['mermer'],n=12,c=(X+a,Y+b,0))
    box((X,Y,3.4),(6.8,4.8,.4),m['mermer'],bevel=.04); [box((X,Y+s*2.3,4.1),(6.7,.12,1.0),m['mermer']) for s in (-1,1)]; [box((X+s*3.3,Y,4.1),(.12,4.6,1.0),m['mermer']) for s in (-1,1)]
def avize(m,z=11.5):
    """altın küre avize ve çevresindeki küçük küreler"""
    r=2.75; ob=[ball((0,0,z),1,m['altk'],bpy.context.scene.collection,s=(r,r,r))]; g=[]
    for j in range(1,12):
        e=-pi/2+pi*j/12; k=max(6,int(30*cos(e))); g+=[[(r*1.0*cos(e)*cos(a),r*1.0*cos(e)*sin(a),z+r*sin(e)),(r*1.045*cos(e)*cos(a),r*1.045*cos(e)*sin(a),z+r*1.045*sin(e))] for a in [2*pi*(q+.5*(j%2))/k for q in range(k)]]
    ob+=[tubes([p for i,p in enumerate(g) if i%3],.17,m['altk'],res=1),tubes([p for i,p in enumerate(g) if i%3==0],.10,m['kure'],res=1)]
    ob.append(tubes([[(r*1.02*cos(e)*cos(a),r*1.02*cos(e)*sin(a),z+r*1.02*sin(e)) for a in np.linspace(0,2*pi,49)] for e in (-.9,-.45,0,.45,.9)],.05,m['altk'],res=1)); ob.append(tubes([[(0,0,z+r),(0,0,ZK+HK)]],.06,m['altk'])); Rr=random.Random(5); T=[]
    for rr,k,zz in ((6.4,18,z+2.6),(8.6,14,z+.8)):
        for i in range(k):
            a=2*pi*(i+.5)/k; q=(rr*cos(a),rr*sin(a),zz+Rr.uniform(-.5,.5)); ob.append(ball(q,1,m['kure'] if (i%5)<3 else m['altk'],bpy.context.scene.collection,s=(.36,)*3)); T.append([q,(q[0],q[1],ZK+.2 if rr<9 else 29)])
    ob.append(tubes(T,.022,m['altk'],res=0)); return ob

# ---------------- kesit ----------------
def kesitle(ext,m,y=0):
    """dış kütleyi y düzleminden kes, içini harim boşluğu kadar oy. ext: nesne listesi"""
    P=mat('kesit',(.60,.53,.44),.8); cc=newcol('kesici'); bpy.context.scene.collection.children.link(cc); sc=bpy.context.scene.collection; e=.12
    def al(o): 
        for k in list(o.users_collection): k.objects.unlink(o)
        cc.objects.link(o); o.hide_render=True
    al(box((0,y-100,40),(300,200,300),P)); al(box((0,0,Z0/2-.2),(2*IW+.1,2*IW+.1,Z0+.44),P)); al(box((0,0,5.6),(2*OW+.1,2*OW+.1,11.9),P)); al(box((0,0,14.3),(2*OW+.1,2*OW+.1,6.2),P)) if False else None
    top=lambda c,r,h=None:al(lathe([(0,Z0-1),(r,Z0-1)]+[(r*cos(k*pi/48),Z0+(h or r)*sin(k*pi/48)) for k in range(24)]+[(0,Z0+(h or r))],P,n=64,c=(c[0],c[1],0)))
    for i in range(4): top((cos(i*pi/2)*CX,sin(i*pi/2)*CX),R+e)
    for _,b,q in eks(): top(q,ER+e)
    for a in (-1,1):
        for b in (-1,1): top((a*21.1,b*21.1),4.2,4.7)
    al(lathe([(0,Z0+R-3),(R+e,Z0+R-3),(R+e,ZK)]+[((R+e)*cos(k*pi/48),ZK+(HK+e)*sin(k*pi/48)) for k in range(1,24)]+[(0,ZK+HK+e)],P,n=96))
    RP=R*math.sqrt(2)+.1; al(lathe([(0,Z0-1),(RP,Z0-1)]+[(RP*cos(k*pi/80),Z0+RP*sin(k*pi/80)) for k in range(21)]+[(0,Z0+RP*sin(pi/4))],P,n=8,a0=pi/8,a1=2*pi+pi/8)) if False else None
    pr=[(math.sqrt(max(0,2*R*R-(R*k/14)**2)),Z0+R*k/14) for k in range(15)]; v=[];f=[];n=96
    for q,z in pr:
        for i in range(n): a=2*pi*i/n; x,yy=q*cos(a),q*sin(a); v.append((max(-R-e,min(R+e,x*1.008)),max(-R-e,min(R+e,yy*1.008)),z))
    for j in range(14): f+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
    f+=[tuple(range(n-1,-1,-1)),tuple(14*n+i for i in range(n))]; al(mesh('pk',v,f,P))
    dg=bpy.context.evaluated_depsgraph_get(); nb=0; oyulacak=[]
    for o in ext:
        if o.type=='EMPTY': 
            if o.location.y<y: bpy.data.objects.remove(o)
            continue
        if o.type not in ('MESH','CURVE'): continue
        ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev); me.transform(o.matrix_world); ys=[w.co.y for w in me.vertices]
        if not ys or max(ys)<=y+.01: bpy.data.objects.remove(o); continue
        n=bpy.data.objects.new('k_'+o.name,me); sc.objects.link(n); bpy.data.objects.remove(o); X=[w.co for w in me.vertices]; ic_=min(abs(w.x) for w in X)<30 and min(w.y for w in X)<30 and min(w.z for w in X)<45 and max(w.z for w in X)>.8
        bm=bmesh.new(); bm.from_mesh(me); kapali=all(len(a.link_faces)==2 for a in bm.edges)
        if kapali and (ic_ or min(ys)<y) and len(bm.faces)<6000 and max(max(w.x for w in X)-min(w.x for w in X),max(ys)-min(ys))>3:
            bm.free(); oyulacak.append(n)
        else:
            if min(ys)<y: bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,y,0),plane_no=(0,1,0),clear_inner=True); bm.to_mesh(me)
            bm.free()
    bb=lambda o:[(min(v.co[k] for v in o.data.vertices),max(v.co[k] for v in o.data.vertices)) for k in range(3)]; KS=[(o,bb(o)) for o in cc.objects]; vl=bpy.context.view_layer
    for n in oyulacak:
        B=bb(n); 
        for o,C in KS:
            if not all(C[k][0]<B[k][1] and B[k][0]<C[k][1] for k in range(3)): continue
            b=n.modifiers.new('k','BOOLEAN'); b.operation='DIFFERENCE'; b.object=o; b.solver='MANIFOLD'; b.material_mode='TRANSFER'; me=bpy.data.meshes.new_from_object(n.evaluated_get(bpy.context.evaluated_depsgraph_get())); n.modifiers.clear(); eski=n.data; n.data=me; bpy.data.meshes.remove(eski); nb+=1
            if not len(me.polygons): break
    for i,n in enumerate(oyulacak): n.location.y=.0045*(i+1)   # üst üste binen kesit yüzleri çakışmasın
    for o in list(cc.objects): bpy.data.objects.remove(o)
    [bpy.data.meshes.remove(q) for q in list(bpy.data.meshes) if q.users==0]; print('OK oyulan',nb)
def biseckt(ob,y=0):
    """iç kabuk: y düzleminin önünü at"""
    dg=bpy.context.evaluated_depsgraph_get()
    for o in ob:
        if o.type=='EMPTY':
            if o.location.y<y+.4: bpy.data.objects.remove(o)
            continue
        if o.type not in ('MESH','CURVE'): continue
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); ys=[w.co.y for w in me.vertices]; bpy.data.objects.remove(o)
        if not ys or max(ys)<=y: continue
        if min(ys)<y:
            bm=bmesh.new(); bm.from_mesh(me); kp=len(bm.faces)<900 and all(len(a.link_faces)==2 for a in bm.edges); g=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,y,0),plane_no=(0,1,0),clear_inner=True)
            if kp: bmesh.ops.triangle_fill(bm,use_beauty=True,edges=[a for a in g['geom_cut'] if isinstance(a,bmesh.types.BMEdge)])
            bm.to_mesh(me); bm.free()
        bpy.context.scene.collection.objects.link(bpy.data.objects.new('ic',me))
KT=[-.75,-6.2,-12.4,-16.6,-20.8]   # kat döşemeleri
def yeralti(m,D=27):
    """üstten alta: kütüphane + konferans salonu, çarşı, iki kat otopark"""
    P=mat('kesit',(.60,.53,.44),.8); W=mat('ywall',(.74,.70,.62),.8); X=31; Rn=random.Random(8); LB=mat('serit',(1,.90,.72),.4,emit=5); AH=mat('ahsap',(.34,.18,.08),.55); GR=mat('gri',(.30,.30,.31),.75); SA=mat('sari',(.85,.55,.04),.6); KD=mat('kadife',(.36,.03,.04),.9); EK_=mat('ekran',(.75,.85,1),.4,emit=1.6)
    for z in KT: box((0,D/2,z-.3),(2*X+1.2,D,.6),P)
    for s in (-1,1): box((s*X,D/2,(KT[0]+KT[-1])/2),(1.2,D,KT[0]-KT[-1]),P)
    zm=(KT[0]+KT[-1]-.6)/2; hz=KT[0]-KT[-1]+.6; [box((q*(X+.55),-.45,zm-.55),(2.3,1.9,hz+1.7),P,bevel=.08) for q in (-1,1)]; box((0,-.45,KT[-1]-.75),(2*X-1.1,1.86,1.5),P,bevel=.08); [box((0,-.25,z-.3),(2*X,1.0,.6),P) for z in KT[1:4]]
    box((0,D,(KT[0]+KT[-1])/2),(2*X,.6,KT[0]-KT[-1]),W); box((0,D/2,(KT[0]+KT[1])/2-.3),(.7,D,KT[0]-KT[1]-.6),P)
    # kütüphane (sol)
    f=KT[1]; box((-15.5,D/2,f+.03),(30,D,.06),mat('parke',(.42,.25,.12),.5)); C=[(.45,.08,.06),(.08,.16,.32),(.10,.26,.16),(.55,.38,.14),(.60,.55,.45),(.25,.10,.20)]; CM=[mat('kit%d'%i,c,.75) for i,c in enumerate(C)]
    def raf(x0,x1,y,h=4.0):
        box(((x0+x1)/2,y+.25,f+h/2),(x1-x0,.06,h),AH); [box((q,y,f+h/2),(.09,.5,h),AH) for q in np.arange(x0,x1+.1,(x1-x0)/max(1,round((x1-x0)/1.8)))]; B={i:([],[]) for i in range(6)}
        for k in range(int(h/.5)+1): box(((x0+x1)/2,y,f+.05+k*.5),(x1-x0,.5,.05),AH)
        for k in range(int(h/.5)):
            q=x0+.1
            while q<x1-.15:
                w=Rn.uniform(.05,.11); hh=Rn.uniform(.28,.42); i=Rn.randrange(6); v,g=B[i]; a=len(v); z=f+.08+k*.5; v+=[(q,y-.2,z),(q+w,y-.2,z),(q+w,y+.15,z),(q,y+.15,z),(q,y-.2,z+hh),(q+w,y-.2,z+hh),(q+w,y+.15,z+hh),(q,y+.15,z+hh)]; g+=[(a,a+1,a+5,a+4),(a+4,a+5,a+6,a+7),(a+1,a+2,a+6,a+5),(a+3,a,a+4,a+7)]; q+=w+.01 if Rn.random()<.95 else .4
        [mesh('kitap',v,g,CM[i]) for i,(v,g) in B.items() if v]
    raf(-29.8,-1,14); raf(-29.8,-22.5,6.5,3.2); raf(-9,-1,6.5,3.2)
    for x in (-19.5,-13):
        box((x,3.6,f+1.0),(4.6,1.6,.1),AH); [box((x+a,3.6+b,f+.5),(.1,.1,1),AH) for a in (-2.1,2.1) for b in (-.6,.6)]
        for a in (-1.2,1.2): lathe([(.16,0),(.03,.05),(.03,.5),(.24,.5),(.13,.72)],m['altk'],n=14,c=(x+a,3.6,f+1.05)); ball((x+a,3.6,f+1.55),1,m['kure'],bpy.context.scene.collection,s=(.1,)*3)
        for a in (-1.6,0,1.6): box((x+a,2.2,f+.55),(.6,.6,.1),KD); box((x+a,1.93,f+.95),(.6,.07,.8),AH)
    # konferans salonu (sağ): sahne solda, basamaklı koltuklar
    box((4.0,D/2,f+.45),(6.4,D,.9),AH); box((1.0,12,f+2.95),(.2,14,3.2),EK_) ; mesh('ekr',[(2.4,14,f+1.2),(7.4,14,f+1.2),(7.4,14,f+4.3),(2.4,14,f+4.3)],[(0,1,2,3)],EK_); box((5.2,4.5,f+1.5),(.8,.6,1.2),AH); box((15.5,14.4,(f+KT[0])/2-.3),(30,.3,4.8),KD)
    for k in range(11):
        x=9.2+k*1.9; h=.05+k*.24; box((x+.4,7.2,f+h/2),(1.9,14.2,h),GR)
        for j in range(12): y=.9+j*1.1; box((x+.1,y,f+h+.42),(.75,.85,.22),KD,bevel=.05); box((x+.5,y,f+h+.85),(.2,.85,.95),KD,bevel=.06)
    # çarşı
    f=KT[2]; box((0,D/2,f+.03),(60,D,.06),mat('gran',(.62,.58,.52),.18)); T=[(.65,.10,.07),(.06,.30,.42),(.10,.36,.18),(.75,.45,.06),(.42,.12,.34),(.08,.10,.14)]
    for i in range(6):
        x=-25+i*10; box((x,8.6,f+4.1),(9.0,.5,1.0),mat('tab%d'%i,T[i],.5)); box((x,8.3,f+4.1),(3.6,.1,.34),m['kure']); box((x-4.75,10,f+2.8),(.5,4,5.4),m['beyaz']); mesh('vit',[(x-4.4,8.8,f+.3),(x-1.2,8.8,f+.3),(x-1.2,8.8,f+3.5),(x-4.4,8.8,f+3.5)],[(0,1,2,3)],mat('vcam',(.8,.9,.95),.05,alpha=.12)); box((x,13.5,f+2.8),(9,.3,5.4),mat('arka%d'%(i%2),((.80,.72,.58),(.72,.76,.76))[i%2],.8)); box((x,12.5,f+4.9),(7.5,.5,.1),LB)
        U={k:([],[]) for k in range(6)}
        for k in range(4):
            box((x,12.9,f+.6+k*.8),(8.2,.8,.07),m['beyaz']); q=x-4
            while q<x+3.9: w=Rn.uniform(.2,.5); hh=Rn.uniform(.3,.6); v,g=U[Rn.randrange(6)]; a=len(v); z=f+.64+k*.8; v+=[(q,12.6,z),(q+w,12.6,z),(q+w,13.1,z),(q,13.1,z),(q,12.6,z+hh),(q+w,12.6,z+hh),(q+w,13.1,z+hh),(q,13.1,z+hh)]; g+=[(a,a+1,a+5,a+4),(a+4,a+5,a+6,a+7),(a+1,a+2,a+6,a+5),(a+3,a,a+4,a+7)]; q+=w+.08
        [mesh('mal',v,g,mat('mal%d'%k,T[k],.6)) for k,(v,g) in U.items() if v]
        box((x+1.6,10.2,f+.55),(2.4,.8,1.1),AH,bevel=.04)
    for i in range(5): x=-20+i*10; box((x,4.2,f+.25),(2.4,.8,.5),AH,bevel=.04); lathe([(0,0),(.5,0),(.62,.9),(.5,.9),(.45,.7),(0,.7)],m['beyaz'],n=20,c=(x+2.2,4.2,f)); [ball((x+2.2+Rn.uniform(-.35,.35),4.2+Rn.uniform(-.35,.35),f+1.2+Rn.uniform(0,.6)),1,mat('yap',(.06,.20,.05),.7),bpy.context.scene.collection,s=(.36,.36,.34)) for _ in range(7)]
    # otopark
    F=filo()
    for q in (3,4):
        f=KT[q]; box((0,D/2,f+.02),(60,D,.05),mat('oto',(.20,.20,.21),.35)); 
        for i in range(21): x=-28.5+i*2.85; box((x,4.2,f+.06),(.12,5.2,.03),SA); 
        for i in range(20):
            if Rn.random()<.82: inst(F[Rn.randrange(8)],(-27.1+i*2.85,4.3,f+.05),pi/2 if Rn.random()<.35 else -pi/2)
            if Rn.random()<.8: inst(F[Rn.randrange(8)],(-27.1+i*2.85,18,f+.05),pi/2)
        for i in range(7): x=-25.65+i*8.55; box((x,8.4,f+1.8),(.8,.8,3.6),m['beyaz']); box((x,8.4,f+.7),(.84,.84,.9),SA)
        for x in range(-24,28,8): box((x,6,KT[q-1]-.72),(4.2,.18,.10),LB)
    for z0 in (KT[0],KT[1]):
        for x in range(-26,30,7): 
            if abs(x)>1.5: box((x,5,z0-.68),(3.4,.4,.08),LB)
