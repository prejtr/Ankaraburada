import sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from city import *
def trees(which=('jacaranda_tree','island_tree_02')):
    out=[]
    for n,h in zip(which,(7.5,7)):
        c=load(n); a,b=bounds(c); print(n,a,b); out.append((c,h/(b.z-a.z)))
    return out
C=(0,6)
HOOK=lambda *a:None
def city_flat(f):
    import city; city.FLAT=f
def base(m, T, lit=0, seed=1, rmin=44, keep=None, n=420, flat=None):
    terrain(m, flat=flat); V=variants(m,lit); scatter_city(V,T,seed,rmin=rmin,n=n,keep=keep); return V
def plaza(m, r=17):
    lathe([(0,.14),(r,.14),(r,-.6)],m['pave'],n=72,c=(C[0],C[1]+r-6.2,0),smooth=False)
def shot_tower(T):
    m=M(); base(m,T); plaza(m); foundation(m,C); shaft(m,c=C); capsule(m,C)
    camera((14,-88,30),(0,6,27),40); return 0
def crane(m, x, y, h, rz, jib=26):
    Y=m['yellow']; s=.8; segs=[]; z=0
    while z<h:
        for a,b in (((-s,-s),(s,-s)),((s,-s),(s,s)),((s,s),(-s,s)),((-s,s),(-s,-s))):
            segs+=[[(x+a[0],y+a[1],z),(x+b[0],y+b[1],z+1.8)],[(x+a[0],y+a[1],z),(x+b[0],y+b[1],z)]]
        z+=1.8
    segs2=[[(x+a*s,y+b*s,0),(x+a*s,y+b*s,h)] for a in (-1,1) for b in (-1,1)]
    R=Matrix.Rotation(rz,3,'Z'); J=lambda u,v,w: tuple(R@Vector((u,v,w))+Vector((x,y,h)))
    n=int(jib/1.6); 
    for i in range(n):
        a,b=i*1.6,(i+1)*1.6; segs+=[[J(a,-.6,0),J(b,.6,0)],[J(a,-.6,0),J(a+.8,0,1.3)],[J(a,.6,0),J(a+.8,0,1.3)],[J(a+.8,0,1.3),J(b,-.6,0)],[J(a+.8,0,1.3),J(b,.6,0)]]
    e=n*1.6
    segs2+=[[J(-9,-.6,0),J(e,-.6,0)],[J(-9,.6,0),J(e,.6,0)],[J(.8,0,1.3),J(e-.8,0,1.3)],[J(0,0,0),J(0,0,5.5)],[J(.6,0,0),J(0,0,5.5)]]
    tubes(segs,.055,Y); tubes(segs2,.11,Y); tubes([[J(0,0,5.5),J(e*.7,0,1.3)],[J(0,0,5.5),J(-8.5,0,.1)]],.04,m['dark'])
    box(J(-8,0,-.7),(2.4,1.5,2),m['rawconc'],rz=rz); box(J(1.4,-1.2,-.8),(1.6,1.2,1.7),m['white'],rz=rz,bevel=.08); box(J(1.9,-1.2,-.6),(.9,1.24,.9),m['win'],rz=rz)
    return J
