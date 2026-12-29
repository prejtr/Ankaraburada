from model import *
import humans
from humans import crowd, kazi, Human
def trees():
    out=[]
    for n,h in (('jacaranda_tree',7.5),('island_tree_02',7)): c=load(n); a,b=bounds(c); out.append((c,h/(b.z-a.z)))
    return out
free=lambda x,y: not(-50<x<50 and y<196) and not(-90<x<92 and y<104) and not(-345<x<-60 and 24<y<60)
def k_mozole():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-230,230,640,cut=-13); complex_(m,rd=False); V=variants(m); scatter(V,T); wood_(T,330,(-170,170,88,260),ok=free)
    R=random.Random(3); crowd([(R.uniform(-58,58),R.uniform(4,80)) for _ in range(46)],2.1); crowd([(R.uniform(-19,19),87.4+q*.4,q*8/42) for q in range(3,40,5)],2.1,4,('walk','walk','stand'),rz=pi)
    camera((-30,-46,27),(-1,92,14.5),37); world('kloofendal_48d_partly_cloudy_puresky',radians(120),.9); sun((48,0,-38),4.2)
def k_bina():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-230,230,640,cut=-13); complex_(m,rd=False); V=variants(m); scatter(V,T,300); wood_(T,330,(-170,170,88,260),ok=free)
    R=random.Random(3); crowd([(R.uniform(-30,26),R.uniform(62,84)) for _ in range(16)],2.0,hi=True); crowd([(R.uniform(-21,21),87.4+q*.4,q*8/42) for q in range(3,40,5)],2.0,4,('walk','walk','stand'),rz=pi)
    camera((37,38,4.6),(1.5,118,16.5),29); world('kloofendal_48d_partly_cloudy_puresky',radians(120),.9); sun((50,0,34),4.2)
def k_yakin():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-420,200,420,cut=-13); complex_(m); V=variants(m); scatter(V,T,150,ymax=400); wood_(T,170,(-335,-75,-8,100),ok=lambda x,y:not 24<y<60)
    H=humans.halk(hi=True); X=RX[0]+113
    for i,(dx,dy,p,ph,r) in enumerate([(0,1.7,'walk',.9,0),(1.0,.2,'walk',2.6,.05),(4.2,-2.2,'walk',4.1,0),(5.6,2.6,'walk',.3,-.1),(9.5,-.4,'walk',5.2,.1),(11,.8,'walk',2.2,0),(15,-2.6,'photo',0,.5),(15.6,3.3,'talk',0,-.8),(19,1.0,'walk',1.4,0),(24,-1.6,'walk',3.3,0)]): H[[1,2,4,3,6,8,5,7,0,9][i]].put((X+dx,RY+dy,.16),1.85,-pi/2+r,p,ph)
    crowd([(X+30+i*7,RY+(i*37%9)-4,.16) for i in range(12)],1.85,6,('walk',),rz=-pi/2,H=H)
    camera((X-7.5,RY-.3,1.9),(X+8,RY+.35,1.75),30); world('kloofendal_48d_partly_cloudy_puresky',radians(30),.9); sun((50,0,-60),4)
def k_final():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-300,300,640,cut=-13); complex_(m); V=variants(m,.35); scatter(V,T); wood_(T,330,(-190,170,88,260),ok=free)
    R=random.Random(5); crowd([(R.uniform(-58,58),R.uniform(4,80)) for _ in range(50)],2.1)
    for i in range(8): lamp((-17.8+i*35.6/7,114.2,9),1500,(1,.55,.22),.4)
    for s in (-1,1):
        for y in (12,40,70): lamp((s*63,y,2),350,(1,.55,.22),.4)
    for x in (-50,-30,-10,10,30,50): lamp((x,-4,3),260,(1,.55,.22),.4)
    camera((-50,-86,54),(4,74,10),38); world('belfast_sunset_puresky',radians(200),.45,1.5); sun((70,0,-52),3.2,(1,.58,.28),2)
def k_yol():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-420,200,420,cut=-13); complex_(m); V=variants(m); scatter(V,T,200,ymax=400); wood_(T,170,(-335,-75,-8,100),ok=lambda x,y:not 24<y<60)
    R=random.Random(9); xs=[RX[0]+113+i*7 for i in range(18)]; crowd([(x+R.uniform(-3,3),RY+R.uniform(-5,5),.16) for x in xs],1.95,6,('walk',),rz=pi/2,hi=True)
    camera((RX[0]+97,RY-1.6,5.2),(RX[0]+160,RY+.4,5.6),30); world('kloofendal_48d_partly_cloudy_puresky',radians(30),.9); sun((50,0,40),4.2)
