"""Kocatepe Camii. 1 birim=1 m, z=0 teras. Harim merkezi (0,0), avlu -y yönünde, platform altta."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import city
from city import *
R0=12.9; ZD=31.5; HW=30.5; HH=19.5   # ana kubbe yarıçapı, kasnak tabanı, harim yarım genişlik, duvar
def KM():
    m=M(); m.update(tas=mat('tas',(.8,.78,.73),.7,tex='concrete_wall_004',scale=.1,tint=(3.3,3.12,2.8),bump=.2),beyaz=mat('beyaz',(.80,.78,.74),.55),kursun=mat('kursun',(.105,.14,.19),.45,.35),cam=mat('kcam',(.035,.055,.08),.12),alt=mat('alt',(1,.62,.16),.28,.85),
      dos=mat('dos',(.56,.54,.50),.7,tex='concrete_wall_004',scale=.06,tint=(2.5,2.4,2.2),bump=.2),kon=mat('kon',(.42,.40,.37),.85),asf=mat('asf',(.06,.06,.065),.9),hali=mat('hali',(.36,.05,.04),.95),mavi=mat('mavi',(.08,.20,.38),.45),trv=mat('trv',(.66,.57,.44),.6)); return m
def kubbe(c,r,m,h=None,a0=0,a1=2*pi,n=72,alem=True,dilim=True,col=None):
    """kurşun kaplı kubbe; h: yükseklik (basıklık)"""
    h=h or r*.92; pr=[(r*1.04,0),(r*1.04,.18),(r,.22)]+[(r*cos(t*pi/2/14),.22+h*sin(t*pi/2/14)) for t in range(1,15)]; pr[-1]=(0,.22+h)
    o=[lathe(pr,m['kursun'],n=n,a0=a0,a1=a1,c=c,sharp=60,col=col)]
    if dilim: k=max(12,int(r*2.6)); k=round(k*(a1-a0)/(2*pi)); o.append(tubes([[(c[0]+(r+.03)*cos(t*pi/2/14)*cos(a),c[1]+(r+.03)*cos(t*pi/2/14)*sin(a),c[2]+.24+h*sin(t*pi/2/14)) for t in range(0,14)] for a in [a0+(a1-a0)*(i+.5)/k for i in range(k)]],max(.035,r*.006),m['kursun'],col=col,res=1))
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
    lathe([(0,z0),(r,z0),(r,z1-.35),(r+.35,z1-.3),(r+.35,z1),(0,z1)],m['tas'],n=96,a0=a0,a1=a1,c=(c[0],c[1],0),col=col)
    for i in range(n):
        a=a0+(a1-a0)*(i+.5)/n; d=(cos(a),sin(a)); kemerpen((c[0]+d[0]*r,c[1]+d[1]*r,z0+(z1-z0)*.16),w,(z1-z0)*.66,d,m,col=col)
        if pay: b=a0+(a1-a0)*i/n; e=(cos(b),sin(b)); box((c[0]+e[0]*(r+.25),c[1]+e[1]*(r+.25),(z0+z1)/2-.1),(1.1,w*.42,(z1-z0)-.5),m['tas'],rz=b,col=col)
def minare(m,x,y,H=88,col=None):
    c=(x,y,0); T=lambda pr,mm,n=32: lathe(pr,mm,n=n,c=c,col=col,sharp=25)
    T([(0,0),(2.75,0),(2.75,15.5),(2.6,16),(1.75,21),(0,21)],m['tas'],16); zs=[21,37.5,50.5,61.5]; rs=[1.6,1.5,1.4,1.28]
    for i in range(4):
        z0=zs[i]; z1=zs[i+1] if i<3 else 69.5; r=rs[i]; T([(0,z0),(r,z0),(r,z1),(0,z1)],m['beyaz'])
        tubes([[(x+(r+.02)*cos(a*pi/10),y+(r+.02)*sin(a*pi/10),z0+.3),(x+(r+.02)*cos(a*pi/10),y+(r+.02)*sin(a*pi/10),z1-(3 if i<3 else .5))] for a in range(20)],.10,m['tas'],col=col,res=1)
        if i<3:   # mukarnaslı şerefe
            q=[(r,z1-3.0)]
            for k in range(5): q+=[(r+.25*(k+1),z1-3.0+.55*k+.28),(r+.25*(k+1),z1-3.0+.55*(k+1))]
            T(q+[(r+1.38,z1-.2),(r+1.38,z1+.05),(0,z1+.05)],m['beyaz']); T([(r+1.26,z1),(r+1.26,z1+1.1),(r+1.36,z1+1.1),(r+1.36,z1)],m['tas']); box((x,y-r-.0,z1+1.1),(.8,.12,2),m['cam'],col=col)
    T([(0,69.3),(1.6,69.3),(1.65,69.9),(1.42,70.1),(.10,H-3.0),(0,H-3)],m['kursun']); T([(0,0),(.32,.1),(.12,.6),(.36,1.1),(.09,1.6),(.05,3),(0,3.05)],m['alt'],12) if False else lathe([(0,0),(.34,.15),(.12,.7),(.30,1.15),(.08,1.6),(.05,3),(0,3.05)],m['alt'],n=12,c=(x,y,H-3.1),col=col)
def duvar(m,hx0,hx1,hy0,hy1,z0,z1,sira,ad=True,yuz='NSEW',kor=.7):
    """dikdörtgen kütle + pencere sıraları [(z,w,h,adım)]"""
    box(((hx0+hx1)/2,(hy0+hy1)/2,(z0+z1)/2),(hx1-hx0,hy1-hy0,z1-z0),m['tas']); box(((hx0+hx1)/2,(hy0+hy1)/2,z1+.2),(hx1-hx0+kor,hy1-hy0+kor,.4),m['beyaz'])
    for z,w,h,st in sira:
        for f in yuz:
            L=(hx1-hx0) if f in 'NS' else (hy1-hy0); n=max(1,int((L-3)/st)); 
            for i in range(n):
                u=-(n-1)*st/2+i*st; P,d=dict(S=(((hx0+hx1)/2+u,hy0,z),(0,-1)),N=(((hx0+hx1)/2+u,hy1,z),(0,1)),W=((hx0,(hy0+hy1)/2+u,z),(-1,0)),E=((hx1,(hy0+hy1)/2+u,z),(1,0)))[f]; kemerpen(P,w,h,d,m)
def harim(m):
    duvar(m,-HW,HW,-HW,HW,0,14.5,[(1.2,1.7,3.6,3.9),(6.6,1.8,4.4,3.9)]); duvar(m,-27.2,27.2,-27.2,27.2,14.5,HH,[(15.4,1.5,3.0,3.6)])
def yarim(m,i):
    """yarım kubbe i: 0 doğu,1 kuzey,2 batı,3 güney"""
    a=i*pi/2; d=(cos(a),sin(a)); c=(d[0]*R0,d[1]*R0); r=R0-.4
    kasnak(c,r,HH,24.2,13,m,1.35,a-pi/2,a+pi/2); kubbe((c[0],c[1],24.2),r-.1,m,h=9.6,a0=a-pi/2,a1=a+pi/2,alem=False)
    for s in (-1,1):   # eksedralar
        b=a+s*.86; q=(c[0]+cos(b)*r*.98,c[1]+sin(b)*r*.98); kasnak(q,4.6,HH-1.5,HH+1.6,7,m,1.0,b-pi/2,b+pi/2,pay=False); kubbe((q[0],q[1],HH+1.6),4.6,m,h=3.6,a0=b-pi/2,a1=b+pi/2,alem=False)
def govde(m):
    """ana kubbeyi taşıyan kare kaide, büyük kemerler ve ağırlık kuleleri"""
    w=R0+1.0; box((0,0,(HH+ZD)/2),(2*w,2*w,ZD-HH),m['tas'])
    for i in range(4):
        a=i*pi/2; d=(cos(a),sin(a)); u=(-d[1],d[0]); K=[(-w*cos(t*pi/24),24.0+(ZD+1.2-24.0)*1.12*sin(t*pi/24)) for t in range(25)]; v=[]
        for o in (w-1.2,w+.45): v+=[(d[0]*o+u[0]*p,d[1]*o+u[1]*p,z) for p,z in K]
        n=len(K); mesh('kemer',v,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(j,j+n,j+n+1,j+1) for j in range(n-1)],m['beyaz'])
    for sx in (-1,1):
        for sy in (-1,1):
            c=(sx*(w+.6),sy*(w+.6)); lathe([(0,HH),(2.9,HH),(2.9,ZD+2.2),(3.2,ZD+2.4),(3.2,ZD+2.8),(0,ZD+2.8)],m['tas'],n=8,a0=pi/8,a1=2*pi+pi/8,c=(*c,0),smooth=False)
            for k in range(8): b=k*pi/4; kemerpen((c[0]+cos(b)*2.70,c[1]+sin(b)*2.70,ZD-1.6),.8,2.8,(cos(b),sin(b)),m)
            kubbe((*c,ZD+2.8),2.75,m,h=2.9,dilim=False)
def anakubbe(m): kasnak((0,0),R0,ZD,ZD+5.0,32,m,1.25); kubbe((0,0,ZD+5.0),R0-.1,m,h=11.6)
def koseler(m):
    for sx in (-1,1):
        for sy in (-1,1): c=(sx*21.6,sy*21.6); kasnak(c,4.7,HH,HH+2.4,12,m,.95,pay=False); kubbe((*c,HH+2.4),4.6,m,h=4.1)
YA=-HW-41
def avlu(m,parca=None):
    """revaklı avlu; 26 kubbe. parca: listeye kubbe gruplarını ekler"""
    X=HW; y1=-HW; y0=YA; w=7.0; H=8.2
    for s in (-1,1): duvar(m,min(s*X,s*(X-.8)),max(s*X,s*(X-.8)),y0,y1,0,H+1.4,[(1.2,1.6,3.4,4.2)],yuz='E' if s>0 else 'W',kor=.4)
    duvar(m,-X+.8,X-.8,y0,y0+.8,0,H+1.4,[(1.2,1.6,3.4,4.2)],yuz='S',kor=.4)
    xs=[-X+w/2+i*(2*X-w)/8 for i in range(9)]; ys=[y0+w/2+j*(y1-y0-w)/5 for j in range(6)]
    P=[(x,ys[0]) for x in xs]+[(x,ys[-1]) for x in xs]+[(s,y) for y in ys[1:-1] for s in (xs[0],xs[-1])]+[]
    P+= [((xs[3]+xs[4])/2,ys[0]-0.0)] if False else []
    box((0,y0+w/2+.2,H+.7),(2*X-1.0,w-.4,1.36),m['tas']); box((0,y1-w/2,H+.7),(2*X-1.0,w,1.36),m['tas']); [box((s*(X-w/2-.25),(y0+y1)/2,H+.7),(w-.5,y1-y0-2*w,1.36),m['tas']) for s in (-1,1)]
    out=[]
    for x,y in P+[(-3.6,y0+w/2+.0)][:0]:
        b=set(bpy.context.scene.collection.objects); big=False
        lathe([(0,H+1.4),(3.2,H+1.4),(3.2,H+2.2),(0,H+2.2)],m['tas'],n=8,a0=pi/8,a1=2*pi+pi/8,c=(x,y,0),smooth=False); kubbe((x,y,H+2.2),2.95,m,h=2.3,dilim=False); out.append(((x,y),[o for o in bpy.context.scene.collection.objects if o not in b]))
    # iç kemerler
    def kemerdizi(p,q,n):
        d=Vector(q)-Vector(p); L=d.length/n; u=d.normalized(); v=Vector((-u.y,u.x,0))
        for i in range(n+1): c=Vector(p)+u*L*i; lathe([(.62,0),(.62,.3),(.40,.45),(.36,5.0),(.62,5.4),(.62,5.7),(0,5.7)],m['beyaz'],n=16,c=tuple(c))
        for i in range(n):
            a=Vector(p)+u*(L*i+.45); W=L-.9; K=[(0,H),(0,5.7)]+[(W/2-W/2*cos(t*pi/16),5.7+1.9*sin(t*pi/16)**.85) for t in range(17)]+[(W,H)]; vv=[]
            for o in (-.4,.4): vv+=[tuple(a+u*k+v*o+Vector((0,0,z))) for k,z in K]
            k=len(K); fs=[]
            for j in range(2,18): 
                fs.append((j,j+1,j+1+k,j+k))
            top=lambda j:(0 if j<10 else 0)
            for o in (0,k):
                fs.append((0+o,1+o,2+o)); [fs.append((0+o,j+o,j+1+o)) if j<10 else fs.append((k-1+o,j+o,j+1+o)) for j in range(2,18)]; fs.append((0+o,10+o,k-1+o))
            mesh('kemerd',vv,fs,m['tas'])
            box(tuple(a-u*.45+Vector((0,0,(5.7+H)/2))),(.9,.8,H-5.7),m['tas'],rz=math.atan2(u.y,u.x))
    a,b,c,d=-X+w,X-w,y0+w,y1-w; kemerdizi((a,c,0),(b,c,0),6); kemerdizi((a,d,0),(b,d,0),6); kemerdizi((a,c,0),(a,d,0),4); kemerdizi((b,c,0),(b,d,0),4)
    box((0,(y0+y1)/2,.03),(2*X-1,y1-y0-1,.06),m['trv']); 
    # taçkapı
    box((0,y0-.6,6.6),(9.5,2.2,13.2),m['beyaz'],bevel=.08); kemerpen((0,y0-1.72,.1),5.2,9.0,(0,-1),m); box((0,y0-.6,13.4),(10.3,2.8,.5),m['tas'])
    # şadırvan
    lathe([(0,0),(3.2,0),(3.2,1.1),(2.9,1.1),(2.9,.8),(0,.8)],m['beyaz'],n=12,c=(0,(y0+y1)/2,0)); 
    for i in range(8): z=i*pi/4; lathe([(.16,0),(.16,4.2)],m['beyaz'],n=10,c=(3.4*cos(z),(y0+y1)/2+3.4*sin(z),0))
    lathe([(0,4.2),(4.1,4.2),(4.1,4.6),(0,4.6)],m['beyaz'],n=8,c=(0,(y0+y1)/2,0)); kubbe((0,(y0+y1)/2,4.6),3.5,m,h=2.4)
    return out
PX=(-62,62); PY=(YA-16,50); PH=13.0
def platform(m,on=True):
    x0,x1=PX; y0,y1=PY; box(((x0+x1)/2,(y0+y1)/2,-.35),(x1-x0,y1-y0,.7),m['dos']); box(((x0+x1)/2,(y0+y1)/2,-PH/2-.35),(x1-x0-3,y1-y0-3,PH-.7),m['trv'])
    for s in (-1,1): box((s*(x1-.2),(y0+y1)/2,.55),(.35,y1-y0,1.1),m['beyaz'])
    for s in (-1,1): box((s*(x1/2+7),y0+.2,.55),(x1-14,.35,1.1),m['beyaz'])
    # revaklı çarşı cephesi
    for j in range(2):
        z=-PH+.0+j*6.2
        for i in range(24): 
            x=x0+4+i*(x1-x0-8)/23
            if abs(x)<13: continue
            box((x,y0+1.0,z+3),(.8,.8,6),m['beyaz']); box((x+2.5,y0+1.45,z+2.6),(3.6,.12,4.2),m['cam'])
    n=36
    for i in range(n): box((0,y0-.4*(n-i)+.2,-PH+(i+1)*PH/n/2-.0),(24,.42,(i+1)*PH/n),m['dos'])
def cami(m): harim(m); koseler(m); govde(m); [yarim(m,i) for i in range(4)]; anakubbe(m); o=avlu(m); [minare(m,sx*(HW+1.5),sy*(HW+1.5)) for sx in (-1,1) for sy in (-1,1)]; platform(m); return o