def shot_build(T):
    m=M(); city_flat(38); base(m,T,seed=4,rmin=58); foundation(m,C); top=27.5; shaft(m,top,C,raw=True)
    # kayar kalıp platformu
    for z,w in ((top-1.2,10.6),(top-4.0,9.6)):
        box((C[0],C[1],z),(w,w,.18),m['wood']); 
        r=[[(C[0]+a*w/2,C[1]+b*w/2,z+dz) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))] for dz in (.6,1.15)]
        for i in range(9):
            t=-w/2+w*i/8
            for a in ((t,-w/2),(t,w/2),(-w/2,t),(w/2,t)): r.append([(C[0]+a[0],C[1]+a[1],z-(2.9 if z>top-2 and i%2==0 else 0)),(C[0]+a[0],C[1]+a[1],z+1.15)])
        tubes(r,.055,m['yellow'])
    box((C[0],C[1],top-.1),(7.5,7.5,1.5),mat('form',(.55,.13,.05),.6))
    R=random.Random(1); rb=[]
    for i in range(15):
        for s in (-1,1):
            t=-3.1+6.2*i/14; rb+=[[(C[0]+t,C[1]+s*3.1,top),(C[0]+t+R.uniform(-.05,.05),C[1]+s*3.1,top+2.6+R.uniform(-.4,.4))],[(C[0]+s*3.1,C[1]+t,top),(C[0]+s*3.1,C[1]+t,top+2.6+R.uniform(-.4,.4))]]
    tubes(rb,.05,mat('rebar',(.23,.10,.05),.7,.5))
    J=crane(m,-13,14,37,radians(-18),27); hk=J(17,0,0); tubes([[hk,(hk[0],hk[1],33.5)]],.04,m['dark'])
    hz=33.0; tubes([[(hk[0]+i*.18-.5,hk[1]-2.2,hz),(hk[0]+i*.18-.5,hk[1]+2.2,hz)] for i in range(7)],.06,mat('rebar'))
    tubes([[(hk[0],hk[1],33.5),(hk[0],hk[1]-1.6,hz)],[(hk[0],hk[1],33.5),(hk[0],hk[1]+1.6,hz)]],.03,m['dark'])
    for k in range(4):
        z=.1+k*3.1
        if k<3 or True: box((24,24,z+(3.0 if k<3 else 0)-.1),(26 if k<2 else 17,22,.4),m['rawconc']) if k<3 else None
        if k<3:
            for i in range(6):
                for j in range(4):
                    if k==2 and i>3: continue
                    box((12+i*4.8,14.5+j*6.3,z+1.4),(.6,.6,3.0),m['rawconc'])
    tubes([[(12+i*4.8+dx,14.5+j*6.3+dy,9),(12+i*4.8+dx,14.5+j*6.3+dy,11.6)] for i in range(4) for j in range(4) for dx in (-.2,.2) for dy in (-.2,.2)],.045,mat('rebar',(.23,.10,.05),.7,.5))
    HY=(.95,.6,.02); HW=(.9,.9,.88); HR=(.75,.06,.03); OR=(.9,.25,.03); NV=(.07,.11,.22)
    person((-3.4,.9,top-1.1),2.3,.5,'wave',OR,NV,helmet=HY); person((2.8,.9,top-1.1),2.3,-.6,'carry',OR,NV,helmet=HY); person((-1.8,.5,top-3.9),2.2,1.6,'walk',OR,NV,helmet=HY)
    person((8.8,1.6,.1),3,-1.0,'point',(.75,.78,.8),(.16,.14,.12),helmet=HW); person((11.4,1.9,.1),3,.7,'stand',(.10,.22,.42),(.18,.17,.16),helmet=HW)
    person((-9.2,1.4,.1),3,1.3,'carry',OR,NV,helmet=HY); box((-7.9,1.3,2.0),(3.0,.3,.14),m['wood'])
    for i in range(5): box((14.6,3.5,.3+i*.32),(4.2,.5,.26),m['wood'],rz=.05*(i%2))
    tubes([[(-15.5+i*.22,1.5,.25+.12*(i%2)),(-15.8+i*.22,9,.25+.12*(i%2))] for i in range(12)],.09,mat('rebar'))
    for x in (-6,6.2,17): lathe([(.42,.05),(.4,.1),(.08,1.1),(0,1.1)],mat('cone',(.9,.18,.02),.5),n=20,c=(x,.7,0)); lathe([(.31,.4),(.24,.62)],m['white'],n=20,c=(x,.7,.02))
    camera((9,-78,25),(4.5,6,18.5),36); return 0