def k_frig():
    m=AM(); T=trees(); h=lambda x,y,flat=None: 7.5*math.exp(-((x/19)**2+((y-6)/19)**2))-14*(1-math.exp(-(max(0,math.hypot(x,y)-50)/60)**2)); city.hill=h
    terrain(m,-160,160,420,hole=(-8.6,8.6,-6.2,-.6)); V=variants(m); 
    R=random.Random(2); P=[]
    for _ in range(3000):
        y=30+380*R.random()**1.2; x=(R.random()*2-1)*(50+y*.5)
        if math.hypot(x,y)<92 or any(abs(x-a)<12 and abs(y-b)<12 for a,b in P) or len(P)>230: continue
        P.append((x,y)); inst(V[R.choice([0,1,2,6])],(x,y,h(x,y)-.4),R.choice([0,pi/2]),1)
    W=m['wood']; so=m['soil']; box((0,.25,-.72),(17.6,1.7,.8),W); box((0,.25,-6.2),(17.6,1.7,.8),W); [box((s*8.05,.22,-3.46),(1.0,1.6,4.7),W) for s in (-1,1)]; x0,x1,z0,z1,D=-7.4,7.4,-5.6,-1.2,7
    box((0,D/2,z0-.1),(14.8,D,.3),W); box((0,D,(z0+z1)/2),(14.8,.3,z1-z0),W); [box((s*7.4,D/2,(z0+z1)/2),(.35,D,z1-z0),W) for s in (-1,1)]
    for i in range(12): box((-7+i*14/11,D/2,z1+.15),(1.1,D+.6,.42),W)
    for i in range(1,6): tubes([[(x0,D-.25,z0+i*.75),(x1,D-.25,z0+i*.75)]],.05,mat('drz',(.05,.03,.02),.9))
    clay=mat('clay',(.50,.20,.09),.7); cl2=mat('clay2',(.62,.33,.17),.7); bk=mat('bk',(.10,.05,.03),.8)
    def pot(x,y,s,q,mm):
        pr=[[(0,0),(.34,.02),(.62,.45),(.66,.8),(.42,1.25),(.30,1.42),(.42,1.6),(.36,1.6),(.24,1.42)],[(0,0),(.25,0),(.75,.35),(.95,.75),(.88,.78),(.68,.4),(0,.1)],[(0,0),(.26,0),(.50,.4),(.40,.85),(.20,1.1),(.22,1.75),(.30,1.8),(.16,1.75)]][q]
        lathe([(r*s,z*s) for r,z in pr],mm,n=40,c=(x,y,z0+.05)); 
        if q!=1: 
            for zz in ((.72,.86) if q==0 else (.42,.52)): rr=(.67 if q==0 else .50); tubes([[(x+(rr*s+.005)*cos(a*pi/20),y+(rr*s+.005)*sin(a*pi/20),z0+.05+zz*s) for a in range(41)]],.03*s,bk)
    for x,y,s,q,mm in ((-5.9,3.2,1.5,0,clay),(-4.2,4.8,1.3,2,cl2),(-3.7,2.3,1.0,1,cl2),(-2.2,4.4,1.7,0,cl2),(-5.6,5.4,1.3,0,cl2),(.0,5.2,1.35,2,clay),(1.4,4.2,1.1,1,clay),(5.9,4.6,1.6,0,cl2),(6.2,2.6,1.0,2,clay)): pot(x,y,s,q,mm)
    KH=(.55,.45,.28); K=kazi(); K[1].put((3.3,2.4,z0+.05),2.75,.9,'brush'); K[2].put((-.7,2.0,z0+.05),2.8,-.7,'talk')
    lamp((-3,1.2,-2),90,(1,.72,.42),.5); lamp((4,1.2,-2),90,(1,.72,.42),.5)
    for x,p,r,c in ((-5.6,'point',1.0,(.80,.76,.66)),(-3.2,'stand',-.7,(.35,.28,.2)),(4.4,'carry',-1.0,(.45,.48,.42))): K[dict(point=0,stand=3,carry=1)[p]].put((x,2.0,h(x,2)-.03),2.8,r*.7,dict(point='point',stand='stand',carry='clasp')[p])
    for x in (-7.4,-7.0): tubes([[(x,1.5,h(x,1.5)-.1),(x+.25,2.2,h(x,1.5)+2.6)]],.06,W); box((x+.0,1.45,h(x,1.5)+.1),(.55,.12,.7),m['steel'])
    st=[(-7.8,-.0),(7.8,0),(7.8,9),(-7.8,9)]; tubes([[(x,y+.4,h(x,y)-.2),(x,y+.4,h(x,y)+1.4)] for x,y in st],.07,W); tubes([[(x,y+.4,h(x,y)+1.2) for x,y in st[1:]+[st[0]]]],.035,m['white'])
    t,s=T[1]; inst(t,(-27,14,h(-27,14)-.2),1,s*1.2); inst(T[0][0],(29,20,h(29,20)-.2),2,T[0][1]*1.2)
    camera((-4,-36,11),(0,5,1.2),36); world('kloofendal_48d_partly_cloudy_puresky',radians(120),.95); sun((46,0,-32),4.2)
