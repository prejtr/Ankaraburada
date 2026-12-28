from lib import *
# ---------- renk ----------
def M():
    return dict(soil=mat('soil',tex='excavated_soil_wall',scale=.075,tint=(1.15,.86,.66),bump=1.6), grass=mat('grass',tex='leafy_grass',scale=.12,tint=(.62,1.05,.34)),
     conc=mat('conc',(.8,.78,.73),.7,tex='concrete_wall_004',scale=.09,tint=(3.7,3.75,3.75),bump=.25), rawconc=mat('rawconc',tex='concrete_wall_004',scale=.12,tint=(1.7,1.66,1.58),bump=.7),
     pave=mat('pave',tex='square_concrete_pavers',scale=.25,tint=(1.1,1.05,1)), asph=mat('asph',tex='asphalt_02',scale=.2), roof=mat('roof',tex='clay_roof_tiles_02',scale=.3,tint=(1.25,.72,.55)),
     glass=mat('glass',(.03,.07,.09),.06), win=mat('win',(.06,.10,.14),.08), white=mat('white',(.82,.8,.76),.5), steel=mat('steel',(.75,.75,.74),.35,.6), dark=mat('dark',(.04,.045,.05),.4),
     yellow=mat('yellow',(.9,.52,.03),.4), wood=mat('wood',tex='wood_planks_dirt',scale=.3,tint=(1.4,1.2,1)))
# ---------- arazi ----------
FLAT = 26; HYC = 10; CENT=0
def hill(x, y, flat=None):
    f = FLAT if flat is None else flat
    d = max(0, math.hypot(x*1.0, max(0, y-HYC)*1.0)-f)
    return -26*(1-math.exp(-(d/42)**2)) + 1.1*sin(x*.07+y*.05)*min(1,d/20)
def terrain(m, x0=-190, x1=190, y1=420, cut=0, bottom=-70, flat=None, hole=None):
    nx, ny = 190, 170; v=[]; f=[]
    ys = [cut+(y1-cut)*(j/ny)**1.7 for j in range(ny+1)]
    for y in ys:
        for i in range(nx+1): x=x0+(x1-x0)*i/nx; v.append((x,y,hill(x,y,flat)))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; f.append((a,a+1,a+nx+2,a+nx+1))
    mesh('terrain',v,f,m['grass'],True)
    # kesit yüzü: hafif girintili toprak
    from mathutils import noise
    v=[];f=[];nz=60;nx2=380
    for k in range(nz+1):
        for i in range(nx2+1):
            x=x0+(x1-x0)*i/nx2; h=hill(x,cut,flat); z=h+(bottom-h)*(k/nz)
            v.append((x,cut-(0 if k==0 else .15+.55*noise.noise((x*.16,3,z*.16))+.25*noise.noise((x*.5,9,z*.5))),z))
    for k in range(nz):
        for i in range(nx2):
            a=k*(nx2+1)+i
            if hole:
                P=[v[q] for q in (a,a+1,a+nx2+1,a+nx2+2)]
                if all(hole[0]<p[0]<hole[1] and hole[2]<p[2]<hole[3] for p in P): continue
            f.append((a+nx2+1,a+nx2+2,a+1,a))
    mesh('cut',v,f,m['soil'],True)
    # çim dudağı
    v=[];f=[]
    import random as R; R.seed(3)
    for i in range(nx2*2+1):
        x=x0+(x1-x0)*i/(nx2*2); h=hill(x,cut,flat); d=.35+.3*R.random(); v+= [(x,cut-.32,h+.05),(x,cut-.5,h-d),(x,cut+.6,h+.12)]
    for i in range(nx2*2): a=i*3; f+=[(a+1,a+4,a+3,a),(a,a+3,a+5,a+2)]
    mesh('lip',v,f,m['grass'],True)
