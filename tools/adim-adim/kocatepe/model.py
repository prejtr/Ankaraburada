"""Kocatepe Camii. 1 birim=1 m, z=0 teras. Harim merkezi (0,0), avlu -y yönünde, platform altta."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import city
from city import *
from araba import filo
R0=12.9; ZD=30.2; HW=30.5; HH=19.5   # ana kubbe yarıçapı, kasnak tabanı, harim yarım genişlik, duvar
KAP=False   # kesit için: kütleler kapalı katı üretilir
def KM():
    m=M(); m.update(tas=mat('tas',(.8,.78,.73),.7,tex='concrete_wall_004',scale=.1,tint=(2.95,2.82,2.55),bump=.2),beyaz=mat('beyaz',(.70,.68,.64),.6),kursun=mat('kursun',(.085,.125,.18),.62,.1),derz2=mat('derz2',(.045,.07,.105),.7),kulah=mat('kulah',(.045,.05,.06),.5,.2),mer=mat('mer',(.80,.79,.77),.5,tex='concrete_wall_004',scale=.05,tint=(2.9,2.86,2.78),bump=.15),dos2=mat('dos2',(.17,.165,.14),.85,tex='concrete_wall_004',scale=.05,tint=(.80,.78,.66),bump=.2),kapi=mat('kapi',(.02,.16,.10),.5),ortu=mat('ortu',(.40,.34,.25),.9),cam=mat('kcam',(.035,.055,.08),.12),alt=mat('alt',(1,.62,.16),.28,.85),
      dos=mat('dos',(.56,.54,.50),.7,tex='concrete_wall_004',scale=.06,tint=(2.5,2.4,2.2),bump=.2),kon=mat('kon',(.42,.40,.37),.85),asf=mat('asf',(.06,.06,.065),.9),hali=mat('hali',(.36,.05,.04),.95),mavi=mat('mavi',(.08,.20,.38),.45),trv=mat('trv',(.66,.57,.44),.6)); m['grass']=mat('zeminm',(.09,.105,.06),.95,tex='concrete_wall_004',scale=.03,tint=(.42,.50,.27),bump=.2); return m
def kubbe(c,r,m,h=None,a0=0,a1=2*pi,n=72,alem=True,dilim=True,col=None):
    """kurşun kaplı kubbe; h: yükseklik (basıklık)"""
    h=h or r*.92; pr=[(r*1.04,0),(r*1.04,.18),(r,.22)]+[(r*cos(t*pi/2/14),.22+h*sin(t*pi/2/14)) for t in range(1,15)]; pr[-1]=(0,.22+h)
    o=[lathe([(0,0)]+pr,m['kursun'],n=n,c=c,sharp=60,col=col) if KAP else lathe(pr,m['kursun'],n=n,a0=a0,a1=a1,c=c,sharp=60,col=col)]
    if dilim: k=max(16,int(r*3.4)); k=round(k*(a1-a0)/(2*pi)); o.append(tubes([[(c[0]+(r+.03)*cos(t*pi/2/14)*cos(a),c[1]+(r+.03)*cos(t*pi/2/14)*sin(a),c[2]+.24+h*sin(t*pi/2/14)) for t in range(0,14)] for a in [a0+(a1-a0)*(i+.5)/k for i in range(k)]],max(.04,r*.007),m['derz2'],col=col,res=1))
    if alem: z=c[2]+h+.2; s=max(.45,r*.085); o.append(lathe([(0,0),(s*.55,.1*s),(s*.2,.5*s),(s*.62,1.1*s),(s*.15,1.7*s),(s*.42,2.2*s),(s*.1,2.7*s),(s*.07,3.9*s),(0,4*s)],m['alt'],n=16,c=(c[0],c[1],z),col=col))
    return o
def kemerpen(P,w,h,yon,m,t=.22,cer=True,col=None):
    """kemerli pencere: P taban ortası, yon dışa bakan birim vektör"""
    ux,uy=-yon[1],yon[0]; r=w/2; K=[(-r,0),(r,0)]+[(r*cos(a*pi/10),h-r+r*sin(a*pi/10)) for a in range(11)]
    def lev(K,o,mm): v=[(P[0]+ux*a+yon[0]*o,P[1]+uy*a+yon[1]*o,P[2]+b) for a,b in K]; mesh('pen',v,[tuple(range(len(v)))],mm,col=col)
    lev(K,.05,m['cam'])
    if cer:
        q=[(P[0]+ux*a+yon[0]*.06,P[1]+uy*a+yon[1]*.06,P[2]+b) for a,b in K[1:]+[K[0]]]; tubes([q+[q[0]]],w*.055+.03,m['beyaz'],col=col,res=1)
def kasnak(c,r,z0,z1,n,m,w,a0=0,a1=2*pi,pay=True,col=None):
    """pencereli kubbe kasnağı + payandalar"""
    lathe([(0,z0),(r,z0),(r,z1-.35),(r+.35,z1-.3),(r+.35,z1),(0,z1)],m['tas'],n=96,a0=0 if KAP else a0,a1=2*pi if KAP else a1,c=(c[0],c[1],0),col=col)
    for i in range(n):
        a=a0+(a1-a0)*(i+.5)/n; d=(cos(a),sin(a)); kemerpen((c[0]+d[0]*r,c[1]+d[1]*r,z0+(z1-z0)*.16),w,(z1-z0)*.66,d,m,col=col)
        if pay: b=a0+(a1-a0)*i/n; e=(cos(b),sin(b)); box((c[0]+e[0]*(r+.25),c[1]+e[1]*(r+.25),(z0+z1)/2-.1),(1.1,w*.42,(z1-z0)-.5),m['tas'],rz=b,col=col)
def minare(m,x,y,H=88,col=None):
    c=(x,y,0); T=lambda pr,mm,n=32: lathe(pr,mm,n=n,c=c,col=col,sharp=25)
    box((x,y,8),(5.6,5.6,16),m['tas'],col=col); box((x,y,16.2),(6.0,6.0,.4),m['beyaz'],col=col); T([(0,16.4),(2.75,16.4),(1.62,21.5),(0,21.5)],m['tas'],8); zs=[21.5,36.5,47,58]; rs=[1.42,1.36,1.28,1.14]
    for i in range(4):
        z0=zs[i]; z1=zs[i+1] if i<3 else 69.5; r=rs[i]; T([(0,z0),(r,z0),(r,z1),(0,z1)],m['beyaz'])
        tubes([[(x+(r+.02)*cos(a*pi/10),y+(r+.02)*sin(a*pi/10),z0+.3),(x+(r+.02)*cos(a*pi/10),y+(r+.02)*sin(a*pi/10),z1-(3 if i<3 else .5))] for a in range(20)],.10,m['tas'],col=col,res=1)
        if i<3:   # mukarnaslı şerefe
            q=[(r,z1-3.0)]
            for k in range(5): q+=[(r+.25*(k+1),z1-3.0+.55*k+.28),(r+.25*(k+1),z1-3.0+.55*(k+1))]
            T(q+[(r+1.38,z1-.2),(r+1.38,z1+.05),(0,z1+.05)],m['beyaz']); T([(r+1.26,z1),(r+1.26,z1+1.1),(r+1.36,z1+1.1),(r+1.36,z1)],m['tas']); box((x,y-r-.0,z1+1.1),(.8,.12,2),m['cam'],col=col)
    T([(0,69.3),(1.42,69.3),(1.46,69.9),(1.24,70.1),(.10,H-3.0),(0,H-3)],m['kulah']); T([(0,0),(.32,.1),(.12,.6),(.36,1.1),(.09,1.6),(.05,3),(0,3.05)],m['alt'],12) if False else lathe([(0,0),(.34,.15),(.12,.7),(.30,1.15),(.08,1.6),(.05,3),(0,3.05)],m['alt'],n=12,c=(x,y,H-3.1),col=col)
def duvar(m,hx0,hx1,hy0,hy1,z0,z1,sira,ad=True,yuz='NSEW',kor=.7,cat=False):
    """dikdörtgen kütle + pencere sıraları [(z,w,h,adım)]"""
    box(((hx0+hx1)/2,(hy0+hy1)/2,(z0+z1)/2),(hx1-hx0,hy1-hy0,z1-z0),m['tas']); box(((hx0+hx1)/2,(hy0+hy1)/2,z1+.2),(hx1-hx0+kor,hy1-hy0+kor,.4),m['beyaz']); cat and box(((hx0+hx1)/2,(hy0+hy1)/2,z1+.5),(hx1-hx0-.6,hy1-hy0-.6,.25),m['kursun'])
    for z,w,h,st in sira:
        for f in yuz:
            L=(hx1-hx0) if f in 'NS' else (hy1-hy0); n=max(1,int((L-3)/st)); 
            for i in range(n):
                u=-(n-1)*st/2+i*st; P,d=dict(S=(((hx0+hx1)/2+u,hy0,z),(0,-1)),N=(((hx0+hx1)/2+u,hy1,z),(0,1)),W=((hx0,(hy0+hy1)/2+u,z),(-1,0)),E=((hx1,(hy0+hy1)/2+u,z),(1,0)))[f]; kemerpen(P,w,h,d,m)
def korkuluk(m,x0,x1,y0,y1,z):
    """çatı kenarı mermer korkuluk"""
    for (a,b,c,d) in ((x0,y0,x1,y0),(x0,y1,x1,y1),(x0,y0,x0,y1),(x1,y0,x1,y1)):
        L=math.hypot(c-a,d-b); box(((a+c)/2,(b+d)/2,z+1.05),(abs(c-a)+.3,abs(d-b)+.3,.18),m['beyaz']); n=int(L/1.1); v=[]
        tubes([[(a+(c-a)*i/n,b+(d-b)*i/n,z),(a+(c-a)*i/n,b+(d-b)*i/n,z+1)] for i in range(n+1)],.11,m['beyaz'],res=0)
def harim(m):
    duvar(m,-HW,HW,-HW,HW,0,15.0,[(1.2,1.7,3.4,4.1),(7.0,1.7,4.6,4.1)],cat=True); korkuluk(m,-HW,HW,-HW,HW,15.3)
    duvar(m,-26.6,26.6,-26.6,26.6,15.0,HH,[(16.0,1.3,2.6,3.6)],cat=True)
    for s in (-1,1):   # yan galeriler: revak + eğik kurşun çatı + uç kuleleri
        x0=HW; x1=HW+6.2; L=19.0; zc=9.6
        box((s*(x0+1.2),0,zc/2),(2.4,2*L,zc),m['tas']); box((s*(x0+x1)/2,0,5.0),(x1-x0,2*L,.5),m['beyaz'])
        n=9
        for i in range(n+1): y=-L+.5+i*(2*L-1)/n; box((s*(x1-.35),y,4.8),(.7,.8,9.6),m['beyaz'])
        for i in range(n):
            y=-L+.5+(i+.5)*(2*L-1)/n; w=(2*L-1)/n-.8
            for zb,zt in ((0,4.75),(5.25,9.6)):
                hs=zt-w/2-.35; K=[(-w/2,zt),(-w/2,hs)]+[(-w/2*cos(t*pi/12),hs+w/2*sin(t*pi/12)) for t in range(1,12)]+[(w/2,hs),(w/2,zt)]; v=[(s*(x1-o),y+a,z) for o in (.1,.6) for a,z in K]; k=len(K)
                f=[]
                for j in range(1,k-2): q=0 if j<k//2 else k-1; f+=[(q,j,j+1),(q+k,j+k+1,j+k)]; f.append((j,j+k,j+k+1,j+1))
                f+=[(0,k//2,k-1),(k,2*k-1,k+k//2)]; mesh('rk',v,f,m['beyaz'])
            kemerpen((s*(x0+2.4),y,.4),1.8,3.6,(s,0),m); kemerpen((s*(x0+2.4),y,5.6),1.6,3.2,(s,0),m)
        mesh('sacak',[(s*(x1+.7),-L-.4,zc),(s*(x1+.7),L+.4,zc),(s*x0,L+.4,14.2),(s*x0,-L-.4,14.2),(s*(x1+.7),-L-.4,zc-.35),(s*(x1+.7),L+.4,zc-.35),(s*x0,L+.4,zc-.35),(s*x0,-L-.4,zc-.35)],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)],m['kursun'])
        for q in (-1,1):
            c=(s*(HW+3.0),q*(L+2.6)); lathe([(0,0),(3.0,0),(3.0,14.6),(3.3,14.8),(3.3,15.2),(0,15.2)],m['tas'],n=8,a0=pi/8,a1=2*pi+pi/8,c=(*c,0),smooth=False)
            for z in (1.5,7.0): kemerpen((c[0]+s*2.78,c[1],z),1.2,3.2,(s,0),m)
            kasnak(c,2.1,15.2,17.0,8,m,.7,pay=False); kubbe((*c,17.0),2.1,m,h=1.7,dilim=False,alem=False)
def yarim(m,i):
    """yarım kubbe i: 0 doğu,1 kuzey,2 batı,3 güney"""
    a=i*pi/2; d=(cos(a),sin(a)); c=(d[0]*R0,d[1]*R0); r=R0-.4
    kasnak(c,r,HH,24.0,15,m,1.15,a-pi/2,a+pi/2); kubbe((c[0],c[1],24.0),r-.1,m,h=7.6,a0=a-pi/2,a1=a+pi/2,alem=False)
    for s in (-1,1):   # eksedralar
        b=a+s*.92; q=(c[0]+cos(b)*r*.98,c[1]+sin(b)*r*.98); kasnak(q,4.6,HH-1.5,HH+1.6,7,m,1.0,b-pi/2,b+pi/2,pay=False); kubbe((q[0],q[1],HH+1.6),4.6,m,h=3.6,a0=b-pi/2,a1=b+pi/2,alem=False)
def govde(m):
    """ana kubbeyi taşıyan kare kaide, basamaklı kemer sırtları ve ağırlık kuleleri"""
    w=R0+1.0; box((0,0,(HH+ZD)/2),(2*w,2*w,ZD-HH),m['tas']); box((0,0,ZD+.06),(2*w-.4,2*w-.4,.2),m['kursun'])
    for i in range(4):
        a=i*pi/2; d=(cos(a),sin(a)); u=(-d[1],d[0])
        for q in range(6):   # basamak basamak inen kurşun sırt
            z=ZD+.3-q*.95; h=w*math.sqrt(max(0,1-((z-24.0)/(ZD+1.6-24.0))**2)); rr=w+.35+q*.42
            K=[(-h+2*h*t/10) for t in range(11)]; c=(d[0]*(rr/2+w/2-.2),d[1]*(rr/2+w/2-.2)); L=2*max(3.5,w*.55+q*1.5)
            box((d[0]*(w+q*.42),d[1]*(w+q*.42),z-.3),(.9,min(L,2*w),.8),m['kursun'] if q%2 else m['beyaz'],rz=a)
    for sx in (-1,1):
        for sy in (-1,1):
            c=(sx*(w+.2),sy*(w+.2)); lathe([(0,HH),(2.3,HH),(2.3,ZD+1.6),(2.55,ZD+1.8),(2.55,ZD+2.1),(0,ZD+2.1)],m['tas'],n=8,a0=pi/8,a1=2*pi+pi/8,c=(*c,0),smooth=False)
            for k in range(8): b=k*pi/4; kemerpen((c[0]+cos(b)*2.14,c[1]+sin(b)*2.14,ZD-1.8),.6,2.2,(cos(b),sin(b)),m)
            kubbe((*c,ZD+2.1),2.25,m,h=1.9,dilim=False,alem=False)
def anakubbe(m): kasnak((0,0),R0+.2,ZD,ZD+3.9,36,m,1.05); kubbe((0,0,ZD+3.9),R0+.35,m,h=9.6)
def koseler(m):
    for sx in (-1,1):
        for sy in (-1,1): c=(sx*21.4,sy*21.4); lathe([(0,HH),(5.6,HH),(5.6,HH+1.6),(0,HH+1.6)],m['tas'],n=8,a0=pi/8,a1=2*pi+pi/8,c=(*c,0),smooth=False); kasnak(c,4.7,HH+1.6,HH+3.6,14,m,.8,pay=False); kubbe((*c,HH+3.6),4.7,m,h=3.5,alem=False)
YA=-HW-41
def avlu(m,ortu=True):
    """revaklı avlu; 26 kubbe. parca: listeye kubbe gruplarını ekler"""
    X=HW; y1=-HW; y0=YA; w=7.0; H=11.2
    for s in (-1,1): duvar(m,min(s*X,s*(X-.8)),max(s*X,s*(X-.8)),y0,y1,0,H+1.4,[(1.4,1.2,2.6,5.2),(8.3,1.2,2.2,5.2)],yuz='E' if s>0 else 'W',kor=.4)
    duvar(m,-X+.8,X-.8,y0,y0+.8,0,H+1.4,[(1.4,1.2,2.6,5.2),(8.3,1.2,2.2,5.2)],yuz='S',kor=.4)
    xs=[-X+w/2+i*(2*X-w)/8 for i in range(9)]; ys=[y0+w/2+j*(y1-y0-w)/5 for j in range(6)]
    P=[(x,ys[0]) for x in xs]+[(x,ys[-1]) for x in xs]+[(s,y) for y in ys[1:-1] for s in (xs[0],xs[-1])]+[]
    P+= [((xs[3]+xs[4])/2,ys[0]-0.0)] if False else []
    box((0,y0+w/2+.2,H+.7),(2*X-1.0,w-.4,1.36),m['tas']); box((0,y1-w/2,H+.7),(2*X-1.0,w,1.36),m['tas']); [box((s*(X-w/2-.25),(y0+y1)/2,H+.7),(w-.5,y1-y0-2*w,1.36),m['tas']) for s in (-1,1)]
    box((0,y0+w/2+.3,H+1.5),(2*X-1.6,w-.8,.25),m['kursun']); box((0,y1-w/2,H+1.5),(2*X-1.6,w-.6,.25),m['kursun']); [box((s*(X-w/2-.3),(y0+y1)/2,H+1.5),(w-1,y1-y0-2*w+1,.25),m['kursun']) for s in (-1,1)]
    out=[]
    for x,y in P+[(-3.6,y0+w/2+.0)][:0]:
        b=set(bpy.context.scene.collection.objects); big=False
        lathe([(0,H+1.4),(3.15,H+1.4),(3.15,H+1.95),(0,H+1.95)],m['kursun'],n=8,a0=pi/8,a1=2*pi+pi/8,c=(x,y,0),smooth=False); kubbe((x,y,H+1.95),2.95,m,h=2.0,n=8 if False else 48); out.append(((x,y),[o for o in bpy.context.scene.collection.objects if o not in b]))
    # iç kemerler
    def kemerdizi(p,q,n):
        d=Vector(q)-Vector(p); L=d.length/n; u=d.normalized(); v=Vector((-u.y,u.x,0))
        for i in range(n+1): c=Vector(p)+u*L*i; lathe([(.68,0),(.68,.3),(.44,.45),(.40,7.4),(.68,7.9),(.68,8.3),(0,8.3)],m['beyaz'],n=16,c=tuple(c))
        for i in range(n):
            a=Vector(p)+u*(L*i+.45); W=L-.9; K=[(0,H),(0,8.3)]+[(W/2-W/2*cos(t*pi/16),8.3+2.3*sin(t*pi/16)**.85) for t in range(17)]+[(W,H)]; vv=[]
            for o in (-.4,.4): vv+=[tuple(a+u*k+v*o+Vector((0,0,z))) for k,z in K]
            k=len(K); fs=[]
            for j in range(2,18): 
                fs.append((j,j+1,j+1+k,j+k))
            top=lambda j:(0 if j<10 else 0)
            for o in (0,k):
                fs.append((0+o,1+o,2+o)); [fs.append((0+o,j+o,j+1+o)) if j<10 else fs.append((k-1+o,j+o,j+1+o)) for j in range(2,18)]; fs.append((0+o,10+o,k-1+o))
            mesh('kemerd',vv,fs,m['tas'])
            box(tuple(a-u*.45+Vector((0,0,(8.3+H)/2))),(.9,.8,H-8.3),m['tas'],rz=math.atan2(u.y,u.x))
    a,b,c,d=-X+w,X-w,y0+w,y1-w; kemerdizi((a,c,0),(b,c,0),6); kemerdizi((a,d,0),(b,d,0),6); kemerdizi((a,c,0),(a,d,0),4); kemerdizi((b,c,0),(b,d,0),4)
    box((0,(y0+y1)/2,.03),(2*X-1,y1-y0-1,.06),m['trv']); 
    # avlu kapıları: ön ve yanlarda mermer taçkapı, yeşil kapı, basamak
    for (px,py,d) in ((0,y0,(0,-1)),(X,(y0+y1)/2+6,(1,0)),(-X,(y0+y1)/2+6,(-1,0))):
        u=(-d[1],d[0]); a=math.atan2(d[1],d[0]); q=lambda o:(px+d[0]*o,py+d[1]*o)
        box((*q(.25),5.8),(1.1,5.6,11.6),m['mer'],rz=a,bevel=.05); kemerpen((*q(.82),1.0),3.0,7.6,d,m); box((*q(.86),2.7),(.16,2.3,3.4),m['kapi'],rz=a)
        for k in range(6): box((*q(.8+(6-k)*.55),.17*(k+.5)),((6-k)*1.1,8.5+(6-k)*1.1,.17),m['mer'],rz=a)
    if ortu: box((0,(y0+y1)/2,H+2.6),(2*X-2*w+1.5,y1-y0-2*w+1.5,.35),m['ortu']); [box((x,(y0+y1)/2+t*(y1-y0-2*w)/2,H+2.0),(.3,.3,1.2),m['steel']) for x in (-20,-10,0,10,20) for t in (-1,1)]
    # şadırvan
    lathe([(0,0),(3.2,0),(3.2,1.1),(2.9,1.1),(2.9,.8),(0,.8)],m['beyaz'],n=12,c=(0,(y0+y1)/2,0)); 
    for i in range(8): z=i*pi/4; lathe([(.16,0),(.16,4.2)],m['beyaz'],n=10,c=(3.4*cos(z),(y0+y1)/2+3.4*sin(z),0))
    lathe([(0,4.2),(4.1,4.2),(4.1,4.6),(0,4.6)],m['beyaz'],n=8,c=(0,(y0+y1)/2,0)); kubbe((0,(y0+y1)/2,4.6),3.5,m,h=2.4)
    return out
def car(m,col,taxi=False):
    c=newcol('car'); b=mat('car%s'%(col,),col,.25,.1); W=mat('tyre',(.02,.02,.02),.8); hl=mat('hl',(1,.9,.7),.3,emit=5); tl=mat('tl',(.9,.02,.01),.3,emit=2.5)
    box((0,0,.78),(5.0,2.1,.72),b,bevel=.22,col=c); box((-.2,0,1.36),(2.7,1.8,.75),mat('cg',(.03,.05,.07),.08),bevel=.28,col=c); box((-.2,0,1.72),(2.0,1.6,.12),b,bevel=.05,col=c)
    for x in (-1.6,1.55):
        for y in (-.98,.98):
            o=lathe([(0,-.14),(.44,-.14),(.44,.14),(0,.14)],W,n=24,col=c); o.rotation_euler[0]=pi/2; o.location=(x,y,.44)
            o=lathe([(0,-.16),(.24,-.16),(.24,.16),(0,.16)],m['steel'],n=16,col=c); o.rotation_euler[0]=pi/2; o.location=(x,y,.44)
    for y in (-.7,.7): box((2.5,y,.85),(.06,.4,.2),hl,col=c); box((-2.5,y,.85),(.06,.4,.2),tl,col=c)
    if taxi: box((-.2,0,1.9),(.35,.8,.25),mat('tx',(1,.8,.2),.4,emit=1.5),col=c)
    return c
PX=(-52,102); PY=(YA-14,58); PH=13.0
def platform(m,on=True):
    x0,x1=PX; y0,y1=PY; cx,cy=(x0+x1)/2,(y0+y1)/2; box((cx,cy,-.35),(x1-x0,y1-y0,.7),m['dos2']); None
    box((68,14,.02),(66,86,.1),m['mer']); tubes([[(35.2,-29+i*4.3,.08),(101,-29+i*4.3,.08)] for i in range(21)]+[[(35.2+i*4.4,-29,.08),(35.2+i*4.4,57,.08)] for i in range(16)],.03,m['dos'],res=0)
    for (a,b,c,d) in ((x0,y0,x1,y0),(x0,y1,x1,y1),(x0,y0,x0,y1),(x1,y0,x1,y1)): box(((a+c)/2,(b+d)/2,.25),(abs(c-a)+.5,abs(d-b)+.5 if b==d else abs(d-b)-.5,.5),m['mer'])
    # çevre yolu, kaldırım, park etmiş arabalar (meydan yerle bir)
    for (a,b,w,d) in ((cx,y0-9,x1-x0+36,9),(cx,y1+9,x1-x0+36,9),(x0-9,cy,9,y1-y0+27),(x1+9,cy,9,y1-y0+27)): box((a,b,-.42+(.012 if w>d else 0)),(w,d,.12),m['asf'])
    for (a,b,w,d) in ((cx,y0-2.3,x1-x0+9,4.4),(cx,y1+2.3,x1-x0+9,4.4),(x0-2.3,cy,4.4,y1-y0),(x1+2.3,cy,4.4,y1-y0)): box((a,b,-.28+(.012 if w>d else 0)),(w,d,.24),m['kon'])
    C=filo(); R=random.Random(6)
    for i in range(22): R.random()<.75 and inst(C[(i*5)%8],(x0+4+i*5.7,y0-6.0,-.36),0)
    for i in range(20): R.random()<.75 and inst(C[(i*3+1)%8],(x1+6.2,y0+4+i*5.7,-.36),pi/2)
    for i in range(6): inst(C[(i*5)%8],(x0+R.uniform(0,150),y0-(10.8 if i%2 else 8.6),-.36),pi if i%2 else 0)
    mesh('sundurma',[(40,58.5,4.2),(100,58.5,4.2),(100,52,3.4),(40,52,3.4)],[(0,1,2,3)],m['kursun']); [box((42+i*8,s,1.8),(.4,.4,3.6),m['beyaz']) for i in range(8) for s in (53,57.5)]
def cami(m): harim(m); koseler(m); govde(m); [yarim(m,i) for i in range(4)]; anakubbe(m); o=avlu(m); [minare(m,sx*(HW+1.5),sy*(HW+1.5)) for sx in (-1,1) for sy in (-1,1)]; platform(m); return o
