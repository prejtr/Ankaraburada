"""Gerçek oranlı otomobiller (sedan, hatchback, SUV). +x'e bakar, 1 birim = 1 m."""
import sys
from lib import *
import numpy as np
def _boya(c): 
    k='boya%s'%(c,)
    if k in MATS: return MATS[k]
    m=mat(k,c,.32,.15); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value=.8; b.inputs['Coat Roughness'].default_value=.06; return m
TIP=dict( # x istasyonları: (x, üst z, yarı genişlik) ; cam: alt arka, alt ön, üst arka, üst ön, tavan z
 sedan=dict(L=[(-2.28,.80,.66),(-2.20,.93,.78),(-1.9,1.00,.86),(-1.3,1.00,.90),(-.3,.98,.91),(.75,.97,.90),(1.35,.93,.89),(1.85,.87,.87),(2.12,.79,.82),(2.26,.66,.72)],cam=(-1.78,1.06,-1.0,.24,1.45),t=(-1.36,1.38),r=.325),
 hatch=dict(L=[(-1.98,.82,.68),(-1.93,.98,.80),(-1.7,1.03,.86),(-1.1,1.01,.89),(-.2,.99,.90),(.70,.98,.89),(1.25,.95,.88),(1.68,.89,.86),(1.92,.81,.81),(2.04,.68,.71)],cam=(-1.90,1.02,-1.55,.24,1.49),t=(-1.24,1.28),r=.32),
 suv=dict(L=[(-2.18,.95,.72),(-2.12,1.10,.84),(-1.9,1.14,.90),(-1.2,1.13,.93),(-.2,1.11,.94),(.80,1.10,.93),(1.40,1.07,.92),(1.90,1.02,.90),(2.10,.94,.85),(2.22,.80,.76)],cam=(-2.04,1.10,-1.75,.34,1.68),t=(-1.34,1.38),r=.37))