# ---------- apartman ----------
def apartment(m, w, d, fl, col, hip=True, seed=0, lit=0):
    R = random.Random(seed); c = newcol('apt'); wall = mat('wall%s'%(col,), col, .85); fh=2.3; H=fl*fh+.5
    LIT = mat('lit',(1,.62,.25),.5,emit=3)
    box((0,0,H/2),(w,d,H),wall,col=c)
    n=max(2,int(w/2.1)); nd=max(2,int(d/2.3))
    fr=mat('frame',(.85,.84,.8),.5)
    for k in range(fl):
        z=.5+fh*k+1.15
        box((0,0,.5+fh*k-.02),(w+.14,d+.14,.13),fr,col=c)
        for s in (-1,1):
            for i in range(n):
                x=-w/2+w*(i+.5)/n; g = LIT if R.random()<lit else m['win']
                balc = (i%3==1) and k>0
                box((x,s*(d/2+.01),z+.05),(1.12,.12,1.3 if not balc else 1.6),fr,col=c); box((x,s*(d/2+.06),z+.05),(.92,.08,1.1 if not balc else 1.4),g,col=c); box((x,s*(d/2+.09),z+.05),(.06,.08,1.1),fr,col=c)
                if balc:
                    box((x,s*(d/2+.5),z-.78),(1.9,1.1,.13),fr,col=c); box((x,s*(d/2+1.02),z-.42),(1.9,.07,.62),wall,col=c)
                    for q in (-1,1): box((x+q*.92,s*(d/2+.5),z-.42),(.07,1.05,.62),wall,col=c)
            for i in range(nd):
                y=-d/2+d*(i+.5)/nd; g = LIT if R.random()<lit else m['win']
                box((s*(w/2+.01),y,z+.05),(.12,1.05,1.2),fr,col=c); box((s*(w/2+.06),y,z+.05),(.08,.86,1.0),g,col=c)
    if hip:
        o=.5; X=w/2+o; Y=d/2+o; r=min(X,Y); hh=r*.5; rx=max(0,X-r)
        ry=max(0,Y-r); a=(-rx,-ry,H+hh+.15); b=(rx,ry,H+hh+.15)
        v=[(-X,-Y,H+.15),(X,-Y,H+.15),(X,Y,H+.15),(-X,Y,H+.15),a,b]
        F=[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)] if X>=Y else [(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)]
        mesh('roof',v,F+[(3,2,1,0)],m['roof'],col=c); box((0,0,H+.07),(X*2,Y*2,.16),fr,col=c); box((w*.2,d*.12,H+hh*.9),(.6,.6,1.3),wall,col=c)
    else:
        box((0,0,H+.25),(w+.25,d+.25,.5),fr,col=c); box((w*.15,0,H+1),(2,2,1.4),wall,col=c)
    return c
COLS=[(.80,.74,.62),(.80,.58,.36),(.72,.66,.60),(.66,.34,.22),(.84,.82,.78),(.42,.55,.58),(.82,.66,.42),(.70,.42,.34)]
def variants(m, lit=0):
    return [apartment(m,w,d,f,COLS[i%8],h,i,lit) for i,(w,d,f,h) in enumerate([(8,7,3,1),(9,8,4,1),(7,8,4,1),(11,8,5,1),(8,8,5,0),(10,9,6,0),(7,7,3,1),(12,8,4,1)])]
def scatter_city(V, trees, seed=1, rmin=44, hmin=None, n=900, y0=16, keep=None):
    R=random.Random(seed); pts=[]
    for _ in range(n*6):
        y=y0+(400-y0)*R.random()**1.25; x=(R.random()*2-1)*(60+y*.5)
        if math.hypot(x,max(0,y-HYC))<rmin: continue
        if keep and not keep(x,y): continue
        if any(abs(x-a)<11.5 and abs(y-b)<11 for a,b in pts): continue
        pts.append((x,y)); inst(R.choice(V),(x,y,hill(x,y)-.4),R.choice([0,pi/2,pi,0])+R.uniform(-.08,.08))
        if R.random()<.8 and trees:
            t,s=R.choice(trees); inst(t,(x+6.3,y-R.uniform(-5,5),hill(x+6.3,y)-.2),R.random()*6,s*R.uniform(.7,1.1))
        if len(pts)>=n: break