def cafe(m, c, z):
    from math import cos,sin
    wood=mat('tabl',(.42,.2,.08),.35); seat=mat('seat',(.62,.09,.05),.6); cl=mat('cloth',(.9,.88,.84),.6); pl=mat('plate',(.95,.95,.93),.2); lampm=mat('bulb',(1,.72,.36),.4,emit=14)
    R=random.Random(5); SH=[(.12,.28,.5),(.75,.2,.12),(.85,.65,.2),(.2,.45,.35),(.8,.78,.74),(.45,.2,.45),(.1,.12,.16)]
    lathe([(4.1,0),(8.2,0),(8.2,.28),(4.1,.28),(4.1,0)],mat('ring',(.50,.27,.12),.35),c=(c[0],c[1],z),n=120)
    lathe([(8.02,.29),(8.2,.29),(8.2,.34),(8.02,.34)],mat('goldr',(1,.62,.12),.25,.9),c=(c[0],c[1],z),n=120); lathe([(4.1,.29),(4.3,.29),(4.3,.34),(4.1,.34)],mat('goldr'),c=(c[0],c[1],z),n=120)
    N=11
    for i in range(N):
        HOOK('table',i); a=2*pi*i/N-pi/2+pi/N; r=6.75; x,y=c[0]+r*cos(a),c[1]+r*sin(a); t=a+pi/2
        lathe([(0,1.32),(.62,1.32),(.62,1.24),(0,1.24)],cl,n=28,c=(x,y,z)); lathe([(.62,1.27),(.66,.95)],cl,n=28,c=(x,y,z)); lathe([(.08,.28),(.08,1.25)],m['dark'],n=10,c=(x,y,z)); lathe([(0,.3),(.35,.3)],m['dark'],n=20,c=(x,y,z+.02))
        for s in (-1,1):
            px,py=x+s*1.12*cos(t),y+s*1.12*sin(t); fa=t+(-pi/2 if s<0 else pi/2)+pi  # masaya bak
            # kişi rz: -y yönü → (sin rz, -cos rz)
            dx,dy=x-px,y-py; rz=math.atan2(dx,-dy)
            Rz=Matrix.Rotation(rz,3,'Z'); W=lambda p: Rz@Vector(p)+Vector((px,py,z))
            box(W((0,.05,.82)),(.62,.6,.1),seat,rz=rz,bevel=.03); box(W((0,.34,1.25)),(.62,.09,.95),seat,rz=rz,bevel=.03)
            tubes([[W((u,v,.28)),W((u,v,.8))] for u in (-.25,.25) for v in (-.2,.3)],.03,m['dark'])
            lathe([(0,.01),(.15,.01),(.19,.04)],pl,n=20,c=(x+s*.33*cos(t),y+s*.33*sin(t),z+1.32))
            if (i*2+(s>0))%7!=3: person((px,py,z+.0),1.85,rz,'sit',R.choice(SH),R.choice([(.1,.12,.2),(.2,.15,.1),(.3,.3,.32)]),R.choice([(.05,.03,.02),(.25,.12,.05),(.5,.33,.15),(.35,.34,.33)]),long=R.random()<.45)
        lathe([(0,.0),(.05,.0),(.05,.22),(0,.22)],lampm,n=12,c=(x,y,z+1.35)); 
        lathe([(.03,.42),(.3,.12),(.33,.12)],mat('shade',(.85,.42,.08),.4,.6),n=24,c=(x,y,z+3.0)); tubes([[(x,y,z+3.4),(x,y,z+4.3 if i not in () else z+4)]],.02,m['dark']); lathe([(0,0),(.12,0),(.12,.12),(0,.12)],lampm,n=12,c=(x,y,z+3.05)); lamp((x,y,z+2.85),16,(1,.7,.4),.15)
    HOOK('core',0)
    # sabit çekirdek: asansör + tezgah
    lathe([(4.0,.0),(4.0,.27),(0,.27)],mat('cflo',(.68,.62,.54),.4),c=(c[0],c[1],z)); lathe([(2.1,.27),(2.1,4.9)],mat('core',(.75,.70,.62),.5),n=12,smooth=False,c=(c[0],c[1],z))
    for q in (-1,1): 
        box((c[0]+q*.62,c[1]-2.05,z+1.35),(1.0,.12,2.1),m['steel']); 
    box((c[0],c[1]-2.03,z+2.6),(1.2,.12,.3),lampm)
def shot_rest(T):
    m=M(); big(T); terrain(m); V=variants(m); scatter_city(V,T,1,rmin=76,n=380); forest(T,60,2,(-75,75,72,108)); forest(T,8,3,(-52,-36,24,60)); forest(T,8,4,(40,56,24,60)); street(m); oldmall(m)
    C=CF; shaft(m,c=C,z0=5); capsule(m,C,cut=True); cafe(m,C,53.72); X,Y=C
    person((X+.1,Y-3.1,54.0),1.85,.9,'carry',(.9,.9,.9),(.05,.05,.06)); person((X-3.6,Y-5.0,49.78),1.75,.3,'photo',(.2,.45,.35),(.12,.12,.2)); person((X+2.5,Y-5.55,49.78),1.75,-.4,'point',(.8,.25,.12),(.1,.12,.25),long=True); person((X+3.6,Y-4.9,49.78),1.75,.2,'stand',(.85,.65,.2),(.2,.2,.22))
    lamp((X,Y-4.5,59),260,(1,.82,.6),1.2)
    camera((X+5,Y-31,72),(X,Y+1,50.5),33); return .1