def araba(tip='sedan',renk=(.75,.75,.75)):
    P=TIP[tip]; c=newcol('araba'); B=_boya(renk); G=mat('acam',(.012,.016,.02),.05); K=mat('aplast',(.018,.018,.02),.6); T=mat('lastik',(.015,.015,.016),.85); J=mat('jant',(.55,.56,.58),.3,.8); F=mat('far',(.85,.88,.92),.08); S=mat('stop',(.45,.01,.01),.15); W=mat('plaka',(.8,.8,.78),.5)
    zb=.22 if tip!='suv' else .30; X=np.array([l[0] for l in P['L']]); ZT=np.array([l[1] for l in P['L']]); HWd=np.array([l[2] for l in P['L']]); r=P['r']
    # alt gövde: kesitlerden örülen, yumuşatılmış kabuk
    xs=np.unique(np.concatenate([X,np.linspace(X[0],X[-1],22)])); v=[];f=[]; n=0
    def kesit(x):
        zt=np.interp(x,X,ZT); w=np.interp(x,X,HWd); e=min(1,(x-X[0])/.35,(X[-1]-x)/.35); b=zb+.10*(1-e)**2; h=zt-b
        return [(0,zt+.025),(.45*w,zt+.02),(.80*w,zt-.005),(.95*w,zt-.07),(w,zt-.24*h/.7),(w*1.005,b+.50*h),(w*.985,b+.22*h),(w*.95,b+.04),(w*.80,b),(0,b)]
    for x in xs:
        q=kesit(x); ring=[(x,y,z) for y,z in q]+[(x,-y,z) for y,z in q[-2:0:-1]]; k=len(ring); v+=ring; n+=1
    for i in range(n-1): f+=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for j in range(k)]
    f+=[tuple(range(k-1,-1,-1)),tuple((n-1)*k+j for j in range(k))]; g=mesh('govde',v,f,B,True,col=c)
    # davlumbaz: tekerlek yuvaları
    for tx in P['t']:
        cu=lathe([(0,-1.2),(r+.075,-1.2),(r+.075,1.2),(0,1.2)],K,n=40); cu.data.transform(Matrix.Translation((tx,0,r))@Matrix.Rotation(pi/2,4,'X')); bpy.context.scene.collection.objects.unlink(cu); c2=newcol('kes'); c2.objects.link(cu)
        b=g.modifiers.new('b','BOOLEAN'); b.object=cu; b.operation='DIFFERENCE'; b.solver='EXACT'
        box((tx,0,zb+.27),(2*r+.10,1.36,.46),K,col=c)
        for s in (-1,1):
            y=s*(np.interp(tx,X,HWd)-.115)
            def tek(pr,mm,n=36): o=lathe(pr,mm,n=n,col=c); o.data.transform(Matrix.Translation((tx,y,r))@Matrix.Rotation(-s*pi/2,4,'X')); return o
            tek([(r*.66,-.10),(r*.93,-.105),(r,-.07),(r,.07),(r*.93,.105),(r*.70,.10),(r*.66,.08)],T); tek([(r*.70,.092),(r*.66,.10),(r*.62,.05),(r*.60,-.02),(0,-.02)],mat('jantic',(.05,.05,.055),.5)); tek([(0,.075),(r*.16,.075),(r*.18,.03)],J,16)
            for q in range(5):
                a=q*2*pi/5+.3; o=box((r*.38,0,.055),(r*.56,r*.17,.035),J,bevel=.01,col=c); o.data.transform(Matrix.Translation((tx,y,r))@Matrix.Rotation(-s*pi/2,4,'X')@Matrix.Rotation(a,4,'Z'))
            o=lathe([(r*.60,.055),(r*.68,.10),(r*.70,.095),(r*.66,.05)],J,n=36,col=c); o.data.transform(Matrix.Translation((tx,y,r))@Matrix.Rotation(-s*pi/2,4,'X'))
    # kabin: camlar + tavan + direkler
    a0,a1,b0,b1,zr=P['cam']; zA=np.interp(a0,X,ZT)-.02; zO=np.interp(a1,X,ZT)-.03; wa=.80*P['L'][4][2]/.91; wt=wa*.80; N=10; v=[];f=[]
    def halka(t):
        x0=a0+(b0-a0)*t; x1=a1+(b1-a1)*t; w=wa+(wt-wa)*t**1.15; ze=lambda x:(zA+(zO-zA)*(x-a0)/(a1-a0))*(1-t)+(zr-.05*((2*(x-b0)/(b1-b0+1e-6)-1)**2))*t; R=.16+.05*t; q=[]
        for (cx,cy,s0) in ((x1-R,w-R,0),(x0+R,w-R,1),(x0+R,-w+R,2),(x1-R,-w+R,3)):
            for i in range(6): a=(s0+i/5)*pi/2; x=cx+R*cos(a)+(.05*(1-t) if s0 in(0,3) else 0); q.append((x,cy+R*sin(a),ze(x)))
        return q
    for i in range(N+1): v+=halka(i/N)
    k=24
    for i in range(N): f+=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for j in range(k)]
    mesh('cam',v,f,G,True,col=c); h=halka(1); hc=[(x,y,z-.012) for x,y,z in h]; cen=((b0+b1)/2,0,zr+.045); ic=[((x+cen[0])/2,y*.55,z+.032) for x,y,z in h]
    vv=[(x+(x-cen[0])*.015,y*1.02,z-.03) for x,y,z in h]+[(x,y,z+.012) for x,y,z in h]+ic+[cen]; ff=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(2) for j in range(k)]+[(2*k+j,2*k+(j+1)%k,3*k) for j in range(k)]; mesh('tavan',vv,ff,B,True,col=c)
    def dir(j,rr,mm): return [Vector(halka(min(i/N,.975))[j]) for i in range(N+1)]
    tubes([[tuple(p) for p in dir(j,0,0)] for j in (2,9,14,21)],.038,B,col=c)
    for s in (-1,1):   # orta direk, cam altı çıtası, kapı çizgileri, kol, ayna
        xm=(a0+a1)/2+.05; z0=np.interp(xm,X,ZT); tubes([[(xm,s*(wa+.003),z0-.02),(xm-.05,s*(wt+.012),zr-.035)]],.028,K,col=c)
        tubes([[(x,s*(np.interp(x,X,HWd)*.955),np.interp(x,X,ZT)-.055) for x in np.linspace(a0+.15,a1-.02,14)]],.010,mat('citа',(.3,.3,.32),.25,.8),col=c)
        for xk in (a1-.12,xm,a0+.62): 
            q=kesit(xk); tubes([[(xk+(.0 if i<3 else .02*i),s*(y+.002),z) for i,(y,z) in enumerate(q[2:8])]],.0055,K,col=c,res=0)
        for xk in (xm+.18,xm-.80): box((xk,s*(np.interp(xk,X,HWd)+.012),np.interp(xk,X,ZT)-.20),(.17,.03,.028),B,bevel=.008,col=c)
        o=ball((a1-.22,s*(wa+.20),np.interp(a1,X,ZT)+.07),1,B,c,s=(.07,.115,.07)); tubes([[(a1-.2,s*(wa+.02),np.interp(a1,X,ZT)+.0),(a1-.2,s*(wa+.16),np.interp(a1,X,ZT)+.05)]],.018,K,col=c)
        # farlar ve stoplar: gövde yüzeyine oturan ince şeritler
        def serit(ucx,yon,h0,h1,mm,uz,pay):
            v=[]; n=12
            for q in range(n+1):
                t=q/n; u=max(0,(t-.42)/.58); x=ucx+yon*.018-yon*(uz*u**1.4+(.02 if u else 0)); w=max(p[0] for p in kesit(min(max(x,X[0]+.001),X[-1]-.001))); zt=np.interp(x,X,ZT); y=w*(.52+.48*min(1,t/.42)); hh=(h1-h0)*(1-.55*t)
                for zz in (h0+hh*.0+.03*t,h0+hh+.03*t): v.append((x,s*(y+.010),min(zt-.075,zz)))
            mesh('serit',v,[(2*q,2*q+1,2*q+3,2*q+2) for q in range(n)],mm,col=c)
        zn=np.interp(X[-1]-.1,X,ZT); serit(X[-1]-.012,1,zn-.20,zn-.085,F,.42,.02); zt_=np.interp(X[0]+.05,X,ZT); serit(X[0]+.012,-1,zt_-.22,zt_-.09,S,.34,.02)
    xe=X[-1]; box((xe-.045,0,zb+.24),(.12,.98,.15),K,bevel=.03,col=c); box((xe-.03,0,zb+.12),(.12,1.15,.07),K,bevel=.02,col=c); box((xe+.022,0,zb+.24),(.012,.50,.11),W,col=c); box((X[0]-.008,0,np.interp(X[0],X,ZT)-.20),(.012,.50,.11),W,col=c); box((X[0]+.02,0,zb+.13),(.10,1.1,.14),K,bevel=.03,col=c)
    return c
RENK=[(.78,.78,.77),(.78,.78,.77),(.36,.37,.39),(.36,.37,.39),(.10,.105,.115),(.015,.015,.018),(.03,.06,.14),(.26,.025,.025)]
def filo():
    R=random.Random(4); return [araba(('sedan','hatch','suv','sedan','hatch')[i%5],RENK[i%8]) for i in range(8)]
if __name__=='__main__':
    import lib
    reset(); mesh('z',[(-40,-40,0),(40,-40,0),(40,40,0),(-40,40,0)],[(0,1,2,3)],mat('z',(.10,.10,.105),.85)); C=filo()
    for i in range(3): inst(C[i],(-5.2+i*5.0,0,0),radians((-50,-40,-28)[i])); 
    for i in range(3): inst(C[i+4],(-5+i*5.2,7,0),radians(140))
    camera((0,-11,3.6),(0,1.5,.6),50); s=bpy.context.scene; world('kloofendal_48d_partly_cloudy_puresky',radians(120),.9); sun((50,0,-30),4.2); lib.RES=(1600,900); s.camera.data.sensor_fit='HORIZONTAL'; render(sys.argv[1],100,12)