def k_tas():
    m=AM(); W=9; D=32; H=17
    yk=stone('yk',(.66,.72,.70),.62,1.7,.45); yk.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.2
    bj=stone('bjm',(2.5,2.25,1.9),.62,1.6,.25); zem=marble('zem',(.115,.095,.085),(.145,.122,.108),.7,.10); lah=marble('lah',(.100,.026,.022),(.30,.20,.17),1.5,.13); ram=marble('ram',(.52,.47,.40),(.42,.37,.31),.7,.22)
    box((0,D/2,-.4),(2*W+3,D,.8),zem); box((0,.02,-.4),(2*W+3,.1,.8),m['wm']); box((0,D/2,-1.6),(2*W+3,D,1.7),m['rawconc']); box((0,D/2,-12),(80,D,19),m['soil'])
    v=[[(-W+1.0+.12*q,1+.12*q,.006),(W-1.0-.12*q,1+.12*q,.006),(W-1.0-.12*q,D-10,.006),(-W+1.0+.12*q,D-10,.006)] for q in (0,)]
    for s in (-1,1): box((s*(W-1.4),11,.006),(.5,21,.02),ram)
    box((0,1.2,.006),(2*W-2.4,.5,.02),ram)
    for s in (-1,1):
        box((s*(W+.75),D/2,H/2),(1.5,D,H),yk)
        for j in range(4):
            y=3+j*6; box((s*(W-.1),y,5.2),(.3,2.9,10.4),bj); box((s*(W-.24),y,5.0),(.1,1.9,8.6),mat('icpen',(.95,.80,.55),.5,emit=.9)); tubes([[(s*(W-.34),y+q*.45,.7),(s*(W-.34),y+q*.45,9.3)] for q in (-2,-1,0,1,2)]+[[(s*(W-.34),y-.95,.7+k*.95),(s*(W-.34),y+.95,.7+k*.95)] for k in range(10)],.05,m['brz'])
    # arka niş ve yonca kafesli pencere
    y1=D-6; pw=3.15; nw=5.0
    for s in (-1,1):
        box((s*(nw+(W-nw)/2),y1+.6,H/2),(W-nw,1.2,H),yk); box((s*(nw-.3),y1+.45,H/2),(.7,1.3,H),ram); box((s*nw,D-2.7,H/2),(.5,5.4,H),bj); box((s*(pw+(nw-pw)/2),D-.4,H/2),(nw-pw,.8,H),bj); box((s*(pw+.2),D-.9,H/2),(.45,.5,H),ram)
    box((0,D-.4,H-.9),(2*pw,.8,1.8),bj); g=[]; c=2*pw/6
    for i in range(7): g.append([(-pw+i*c,D-.6,1.6),(-pw+i*c,D-.6,H-1.8)])
    for k in range(13): g.append([(-pw,D-.6,1.9+k*c),(pw,D-.6,1.9+k*c)])
    r=c*.235
    for i in range(6):
        for k in range(12):
            x,z=-pw+(i+.5)*c,1.9+(k+.5)*c
            for a in range(4): w=a*pi/2+pi/4; ox,oz=x+r*1.12*cos(w),z+r*1.12*sin(w); g.append([(ox+r*.86*cos(w+(q/14-.5)*4.75),D-.6,oz+r*.86*sin(w+(q/14-.5)*4.75)) for q in range(15)])
    tubes(g,.045,m['kazan'])
    # tavan: altın mozaikli kirişler
    for j in range(9): box((0,1.2+j*3.5,H+.2),(2*W,.6,1.3),mat('kir',(.50,.28,.10),.45)); box((0,1.2+j*3.5,H-.47),(2*W,.4,.06),m['gold'])
    box((0,D/2,H+1.0),(2*W+3,D,.5),m['trav'])
    for j in range(8):
        for i in range(12): box((-8.2+i*1.49,2.95+j*3.5,H+.70),(1.1,1.9,.08),m['gold'] if (i+j)%2 else m['kr']); box((-8.2+i*1.49,2.95+j*3.5,H+.64),(.5,1.0,.08),m['kr'] if (i+j)%2 else m['gold'])
    # eğimli kaide + lahit
    ya,yb=y1-5.4,D-1; box((0,(ya+yb)/2,.16),(11.8,yb-ya,.34),ram,bevel=.03)
    X,Y0=5.7,ya+.25; q=.33; T=1.75; xt,yt=3.5,ya+3.4
    kd=stone('kd',(1.9,1.72,1.45),.36,1.9,.3); kd.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.2
    mesh('kaide',[(-X,Y0,q),(X,Y0,q),(X,yb,q),(-X,yb,q),(-xt,yt,T),(xt,yt,T),(xt,yb,T),(-xt,yb,T)],[(4,5,6,7),(0,1,5,4),(1,2,6,5),(3,0,4,7)],kd)
    yl=yt+1.9; box((0,yl,T+.12),(5.5,3.1,.24),lah,bevel=.02); box((0,yl,T+.42),(4.6,2.2,.4),lah,bevel=.02)
    a,b,h0,h1=2.5,1.25,T+.62,T+3.05; mesh('lahit',[(-a*.96,yl-b*.95,h0),(a*.96,yl-b*.95,h0),(a*.96,yl+b*.95,h0),(-a*.96,yl+b*.95,h0),(-a,yl-b,h1),(a,yl-b,h1),(a,yl+b,h1),(-a,yl+b,h1)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],lah).modifiers.new('b','BEVEL').width=.05
    # altın çelenk, eğim üstünde
    e=math.atan2(T-q,yt-Y0); R=random.Random(1); MW=Matrix.Translation((0,(Y0+yt)/2,(q+T)/2+.12))@Matrix.Rotation(e,4,'X')
    for i in range(90): w=i*2*pi/45+R.uniform(-.05,.05); rr=.86+R.uniform(-.12,.12); k=ball_((0,0,0),(.17,.065,.05),m['gold']); k.matrix_world=MW@Matrix.Translation((rr*cos(w),rr*sin(w),R.uniform(0,.1)))@Matrix.Rotation(w+pi/2+R.uniform(-.5,.5),4,'Z')
    # pirinç babalar ve mavi kordon
    P=[(-5.2,ya-1.5),(-1.75,ya-1.7),(1.75,ya-1.7),(5.2,ya-1.5)]
    for x,y in P: lathe([(.34,0),(.32,.06),(.07,.14),(.055,1.25),(.11,1.33),(0,1.45)],m['gold'],n=20,c=(x,y,0))
    tubes([[(p[0]+(r_[0]-p[0])*t/14,p[1]+(r_[1]-p[1])*t/14,1.2-.42*(1-(2*t/14-1)**2)) for t in range(15)] for p,r_ in zip(P,P[1:])],.05,mat('kord',(.03,.14,.42),.7))
    crowd([(-3.6,ya-4.6,.0),(-2.3,ya-5.1,.0),(3.1,ya-4.8,.0)],2.05,8,('saygi',),rz=pi,hi=True)
    for s in (-1,1): lamp((s*5,y1-7,14),1000,(1,.80,.56),1.5); lamp((s*5,6,14),900,(1,.80,.56),1.5)
    lamp((0,y1-6,9),420,(1,.86,.68),1.2)
    camera((-3.4,-10.5,6.6),(.2,22,5.6),31); world('kloofendal_48d_partly_cloudy_puresky',radians(100),1.1); sun((58,0,165),4)
if __name__=='__main__':
    import time
    for sh in sys.argv[4:]:
        t0=time.time(); reset(); globals()['k_'+sh](); s=bpy.context.scene; s.cycles.denoising_quality='FAST'; t1=time.time()
        render(sys.argv[1]+f'/{sh}.png',int(sys.argv[2]),int(sys.argv[3]),.1 if sh=='final' else 0); print('OK',sh,round(t1-t0),round(time.time()-t1),flush=True)