def shot_open(T):
    import city
    m=M(); terrain(m,flat=9); V=variants(m); city.FLAT=9; scatter_city(V,T,6,rmin=46,n=430,y0=45)
    big=[apartment(m,10,9,12,(.62,.42,.24),False,31),apartment(m,9,9,15,(.50,.20,.12),False,32),apartment(m,10,9,10,(.30,.42,.45),False,33)]
    inst(big[0],(8.5,30,-11)); inst(big[1],(20,27,-13)); inst(big[2],(-2.5,42,-14))
    person((-3.6,2.0,hill(-3.6,2.0)+.05),5.2,2.1,'shade',(.80,.16,.08),(.08,.12,.25))
    s=T[1][1]; inst(T[1][0],(-12.5,6,hill(-12.5,6)-.2),1,s*1.5)
    camera((-2,-34,10),(3.2,10,6.6),36); return 0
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
def rpoly(P,R,off=0,seg=14):
    """disbukey ccw cokgen; off>0 iceri"""
    n=len(P); P=[Vector(p) for p in P]; L=[]
    for i in range(n):
        a,b=P[i],P[(i+1)%n]; d=(b-a).normalized(); L.append((a+Vector((-d.y,d.x))*off,d))
    Q=[]
    for i in range(n):
        (p,d),(q,e)=L[i-1],L[i]; k=d.x*e.y-d.y*e.x; w=q-p; Q.append(p+d*((w.x*e.y-w.y*e.x)/k))
    out=[]; tags=[]
    for i in range(n):
        r=max(.05,R[i]-off); v=Q[i]; a=(Q[i-1]-v).normalized(); b=(Q[(i+1)%n]-v).normalized(); th=a.angle(b); t=r/math.tan(th/2); c=v+(a+b).normalized()*(r/sin(th/2))
        s=v+a*t-c; e=v+b*t-c; tot=s.angle_signed(e); 
        for k in range(seg+1):
            w=s.copy(); w.rotate(Matrix.Rotation(-tot*k/seg,2)); out.append(c+w); tags.append(i)
    return out,tags
def prism(P,z0,z1,mm,cap=None,name='pr'):
    n=len(P); mesh(name,[(p.x,p.y,z0) for p in P]+[(p.x,p.y,z1) for p in P],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],mm)
    mesh(name+'c',[(p.x,p.y,z1) for p in P],[tuple(range(n))],cap or mm); mesh(name+'b',[(p.x,p.y,z0) for p in P],[tuple(range(n-1,-1,-1))],cap or mm)
def along(P,step):
    out=[]
    for a,b in zip(P,P[1:]+P[:1]):
        d=(b-a).length
        q=max(1,round(d/step)) 
        if d<step*.35: q=1
        for i in range(q): out.append((a.lerp(b,i/q),(b-a).normalized()))
    return out
