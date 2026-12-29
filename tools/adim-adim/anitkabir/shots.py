from model import *
def trees():
    out=[]
    for n,h in (('jacaranda_tree',7.5),('island_tree_02',7)): c=load(n); a,b=bounds(c); out.append((c,h/(b.z-a.z)))
    return out
free=lambda x,y: not(-90<x<86 and -14<y<182) and not(-345<x<-60 and 24<y<60)
def k_mozole():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-230,230,640,cut=-13); complex_(m,rd=False); V=variants(m); scatter(V,T); wood_(T,150,(-150,150,60,235),ok=free)
    R=random.Random(3); crowd([(R.uniform(-58,58),R.uniform(4,80)) for _ in range(46)],2.6); crowd([(R.uniform(-17,17),84+q*.4,q*8/42) for q in range(3,40,6)],2.6,4,rz=pi)
    camera((-26,-84,44),(-2,70,15),36); world('kloofendal_48d_partly_cloudy_puresky',radians(120),.9); sun((48,0,-38),4.2)
def k_final():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-300,300,640,cut=-13); complex_(m); V=variants(m,.35); scatter(V,T); wood_(T,170,(-170,150,60,235),ok=free)
    R=random.Random(5); crowd([(R.uniform(-58,58),R.uniform(4,80)) for _ in range(50)],2.6)
    for i in range(8): lamp((-22+i*44/7,104.5,9),1500,(1,.55,.22),.4)
    for s in (-1,1):
        for y in (12,40,70): lamp((s*63,y,2),350,(1,.55,.22),.4)
    for x in (-50,-30,-10,10,30,50): lamp((x,-4,3),260,(1,.55,.22),.4)
    camera((-50,-86,54),(4,74,10),38); world('belfast_sunset_puresky',radians(200),.45,1.5); sun((70,0,-52),3.2,(1,.58,.28),2)
def k_yol():
    m=AM(); T=trees(); city.hill=ahill; terrain(m,-420,200,420,cut=-13); complex_(m); V=variants(m); scatter(V,T,200,ymax=400); wood_(T,170,(-335,-75,-8,100),ok=lambda x,y:not 24<y<60)
    R=random.Random(9); xs=[RX[0]+113+i*7 for i in range(18)]; crowd([(x+R.uniform(-3,3),RY+R.uniform(-5,5),.16) for x in xs],2.3,6,('walk','walkB'),rz=pi/2)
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
    KH=(.55,.45,.28); person((3.3,2.6,z0+.05),2.9,.9,'carry',(.78,.74,.64),KH,helmet=None); pot(2.45,2.1,.0001,1,clay)
    person((-.6,2.2,z0+.05),2.9,-.9,'point',(.42,.50,.56),(.18,.15,.12))
    lamp((-3,1.2,-2),90,(1,.72,.42),.5); lamp((4,1.2,-2),90,(1,.72,.42),.5)
    for x,p,r,c in ((-5.6,'point',1.0,(.80,.76,.66)),(-3.2,'stand',-.7,(.35,.28,.2)),(4.4,'carry',-1.0,(.45,.48,.42))): person((x,2.0,h(x,2)),2.9,r,p,c,(.22,.18,.14))
    for x in (-7.4,-7.0): tubes([[(x,1.5,h(x,1.5)-.1),(x+.25,2.2,h(x,1.5)+2.6)]],.06,W); box((x+.0,1.45,h(x,1.5)+.1),(.55,.12,.7),m['steel'])
    st=[(-7.8,-.0),(7.8,0),(7.8,9),(-7.8,9)]; tubes([[(x,y+.4,h(x,y)-.2),(x,y+.4,h(x,y)+1.4)] for x,y in st],.07,W); tubes([[(x,y+.4,h(x,y)+1.2) for x,y in st[1:]+[st[0]]]],.035,m['white'])
    t,s=T[1]; inst(t,(-27,14,h(-27,14)-.2),1,s*1.2); inst(T[0][0],(29,20,h(29,20)-.2),2,T[0][1]*1.2)
    camera((-4,-36,11),(0,5,1.2),36); world('kloofendal_48d_partly_cloudy_puresky',radians(120),.95); sun((46,0,-32),4.2)