# ---------- kule ----------
G0=0
SH0=(8.0,6.0)  # taban/üst genişlik
def shaft(m, top=43.5, c=(0,0), raw=False, z0=-7, col=None):
    def ring(z):
        k=SH0[0]+(SH0[1]-SH0[0])*max(0,min(1,z/43.5)); a=k/2; g=a*.36; e=a*.13
        P=[]
        for q in range(4):
            R=Matrix.Rotation(q*pi/2,2)
            for p in [(-a+a*.22,-a),(-g,-a),(-g,-a+e*2.4),(g,-a+e*2.4),(g,-a),(a-a*.22,-a)]: w=R@Vector(p); P.append((c[0]+w.x,c[1]+w.y,z))
        return P
    zs=[z0,0]; 
    while zs[-1]<top-1e-6: zs.append(min(top,zs[-1]+3))
    v=[];f=[]
    for z in zs: v+=ring(z)
    n=24
    for i in range(len(zs)-1):
        for j in range(n): f.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    f.append(tuple(range((len(zs)-1)*n,len(zs)*n)))
    mesh('shaft',v,f,m['rawconc' if raw else 'conc'])
    for q in (0,1,2,3):  # cam asansör şeridi
        R=Matrix.Rotation(q*pi/2,2); segs=[]
        def P(x,z,o=0):
            k=SH0[0]+(SH0[1]-SH0[0])*min(1,z/43.5); a=k/2; w=R@Vector((x*a*.36,-a+a*.13*2.4-.03-o)); return (c[0]+w.x,c[1]+w.y,z)
        z1=min(top-.6,40.5)
        if q in (0,2):
            mesh('strip',[P(-1,.5),P(1,.5),P(1,z1),P(-1,z1)],[(0,1,2,3)],m['glass'])
            z=.5
            while z<z1: segs.append([P(-1,z,.03),P(1,z,.03)]); z+=1.0
            segs+= [[P(s,.5,.04),P(s,z1,.04)] for s in (-.96,.96)]; tubes(segs,.055,m['dark'])
        else:
            pass
C_Z=52.5; C_R=8.7
def geod(r, zlo, zhi, rows, n, c, a0=0, a1=2*pi, keep=None):
    segs=[]; full=abs(a1-a0-2*pi)<1e-6
    al0=math.asin((zlo-C_Z)/C_R); al1=math.asin(min(1,(zhi-C_Z)/C_R))
    def P(i,k): 
        al=al0+(al1-al0)*k/rows; a=a0+(a1-a0)*(i+.5*(k%2))/n; return (c[0]+r*cos(al)*cos(a),c[1]+r*cos(al)*sin(a),C_Z+r*sin(al))
    for k in range(rows+1):
        for i in range(n):
            if k<rows+1: segs.append([P(i,k),P(i+1,k)])
            if k<rows:
                if k%2==0: segs.append([P(i,k),P(i,k+1)]); segs.append([P(i+1,k),P(i,k+1)])
                else: segs.append([P(i,k),P(i,k+1)]); segs.append([P(i,k),P(i+1,k+1)])
    if keep: segs=[s for s in segs if all(keep(p) for p in s)]
    return segs