N0=17.5; CF=(9.5,46)
MP=[(0,N0-3),(38,N0+27),(38,N0+44),(-34,N0+44),(-34,N0+23)]; MR=[11,2.5,2.5,2.5,2.5]
def newmall(m,night=True):
    g=mat('mg',(.05,.10,.12),.07); warm=mat('mwarm',(1,.60,.24),.5,emit=1.5); br=mat('brz',(.10,.075,.06),.45); clad=mat('clad',(.60,.53,.43),.33,.45); wd=mat('wd',(.42,.21,.09),.5)
    o1,_=rpoly(MP,MR,2.6); prism(o1,.1,3.9,g); ps=along(o1,1.3)
    tubes([[(p.x+d.y*.03,p.y-d.x*.03,.1),(p.x+d.y*.03,p.y-d.x*.03,3.9)] for p,d in ps],.06,m['dark'])
    R=random.Random(4)
    for p,d in ps:
        if R.random()<.72 and p.y<N0+40: q=p+d*.65; box((q.x+d.y*.04,q.y-d.x*.04,1.75),(1.08,.05,3.0),warm,rz=math.atan2(d.y,d.x))
    o0,tg=rpoly(MP,MR,0); prism(o0,3.9,4.3,br); prism(rpoly(MP,MR,.12)[0],4.3,10.2,clad); prism(o0,10.2,10.7,br,mat('deck',(.23,.20,.18),.7))
    for k in (7.2,): tubes([[(p.x,p.y,k) for p in o0+o0[:1]]],.07,br)
    ps=along(rpoly(MP,MR,.1)[0],1.7); tubes([[(p.x,p.y,4.3),(p.x,p.y,10.2)] for p,d in ps],.035,br)
    # cam bölümler
    for (a,b),(t0,t1),(z0,z1) in ((((0),(1)),(.70,.97),(4.5,7.0)),((0,1),(.80,.99),(7.4,10.0)),((0,1),(.36,.42),(4.5,10.0)),((4,0),(.02,.16),(4.5,10.0)),((4,0),(.45,.50),(4.5,10.0))):
        A2,B2=Vector(MP[a]),Vector(MP[b]); d=(B2-A2).normalized(); L=(B2-A2).length; nrm=Vector((d.y,-d.x)); 
        p=A2.lerp(B2,t0)+nrm*.02; q=A2.lerp(B2,t1)+nrm*.02; c=(p+q)/2; box((c.x,c.y,(z0+z1)/2),((q-p).length,.12,z1-z0),g,rz=math.atan2(d.y,d.x))
        k=int((q-p).length/1.2); tubes([[(p.lerp(q,i/k).x+nrm.x*.09,p.lerp(q,i/k).y+nrm.y*.09,z) for z in (z0,z1)] for i in range(k+1)],.05,m['dark'])
        for i in range(k):
            if R.random()<.45: w=p.lerp(q,(i+.5)/k)+nrm*.08; box((w.x,w.y,(z0+z1)/2),(1.0,.05,z1-z0-.4),warm,rz=math.atan2(d.y,d.x))
    # LED ekran
    PP=rpoly(MP,MR,-.22,seg=40)[0][:41]; a,b=PP[0],PP[-1]; da=(PP[0]-PP[1]).normalized(); 
    dl=(Vector(MP[4])-Vector(MP[0])).normalized(); dr=(Vector(MP[1])-Vector(MP[0])).normalized(); PP=[PP[0]+dl*3.2]+PP+[PP[-1]+dr*3.2]
    n=len(PP); acc=[0]
    for u,v in zip(PP,PP[1:]): acc.append(acc[-1]+(v-u).length)
    o=mesh('led',[(p.x,p.y,4.75) for p in PP]+[(p.x,p.y,9.8) for p in PP],[(i,i+1,n+i+1,n+i) for i in range(n-1)]); uv=o.data.uv_layers.new()
    for l in o.data.loops: i=l.vertex_index; uv.data[l.index].uv=(acc[i%n]/acc[-1],i//n)
    mm=bpy.data.materials.new('led'); mm.use_nodes=True; N=mm.node_tree.nodes; t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(A+'/led.png'); bb=N['Principled BSDF']; bb.inputs['Base Color'].default_value=(0,0,0,1)
    mm.node_tree.links.new(t.outputs[0],bb.inputs['Emission Color']); bb.inputs['Emission Strength'].default_value=1.25; o.data.materials.append(mm)
    tubes([[(p.x,p.y,z) for p in PP] for z in (4.7,9.85)]+[[(PP[i].x,PP[i].y,4.7),(PP[i].x,PP[i].y,9.85)] for i in (0,-1)],.12,m['dark'])
    # çatı: yükseltilmiş çim teras
    i1,_=rpoly(MP,MR,4.6); prism(i1,10.7,12.5,wd,m['grass']); tubes([[(p.x,p.y,12.5) for p in i1+i1[:1]]],.12,br)
    i2=rpoly(MP,MR,5.1)[0]; tubes([[(p.x,p.y,z) for p in i2+i2[:1]] for z in (13.0,13.3)]+[[(p.x,p.y,12.5),(p.x,p.y,13.3)] for p,d in along(i2,1.6)],.035,m['steel'])
    dc=(-5,46); pth=mat('path',(.62,.57,.50),.7)
    lathe([(0,.05),(9.4,.05),(9.4,-.2)],pth,n=64,c=(dc[0],dc[1],12.5))
    for an in (-150,-105,-62,-20): 
        r=radians(an); box((dc[0]+14*cos(r),dc[1]+14*sin(r),12.5),(11 if an!=-20 else 9,1.1,.12),pth,rz=r)
    dm=mat('odome',(.10,.13,.24),.12,.5); o=lathe([(8.0*cos(i*pi/2/20),2.6*sin(i*pi/2/20)) for i in range(21)],dm,n=72,c=(0,0,0)); o.scale=(1,.8,1); o.location=(*dc,13.9)
    o=lathe([(7.4,0),(7.4,1.5)],warm,n=60); o.scale=(1,.8,1); o.location=(*dc,12.5); o=lathe([(7.9,1.3),(8.3,1.35),(8.3,1.6),(7.9,1.6)],m['white'],n=72); o.scale=(1,.8,1); o.location=(*dc,12.5)
    tubes([[(dc[0]+7.45*cos(q),dc[1]+7.45*.8*sin(q),z) for z in (12.5,13.9)] for q in [i*pi/20 for i in range(40)]],.05,m['dark'])
    # şemsiyeler + çatı insanları
    um=newcol('umb'); lathe([(1.5,2.0),(0,2.75)],m['white'],n=4,smooth=False,col=um); lathe([(.05,0),(.05,2.6)],m['dark'],n=8,col=um)
    for t in (.36,.44,.52,.60,.68): 
        for a,b in ((0,1),(0,4)):
            A1,B1=Vector(MP[a]),Vector(MP[b]); d=(B1-A1).normalized(); nr=Vector((-d.y,d.x)) if b==1 else Vector((d.y,-d.x)); p=A1.lerp(B1,t)+nr*2.4; inst(um,(p.x,p.y,10.7),math.atan2(d.y,d.x)+pi/4)
    SH=[(.12,.28,.5),(.75,.2,.12),(.85,.65,.2),(.2,.45,.35),(.8,.78,.74)]
    for i,(x,y) in enumerate([(-12,36),(-3,31),(2,29),(3.2,29.4),(9,34),(-16,42),(12,37.5),(-8,33)]): person((x,y,12.6),2.1,R.uniform(-2,2),['stand','photo','walk','point'][i%4],SH[i%5],(.1,.12,.2),long=i%3==0)
def parking(m,x0=-19,x1=19,zt=-1.6):
    c=mat('pk',(.55,.54,.5),.6); W=x1-x0
    box((0,8,zt+.1),(W+1.4,18,.7),c); box((0,8,zt-8.6),(W+1.4,18,.7),c); box((0,8.3,zt-4.2),(W,17.4,.5),c); box((0,17,zt-4.3),(W+1.4,.5,9.4),mat('pkb',(.62,.60,.54),.7))
    for x in (x0-.35,x1+.35): box((x,8.06,zt-4.3),(.7,18,9.4),c)
    st=mat('stripe',(.9,.55,.05),.5); wh=mat('stw',(.9,.9,.88),.5); bl=mat('tubl',(1,.86,.66),.4,emit=9)
    cs=[car(m,k) for k in ((.75,.75,.76),(.55,.04,.03),(.04,.13,.36),(.04,.04,.045),(.85,.84,.8),(.10,.28,.22))]; R=random.Random(3)
    for fl in (0,1):
        z=zt-3.95-4.3*fl
        for i in range(7):
            x=x0+W*i/6
            if 0<i<6: box((x,.3,z+1.75),(.6,.6,3.6),c); box((x,.28,z+.75),(.65,.65,1.3),st)
        for i in range(12):
            x=x0+W*(i+.5)/12; box((x-W/24,8.4,z+.02),(.12,6,.02),wh)
            if R.random()<.78: inst(R.choice(cs),(x,3.9,z+.02),pi/2*R.choice((1,-1)),.95)
        for x in (-13,-4.5,4.5,13): box((x,6,z+3.55),(4,.16,.1),bl); lamp((x,2.5,z+3.2),60,(1,.85,.65),.6)
def street(m):
    box((0,8.4,.03),(420,9.5,.1),m['asph']); 
    for y in (3.4,13.3): box((0,y,.1),(420,.35,.3),m['white'])
    box((0,15.5,.08),(420,4.2,.18),m['pave']); box((0,1.6,.06),(420,3.4,.16),m['pave'])
    for i in range(-30,31): box((i*5,8.4,.1),(2.4,.16,.02),m['white'])
    TX=car(m,(.95,.55,.02),True); cs=[TX,car(m,(.75,.75,.76)),car(m,(.55,.04,.03)),TX]
    for i,(x,y) in enumerate([(-24,6.2),(-15,6.2),(3,6.2),(20,6.2),(-19,10.8),(-4,10.8),(11,10.8),(27,10.8)]): inst(cs[i%4],(x,y,.08),0 if y<8 else pi)
SHC=[(.85,.65,.2),(.8,.16,.08),(.2,.45,.5),(.9,.88,.84),(.25,.3,.55),(.6,.12,.3),(.15,.4,.3)]
def walkers(L,h=2.7):
    for i,(x,y,p,rz) in enumerate(L): person((x,y,.18),h,rz,p,SHC[i%7],[(.1,.12,.25),(.2,.16,.12),(.12,.12,.14)][i%3],[(.05,.03,.02),(.25,.12,.05),(.4,.25,.1)][i%3],long=i%2==1)
def big(T,flat=54,hyc=44):
    import city; city.HYC=hyc; city.FLAT=flat
def forest(T,n,seed,reg):
    R=random.Random(seed)
    for _ in range(n):
        x,y=R.uniform(reg[0],reg[1]),R.uniform(reg[2],reg[3]); t,s=R.choice(T); inst(t,(x,y,hill(x,y)-.2),R.random()*6,s*R.uniform(.8,1.3))
def shot_final(T):
    m=M(); big(T); terrain(m,hole=(-19.8,19.8,-10.6,-1.2)); V=variants(m,.3); scatter_city(V,T,1,rmin=76,n=380); forest(T,70,2,(-75,75,68,108)); forest(T,12,3,(-62,-40,30,66)); forest(T,12,4,(44,66,30,66))
    lathe([(0,.1),(48,.1)],m['pave'],n=64,c=(0,44,0)) if False else None
    lathe([(0,.13),(19,.13),(19,-.5)],m['pave'],n=72,c=(0,32,0),smooth=False); street(m); parking(m); newmall(m);
    for x in (-27,-21,22,28): inst(T[0][0],(x,16.8,.1),x,T[0][1]*.8)
    shaft(m,c=CF,z0=5); capsule(m,CF,night=True)
    for a in (0,1,2,3): q=a*pi/2+.78; lamp((CF[0]+5.6*cos(q),CF[1]+5.6*sin(q),13.4),1300,(1,.40,.12),.4)
    lc=load('street_lamp_01'); a,b=bounds(lc)
    for x in (-30,-12,12,30): inst(lc,(x,1.4,.1),0,6/(b.z-a.z)); lamp((x,1.2,5.4),220,(1,.66,.32),.25)
    for x in (-5,5): lamp((x,17,3.2),260,(1,.7,.4),.4)
    walkers([(-7,1.2,'photo',2.9),(-9.5,1.3,'point',3.3),(3,1.2,'walk',1.57),(5.4,1.4,'walk',1.4),(20,1.1,'walk',-1.5),(-19,1.3,'walk',1.5),(-3,15.5,'walk',1.4),(4,15.2,'stand',.3),(9,16,'walk',-1.4),(-10,17,'walk',1.2)])
    camera((-9,-88,47),(2.5,30,22),35); return .1
def oldmall(m):
    dg=mat('og',(.025,.035,.045),.05); W,y0,y1,H=29,21,50,10.5; box((0,(y0+y1)/2,H/2),(2*W,y1-y0,H),dg); box((0,(y0+y1)/2,H+.1),(2*W+.5,y1-y0+.5,.5),mat('ob',(.12,.12,.125),.4)); 
    L=[[(x*1.45,y0-.05,.1),(x*1.45,y0-.05,H)] for x in range(-20,21)]+[[(-W,y0-.05,z*1.31),(W,y0-.05,z*1.31)] for z in range(1,8)]+[[(-W-.05,y0+i*1.45,.1),(-W-.05,y0+i*1.45,H)] for i in range(20)]+[[(-W-.05,y0,z*1.31),(-W-.05,y1,z*1.31)] for z in range(1,8)]+[[(W+.05,y0+i*1.45,.1),(W+.05,y0+i*1.45,H)] for i in range(20)]; tubes(L,.045,mat('om',(.22,.23,.24),.4,.4))
    # kemerli atriyum
    ax,r,zc=-9,6.2,8.6; yf=19.2; n=32; arc=[(ax+r*cos(pi-i*pi/n),zc+r*sin(pi-i*pi/n)) for i in range(n+1)]; pr=[(ax-r,.1)]+arc+[(ax+r,.1)]; k=len(pr); ag=mat('atg',(.10,.17,.19),.08)
    mesh('at',[(x,yf,z) for x,z in pr]+[(x,46,z) for x,z in pr],[(i,i+1,k+i+1,k+i) for i in range(k-1)]+[tuple(range(k-1,-1,-1))],ag)
    ar=lambda q,y=yf-.06:[(ax+q*cos(pi-i*pi/n),y,zc+q*sin(pi-i*pi/n)) for i in range(n+1)]
    fw=mat('fw',(.80,.80,.77),.4); tubes([ar(r),[(ax-r,yf-.06,.1),(ax-r,yf-.06,zc)],[(ax+r,yf-.06,.1),(ax+r,yf-.06,zc)]],.3,mat('ob')); 
    tubes([ar(2.6),ar(4.4),[(ax-r,yf-.06,zc),(ax+r,yf-.06,zc)]]+[[(ax+2.6*cos(q),yf-.06,zc+2.6*sin(q)),(ax+r*cos(q),yf-.06,zc+r*sin(q))] for q in [i*pi/8 for i in range(9)]]+[[(ax-r,yf-.06,z),(ax+r,yf-.06,z)] for z in (3.4,5.2,7)]+[[(ax+x,yf-.06,.1),(ax+x,yf-.06,zc)] for x in (-4,-2,0,2,4)],.09,fw)
    tubes([ar(r+.05,y) for y in range(22,46,2)],.09,fw)
    for x in (-3,-1,1,3): box((ax+x,yf-.1,1.6),(1.7,.08,2.8),mat('owarm',(1,.7,.4),.5,emit=1.6))
    for i in range(4): box((ax,18.6-i*.5,.9-i*.22),(12,.55,.25),m['pave'])
def shot_old(T):
    m=M(); big(T); terrain(m); V=variants(m); scatter_city(V,T,1,rmin=76,n=380); forest(T,60,2,(-75,75,72,108)); forest(T,8,3,(-52,-36,24,60)); forest(T,8,4,(40,56,24,60)); street(m); oldmall(m); shaft(m,c=CF,z0=5); capsule(m,CF)
    c2=[(-30,'t'),(24,'j')]; 
    forest(T,0,1,(0,1,0,1)); inst(T[0][0],(-24,16.5,.1),1,T[0][1]); inst(T[0][0],(20,16.6,.1),3,T[0][1]*.9)
    walkers([(-12,16.2,'walk',2.9),(-8,16,'walk',2.6),(-5.5,16.4,'walk',-2.8),(1,15.6,'walk',1.5),(5,15.3,'walk',-1.5),(12,15.6,'walk',1.4),(-16,15.4,'walk',1.5),(-9,1.2,'point',3.0),(-6.7,1.4,'stand',3.1),(8,1.1,'walk',1.5),(-19,1.2,'walk',1.4)])
    camera((8,-88,40),(0,30,24),36); return 0
if __name__=='__main__':
    name,out,pct,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); reset(); T=trees()
    ex=globals()['shot_'+name](T)
    if name=='final': world('belfast_sunset_puresky',radians(200),.42,1.5); sun((72,0,-52),3.4,(1,.55,.24),2)
    elif name=='open': world('kloofendal_48d_partly_cloudy_puresky',radians(200),1.0); sun((50,0,-28),4.2)
    else: world('kloofendal_48d_partly_cloudy_puresky',radians(200),1.0); sun((48,0,-34),4.2)
    import time; t=time.time(); render(out,pct,spp,ex); print('RENDER',time.time()-t)