def k_tas():
    m=AM(); W=9; D=30; H=17; wm=m['wm']; gr=marble('gr',(.44,.41,.36),(.53,.50,.45),1.1,.2); gn=marble('gn',(.09,.15,.11),(.19,.26,.21),1.2,.15)
    box((0,D/2,-.4),(2*W+3,D,.8),wm); box((0,D/2,-1.6),(2*W+3,D,1.7),m['rawconc']); box((0,D/2,-12),(80,D,19),m['soil'])
    for i in range(5):
        for j in range(8): box((-7.2+i*3.6,2+j*3.7,.012),(3.4,3.5,.03),gr if (i+j)%2 else wm)
    for s in (-1,1):
        box((s*(W+.75),D/2,H/2),(1.5,D,H),gr)
        for j in range(5): box((s*(W-.12),3+j*6,6.2),(.35,3.2,11.6),gn); box((s*(W-.3),3+j*6,5.4),(.14,2.0,8.4),mat('icpen',(.95,.80,.55),.5,emit=.9)); tubes([[(s*(W-.42),3+j*6+q*.5,1.2),(s*(W-.42),3+j*6+q*.5,9.6)] for q in (-2,-1,0,1,2)]+[[(s*(W-.42),2+j*6,1.2+k*1.05),(s*(W-.42),4+j*6,1.2+k*1.05)] for k in range(9)],.05,m['brz'])
    # pencere
    for x in (-6.4,6.4): box((x,D,H/2),(5.6,1.2,H),gr)
    box((0,D,H-1.6),(7.2,1.18,3.4),gr); g=[]
    for i in range(9): g.append([(-3.6+i*.9,D-.4,.6),(-3.6+i*.9,D-.4,H-3.3)])
    for k in range(16): g.append([(-3.6,D-.4,.6+k*.875),(3.6,D-.4,.6+k*.875)])
    tubes(g,.075,m['brz']); box((0,D-.1,.3),(8,1.6,.6),wm)
    for j in range(9): box((0,1.2+j*3.5,H+.2),(2*W,.55,1.3),mat('kir',(.62,.42,.16),.4)); box((0,1.2+j*3.5,H-.5),(2*W,.32,.1),m['gold'])
    box((0,D/2,H+1.0),(2*W+3,D,.5),m['trav'])
    for j in range(8):
        for i in range(9): box((-8+i*2,2.95+j*3.5,H+.70),(1.1,1.6,.08),m['gold'] if (i+j)%2 else m['kr'])
    y=D-7; box((0,y,.25),(8.4,5.6,.5),wm,bevel=.04); box((0,y,.7),(7.4,4.7,.4),wm,bevel=.04)
    a,b,h0,h1=2.9,1.45,.9,3.7; mesh('lahit',[(-a,y-b,h0),(a,y-b,h0),(a,y+b,h0),(-a,y+b,h0),(-a*.9,y-b*.86,h1),(a*.9,y-b*.86,h1),(a*.9,y+b*.86,h1),(-a*.9,y+b*.86,h1)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m['red']).modifiers.new('b','BEVEL').width=.06
    lathe([(0,0),(1.0,0),(1.05,.14),(0,.2)],mat('yap',(.03,.10,.03),.8),n=40,c=(0,0,0)).matrix_world=Matrix.Translation((0,y-b-1.25,1.55))@Matrix.Rotation(radians(68),4,'X')@Matrix.Scale(.72,4)
    R=random.Random(1); 
    for i in range(46): q=i*2*pi/46; k=ball_((.95*cos(q),0,.95*sin(q)),(.13,.1,.13),mat('cic'+str(i%3),[(.75,.03,.03),(.85,.82,.78),(.75,.03,.03)][i%3],.7)); k.matrix_world=Matrix.Translation((0,y-b-1.35,1.6))@Matrix.Rotation(radians(-20),4,'X')@Matrix.Scale(.72,4)
    crowd([(-4.6,y-7.5,.03),(-3.1,y-8.1,.03),(3.6,y-7.8,.03)],2.5,8,('stand',),rz=pi)
    for s in (-1,1): lamp((s*6,y-4,12),900,(1,.82,.6),1.2); lamp((s*5,6,13),900,(1,.82,.6),1.2)
    lamp((0,y-6,11),900,(1,.86,.68),1); 
    camera((-3.2,-15,7.4),(0,20,6.2),33); world('kloofendal_48d_partly_cloudy_puresky',radians(100),1.0); sun((58,0,165),3.5)
if __name__=='__main__':
    import time
    for sh in sys.argv[4:]:
        t0=time.time(); reset(); globals()['k_'+sh](); s=bpy.context.scene; s.cycles.denoising_quality='FAST'; t1=time.time()
        render(sys.argv[1]+f'/{sh}.png',int(sys.argv[2]),int(sys.argv[3]),.1 if sh=='final' else 0); print('OK',sh,round(t1-t0),round(time.time()-t1),flush=True)