def capsule(m, c=(0,0), night=False, cut=False):
    """cut: öne (-y) bakan dilim açık"""
    cc=(c[0],c[1],0); D=pi/12
    arc=dict(a0=-pi/2+radians(74),a1=1.5*pi-radians(74)) if cut else {}
    gl=mat('domeglass',(.02,.075,.085),.07); gw=mat('goldlat',(1,.62,.25),.4,emit=2.2) if night else mat('lat',(.86,.84,.78),.4,.2)
    # alt gövde: kafe katı (onikigen)
    k12=dict(n=12,smooth=False)
    lathe([(3.0,43.3),(3.4,43.5),(5.3,45.75),(5.3,46.0),(4.0,46.0)],m['conc'],c=cc,**k12)
    lathe([(5.0,46.0),(5.0,47.8)],mat('cafeglass',(1,.55,.2),.3,emit=1.2) if night else m['glass'],c=cc,**k12)
    tubes([[(c[0]+5.03*cos(a),c[1]+5.03*sin(a),46),(c[0]+5.03*cos(a),c[1]+5.03*sin(a),47.8)] for a in [i*pi/24 for i in range(48)]],.05,m['dark'])
    lathe([(4.0,47.8),(5.6,47.8),(6.9,49.0),(6.9,49.75),(0,49.75)],m['conc'],c=cc,**k12)
    # teras korkuluğu
    rl=[[(c[0]+6.7*cos(i*pi/6),c[1]+6.7*sin(i*pi/6),z) for i in range(13)] for z in (50.2,50.5,50.8)]
    rl+=[[(c[0]+6.7*cos(i*pi/18),c[1]+6.7*sin(i*pi/18),49.7),(c[0]+6.7*cos(i*pi/18),c[1]+6.7*sin(i*pi/18),50.8)] for i in range(36)]
    tubes(rl,.045,m['steel'])
    lathe([(3.1,49.7),(3.1,50.6),(5.2,50.9),(8.45,53.0),(8.75,53.5),(8.75,55.15),(8.55,55.3),(8.3,55.3)] if not cut else [(3.1,49.7),(3.1,50.6),(5.2,50.9),(8.45,53.0),(8.75,53.5),(8.6,53.7),(0,53.7)],m['conc'],c=cc)
    if cut: lathe([(8.75,53.4),(8.75,55.15),(8.55,55.3),(8.4,55.3),(8.4,53.6)],m['conc'],c=cc,n=72,**arc)
    # kuşak panelleri
    if not cut: tubes([[(c[0]+8.78*cos(a),c[1]+8.78*sin(a),53.6),(c[0]+8.78*cos(a),c[1]+8.78*sin(a),55.1)] for a in [i*pi/36 for i in range(72)]],.035,m['steel'])
    # kubbe
    al=lambda z: math.sqrt(max(0,(C_R-.12)**2-(z-C_Z)**2))
    dome=[(al(z),z) for z in [55.2+(61.08-55.2)*i/24 for i in range(25)]]+[(0,C_Z+C_R-.12)]
    if cut:
        lathe(dome,mat('domein',(.05,.12,.13),.15,alpha=.45),c=cc,n=72,**arc)
        tubes(geod(C_R,55.2,60.0,6,int(26*212/360),c,**arc),.07,gw)
        for a in (arc['a0'],arc['a1']): tubes([[(c[0]+r*cos(a),c[1]+r*sin(a),z) for r,z in dome]],.14,m['conc'])
    else:
        lathe(dome,gl,c=cc)
        for z in (56.2,57.6): lathe([(al(z)+.06,z-.22),(al(z+.44)+.06,z+.22)],mat('band',(.16,.17,.17),.5),c=cc)
        tubes(geod(C_R+.05,55.3,60.8,6,26,c),.075,gw)
    # tepe
    tubes([[(c[0]+.9*cos(i*pi/3),c[1]+.9*sin(i*pi/3),61.0),(c[0],c[1],62.2)] for i in range(6)]+[[(c[0],c[1],61.0),(c[0],c[1],63.2)]],.05,m['steel'])
    if night:
        for i in range(12): a=i*pi/6; lamp((c[0]+6.0*cos(a),c[1]+6.0*sin(a),50.15),190,(1,.33,.06),.3)
        for i in range(8): a=i*pi/4+.2; lamp((c[0]+6.3*cos(a),c[1]+6.3*sin(a),43.9),120,(1,.33,.06),.3)
def foundation(m,c=(0,0)):
    box((c[0],c[1]-.9,-8.5),(16,2*c[1]+1.2,3),m['rawconc'],bevel=.1); box((c[0],c[1]-.7,-4),(8.8,2*c[1]+.5,7),m['rawconc'],bevel=.1)
