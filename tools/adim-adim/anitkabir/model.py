"""Anıtkabir modeli. 1 birim = 1 m. Meydan x[-64.5,64.5] y[0,84]; mozole y 101'den arkaya; Aslanlı Yol -x yönünde."""
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import city
from city import *
from mathutils import noise
RX=(-64.5-262,-64.5); RY=42; MZ=8.0; MY=(111,168.35); MX=20.82
def ahill(x,y,flat=None):
    dx=max(0,x-88,-345-x); dy=max(0,y-200,-60-y); d=math.hypot(dx,dy)
    if x<-80 and y>66: d=max(d,min(y-66,max(0,-80-x)))
    return -26*(1-math.exp(-(d/70)**2))+.5*sin(x*.07+y*.05)*min(1,d/20)
def stone(name,col,h=.85,w=1.7,joint=.35):
    """kesme taş: z'de sıra, x+y'de şaşırtmalı derz"""
    if name in MATS: return MATS[name]
    m=mat(name,tex='concrete_wall_004',scale=.09,tint=col,bump=.25); N,L=m.node_tree.nodes,m.node_tree.links; b=N['Principled BSDF']
    src=b.inputs['Base Color'].links[0].from_socket; g=N.new('ShaderNodeTexCoord'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Object'],s.inputs[0])
    def M(op,a,c=None):
        n=N.new('ShaderNodeMath'); n.operation=op
        for i,v in enumerate((a,c)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L.new(v,n.inputs[i])
        return n.outputs[0]
    zz=M('DIVIDE',s.outputs[2],h); fl=M('FLOOR',zz); u=M('ADD',M('DIVIDE',M('ADD',s.outputs[0],s.outputs[1]),w),M('MULTIPLY',fl,.5))
    j=M('MAXIMUM',M('LESS_THAN',M('FRACT',zz),.05),M('LESS_THAN',M('FRACT',u),.028))
    wn=N.new('ShaderNodeTexWhiteNoise'); cv=N.new('ShaderNodeCombineXYZ'); L.new(M('FLOOR',u),cv.inputs[0]); L.new(fl,cv.inputs[1]); L.new(cv.outputs[0],wn.inputs[0])
    k=M('MULTIPLY',M('SUBTRACT',1,M('MULTIPLY',j,joint)),M('ADD',.88,M('MULTIPLY',wn.outputs[0],.2)))
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.clamp_result=False
    cc=N.new('ShaderNodeCombineColor'); [L.new(k,cc.inputs[i]) for i in range(3)]; L.new(src,mx.inputs[6]); L.new(cc.outputs[0],mx.inputs[7]); L.new(mx.outputs[2],b.inputs['Base Color']); return m
def marble(name,c1,c2,scale=.6,rough=.18):
    if name in MATS: return MATS[name]
    m=mat(name,c1,rough); N,L=m.node_tree.nodes,m.node_tree.links; g=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=9; n.inputs['Distortion'].default_value=2.2
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.47; e[0].color=(*c1,1); e[1].position=.53; e[1].color=(*c1,1); q=e.new(.5); q.color=(*c2,1)
    L.new(g.outputs['Object'],n.inputs['Vector']); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],N['Principled BSDF'].inputs['Base Color']); return m
def AM():
    m=M(); m.update(trav=stone('trav',(3.1,2.36,1.36)),bej=mat('bej',(.8,.74,.62),.7,tex='concrete_wall_004',scale=.09,tint=(3.0,2.62,1.98),bump=.25),lead=mat('lead',(.42,.40,.36),.6),
      wm=marble('wm',(.74,.72,.68),(.62,.60,.57),.8,.25),red=marble('red',(.24,.035,.028),(.42,.17,.14),1.3,.16),gold=mat('gold',(1,.62,.16),.3,.8),brz=mat('brz2',(.16,.09,.04),.4,.6),
      kr=mat('kr',(.40,.25,.17),.75),kk=mat('kk',(.29,.26,.21),.75),ks=mat('ks',(.51,.41,.27),.75),kb=mat('kb',(.53,.46,.35),.75),stp=mat('stp',(.53,.45,.34),.7),stp2=mat('stp2',(.33,.27,.19),.8),jun=mat('jun',(.045,.115,.035),.8)); m.update(ma=stone('ma',(3.05,2.12,1.08),.46,1.25,.30),kab=mat('kab',(.60,.40,.20),.8,tex='concrete_wall_004',scale=.2,tint=(2.9,1.95,1.0),bump=.4),kazan=mat('kazan',(.018,.02,.018),.35,.5),gol=mat('gol',(.42,.31,.18),.8),cati=mat('cati',(.50,.47,.42),.8)); return m
def tower(m,x,y,z=0,rz=0):
    w,d,h=10.85,8.8,7.2
    if rz: w,d=d,w
    box((x,y,z+h/2),(w,d,h),m['trav']); box((x,y,z+.25),(w+.5,d+.5,.5),m['bej']); box((x,y,z+h+.2),(w+.7,d+.7,.45),m['bej']); box((x,y,z+h+.6),(w+1.1,d+1.1,.4),m['bej'])
    a,b,t=w/2+.4,d/2+.4,z+h+.8; mesh('pyr',[(x-a,y-b,t),(x+a,y-b,t),(x+a,y+b,t),(x-a,y+b,t),(x,y,t+3.3)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],m['lead'])
    tubes([[(x,y,t+3.1),(x,y,t+4.6)]],.09,m['brz']); lathe([(0,0),(.28,.5),(0,1.5)],m['brz'],n=12,c=(x,y,t+4.2))
    for s in (-1,1):
        for (cx,cy,sx,sy) in ((x,y+s*d/2,1,0),(x+s*w/2,y,0,1)):
            box((cx,cy,z+2.1),(sx*3.0+.24,sy*3.0+.24,4.2),m['wm']); box((cx,cy,z+1.8),(sx*2.0+.36,sy*2.0+.36,3.6),m['brz'])
            box((cx,cy,z+4.75),(sx*2.4+.22,sy*2.4+.22,.7),mat('moz',(.05,.28,.34),.4))
            for q in (-1,1): box((cx+sx*q*3.6,cy+sy*q*3.0,z+3.2),(sx*1.0+.2,sy*1.0+.2,2.2),m['win'])
def gallery(m,a,b,axis,at,face,depth=8,h=6.0,both=False):
    """a..b arası revak; axis 'x'/'y', at: orta çizgi, face: meydana bakan yön"""
    L=b-a; mid=(a+b)/2; P=(lambda u,v,z:(u,at+v,z)) if axis=='x' else (lambda u,v,z:(at+v,u,z)); D=(lambda l,w,z:(l,w,z)) if axis=='x' else (lambda l,w,z:(w,l,z))
    box(P(mid,0,-.6),D(L,depth+.4,1.8),m['bej']); box(P(mid,0,h+.45),D(L,depth+.3,.9),m['trav']); box(P(mid,0,h+1.0),D(L,depth+.9,.35),m['bej'])
    if not both:
        box(P(mid,-face*(depth/2-.3),h/2),D(L,.6,h),m['trav']); n=int(L/4)
        for i in range(n): box(P(a+L*(i+.5)/n,-face*(depth/2-.3),3.0),D(1.3,.7,2.4),m['win'])
    n=max(2,round(L/4.2))
    for i in range(n+1):
        for s in ((face,) if not both else (-1,1)): box(P(a+.4+(L-.8)*i/n,s*(depth/2-.45),h/2),D(.8,.8,h),m['bej'])
def plaza(m,nx=22,ny=14):
    x0,x1,y0,y1=-64.5,64.5,0,84; W=(x1-x0)/nx; H=(y1-y0)/ny; v=[];f=[];mi=[]
    def q(P,k): n=len(v); v.extend(P); f.append(tuple(range(n,n+len(P)))); mi.append(k)
    q([(x0,y0,.02),(x1,y0,.02),(x1,y1,.02),(x0,y1,.02)],0)
    for i in range(nx):
        for j in range(ny):
            a,b=x0+W*i,y0+H*j; g=.32; X0,X1,Y0,Y1=a+g,a+W-g,b+g,b+H-g; cx,cy=a+W/2,b+H/2
            q([(X0,Y0,.03),(X1,Y0,.03),(X1,Y1,.03),(X0,Y1,.03)],1 if (i+j)%2 else 2)
            for s,k,z in ((.62,3,.04),(.50,1,.05),(.22,0,.06)): q([(cx-W/2*s,cy,z),(cx,cy-H/2*s,z),(cx+W/2*s,cy,z),(cx,cy+H/2*s,z)],k)
    o=mesh('plaza',v,f); [o.data.materials.append(m[k]) for k in ('kk','kb','ks','kr')]; o.data.polygons.foreach_set('material_index',mi)
def yazi(t,loc,size,m,font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',rx=pi/2):
    cu=bpy.data.curves.new('yz','FONT'); cu.body=t; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.03; cu.materials.append(m)
    if os.path.exists(font): cu.font=bpy.data.fonts.load(font,check_existing=True)
    o=bpy.data.objects.new('yz',cu); o.location=loc; o.rotation_euler[0]=rx; bpy.context.scene.collection.objects.link(o); return o
def mozole(m,front=True):
    """Oranlar fotoğraftan: 41,65x57,35 m sütunlu blok, 8x14 kare ayak, düz çatı, geniş saçak kuşağı."""
    y0,y1=MY; cy=(y0+y1)/2; z=MZ; st=m['ma']; lt=m['bej']; K=1.95; H=14.4
    box((0,cy+1,z/2),(52,72,z),st); box((0,cy+1,z-.12),(52.4,72.4,.3),lt)
    # merdiven: aşağı doğru genişleyen 42 basamak
    n=42; dz=z/n; run=.40; yt=y0-7; ys=yt-n*run
    for i in range(n):
        hw=30.5-8.5*i/(n-1); ya=ys+i*run; box((0,(ya+yt+1)/2,dz*(i+.5)),(2*hw,yt+1-ya,dz),m['stp']); box((0,ya-.012,dz*(i+.30)),(2*hw,.03,dz*.6),m['stp2'])
    # kabartmalı duvarlar + meşaleler
    for s in (-1,1):
        yw=yt-6.5; xa,xb=22.5,47; box((s*(xa+xb)/2,(yw+y0+8)/2,z/2),(xb-xa,y0+8-yw,z),st); box((s*(xa+xb)/2,(yw+y0+8)/2,z+.08),(xb-xa+.5,y0+8.5-yw,.35),lt)
        R=random.Random(7+s)
        for i in range(46):
            x=s*(xa+3.2+i*.45); h=R.uniform(1.5,2.0); zz=3.0+R.uniform(-.1,1.5); d=.11
            ball_((x,yw-.02,zz+h*.45),(.27,d,h*.52),m['kab']); ball_((x+R.uniform(-.12,.12),yw-.05,zz+h*1.12),(.20,d*.8,.24),m['kab']); ball_((x+R.choice((-1,1))*.36,yw-.03,zz+h*.7),(.34,d*.6,.12),m['kab'])
            if i%9==4: ball_((x,yw,zz+.35),(1.0,d*1.2,.55),m['kab']); ball_((x+.95,yw,zz+1.05),(.30,d,.45),m['kab'])
        for x in (27,33.5,40): lathe([(.35,0),(.3,.55),(.6,.75),(1.5,1.35),(1.6,1.5),(1.35,1.42),(0,1.1)],m['kazan'],n=28,c=(s*x,yw+2.6,z+.25))
        box((s*55.5,yw+4,2.1),(17,1.4,4.2),st); box((s*55.5,yw+4,4.3),(17,1.8,.3),lt)
    # hitabet kürsüsü
    i=27; py=ys+i*run; box((0,py+.9,dz*i+.95),(9.6,2.0,1.9),m['wm'],bevel=.05); box((0,py+.6,dz*i+1.95),(10.0,2.8,.18),m['wm'],bevel=.04)
    yazi('HAKİMİYET KAYITSIZ ŞARTSIZ MİLLETİNDİR',(0,py-.12,dz*i+1.1),.40,m['gold'])
    # ayaklar
    xs=[-MX+K/2+i*(2*MX-K)/7 for i in range(8)]; xs[3]-=.35; xs[4]+=.35; yy=[y0+K/2+i*(y1-y0-K)/13 for i in range(14)]
    pil=[(x,y) for x in xs for y in (yy[0],yy[-1])]+[(x,y) for y in yy[1:-1] for x in (xs[0],xs[-1])]
    for x,y in pil: box((x,y,z+H/2),(K,K,H),st,bevel=.04)
    zt=z+H; cv=mat('tavan',(.46,.27,.13),.6)
    def halka(o,zc,h,mm,w=2.6): # içi boş dikdörtgen kuşak
        X=MX+o; Y0=y0-o; Y1=y1+o
        for sx in (-1,1): box((sx*(X-w/2),cy,zc),(w,Y1-Y0,h),mm)
        for yq in (Y0+w/2,Y1-w/2): box((0,yq,zc),(2*X-2*w,w,h),mm)
    halka(.03,zt+.45,.9,lt); halka(0,zt+2.2,2.6,st)
    box((0,cy,zt+3.0),(2*MX-2,y1-y0-2,1),cv)
    vv=[];ff=[]
    def dis(o,zc,h,w,step,off=0):
        P=[]
        for t in range(int(2*MX/step)+1): x=-MX+off+t*step; P+=[(x,y0-o),(x,y1+o)] if x<=MX else []
        for t in range(int((y1-y0)/step)+1): y=y0+off+t*step; P+=[(-MX-o,y),(MX+o,y)] if y<=y1 else []
        for x,y in P:
            n0=len(vv); vv.extend([(x+p*w,y+q*w,zc+r) for r in (-h/2,h/2) for p,q in ((-1,-1),(1,-1),(1,1),(-1,1))]); ff.extend([tuple(n0+i for i in g) for g in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))])
    halka(.18,zt+3.62,.25,lt); halka(.30,zt+4.05,.62,m['gol']); dis(.42,zt+4.02,.5,.17,.62); halka(.55,zt+4.42,.18,lt); halka(.62,zt+4.68,.36,m['gol']); dis(.75,zt+4.68,.3,.17,.62,.31); halka(.98,zt+4.98,.28,lt); halka(1.12,zt+5.25,.3,lt)
    mesh('mukarnas',vv,ff,lt)
    box((0,cy,zt+5.0),(2*MX-2,y1-y0-2,.5),m['cati']); box((0,cy,zt+5.4),(24,38,.4),m['cati'])
    if front:   # iç kütle, kapı, yazıtlar
        w,d=30.5,46.5; yf=cy-d/2; dw=7.6
        for s in (-1,1): box((s*(dw/2+(w/2-dw/2)/2),yf+.75,z+8.4),(w/2-dw/2,1.5,16.8),st); box((s*(w/2-.75),cy,z+8.4),(1.5,d-3.1,16.8),st)
        box((0,cy+d/2-.75,z+8.4),(w,1.5,16.8),st); box((0,yf+.75,z+15),(dw-.01,1.48,3.6),st)
        box((0,yf+7,z+7),(w-3.2,.4,14),mat('ic',(.030,.022,.016),.6)); 
        for s in (-1,1): box((s*(dw/2-.45),yf+.6,z+6.5),(.9,1.9,13),m['wm']); 
        box((0,yf+.6,z+12.7),(dw,1.9,1.1),m['wm']); g=[]
        for i in range(8): g.append([(-2.8+i*.8,yf+1.2,z+.1),(-2.8+i*.8,yf+1.2,z+4.6)])
        for k in range(6): g.append([(-2.8,yf+1.2,z+.3+k*.85),(2.8,yf+1.2,z+.3+k*.85)])
        tubes(g,.06,m['brz'])
        for s in (-1,1):
            R=random.Random(20+s); x0=s*9.4-3.9
            for k in range(26):
                x=x0; xe=x0+7.8-(R.uniform(1,4) if k in (6,13,19,25) else 0); zz=z+11.2-k*.36
                while x<xe-.3: l=min(R.uniform(.35,1.15),xe-x); box((x+l/2,yf-.05,zz),(l,.10,.19),m['gold']); x+=l+.16
def ball_(c,s,m): 
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=14,v_segments=10,radius=1); [setattr(v,'co',Vector((v.co.x*s[0]+c[0],v.co.y*s[1]+c[1],v.co.z*s[2]+c[2]))) for v in bm.verts]
    for f in bm.faces: f.smooth=True
    me=bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new('e',me); bpy.context.scene.collection.objects.link(o); return o
def lion(m):
    """yatan aslan, +x'e bakar; tek parça taş heykel"""
    c=newcol('lion'); P=[((-.15,0,.80),(1.35,.50,.52),0),((-1.15,.30,.62),(.62,.34,.60),0),((-1.15,-.30,.62),(.62,.34,.60),0),((.75,0,.95),(.55,.50,.66),0),((1.05,0,1.45),(.50,.50,.56),0),((1.30,0,1.70),(.40,.36,.38),0),((1.62,0,1.58),(.25,.23,.20),0),((1.70,0,1.44),(.18,.19,.11),0),((1.18,.33,1.98),(.10,.11,.15),0),((1.18,-.33,1.98),(.10,.11,.15),0),
       ((1.35,.33,.26),(.95,.19,.19),0),((1.35,-.33,.26),(.95,.19,.19),0),((2.15,.33,.22),(.28,.23,.18),0),((2.15,-.33,.22),(.28,.23,.18),0),((-.70,.62,.20),(.55,.17,.17),0),((-.70,-.62,.20),(.55,.17,.17),0),((-1.7,.35,.18),(.5,.12,.12),0)]
    obs=[ball_(a,s,m) for a,s,_ in P]; bm=bmesh.new()
    for o in obs: bm.from_mesh(o.data); bpy.data.objects.remove(o)
    me=bpy.data.meshes.new('lion'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new('lion',me); c.objects.link(o)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.045; r.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.factor=.6; s.iterations=5
    dk=mat('goz',(.10,.09,.08),.7)
    for q in (-1,1): e=ball_((1.62,q*.17,1.78),(.05,.05,.04),dk); bpy.context.scene.collection.objects.unlink(e); c.objects.link(e)
    for i in range(7):   # yele yivleri
        a=-pi*.62+i*pi*1.24/6; box((.98,.50*sin(a),1.52+.52*cos(a)),(.42,.07,.07),m,col=c,bevel=.02)
    return c
def juniper(m,h=5,seed=0):
    R=random.Random(seed); v=[];f=[]
    for i in range(5200):
        t=R.random()**.8; a=R.random()*2*pi; r=h*.21*(1-t)**.75*(.8+.35*R.random())*(1+.12*sin(a*5+t*9)); z=.25+h*t; p=Vector((r*cos(a),r*sin(a),z)); d=Vector((cos(a)*.6,sin(a)*.6,.9+R.random()*.5)).normalized(); s=.34*(1-.45*t); sd=d.cross(Vector((R.random()-.5,R.random()-.5,R.random()-.5))).normalized()*s*.22
        n=len(v); v+=[p-sd,p+sd,p+d*s]; f.append((n,n+1,n+2))
    c=newcol('jun'); o=mesh('jun',v,f,m['jun'],col=c); lathe([(h*.17,.3),(h*.15,h*.35),(h*.07,h*.75),(0,h*.93)],mat('junin',(.012,.03,.01),.9),n=10,col=c); return c
def slabs(m,x0,x1,y0,y1,z=.16,gap=.10,seed=2):
    R=random.Random(seed); v=[];f=[]; x=x0
    while x<x1:
        w=R.uniform(.9,1.5); y=y0
        while y<y1-.3:
            l=min(R.uniform(1.2,2.6),y1-y); 
            if y1-y-l<.6: l=y1-y
            n=len(v); a,b,c,d=x+gap/2,x+w-gap/2,y+gap/2,y+l-gap/2; e=.03; h=z+R.uniform(-.012,.012)
            v+=[(a,c,0),(b,c,0),(b,d,0),(a,d,0),(a,c,h-e),(b,c,h-e),(b,d,h-e),(a,d,h-e),(a+e,c+e,h),(b-e,c+e,h),(b-e,d-e,h),(a+e,d-e,h)]
            f+=[tuple(n+i for i in q) for q in ((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,9,8),(5,6,10,9),(6,7,11,10),(7,4,8,11),(8,9,10,11))]; y+=l
        x+=w
    mesh('slab',v,f,m['bej'])
def road(m,detail=True):
    a,b=RX; box(((a+b)/2,RY,.02),(b-a,13.4,.1),m['grass']); slabs(m,a,b,RY-6.4,RY+6.4)
    L=lion(mat('aslan',(.80,.76,.68),.75,tex='concrete_wall_004',scale=.3,tint=(3.9,3.7,3.3),bump=.3)); J=[juniper(m,h,i) for i,h in enumerate((5.2,4.5,5.8))]
    xs=[a+22+k*(b-a-44)/5 for k in range(6)]
    for s in (-1,1):
        for x in xs:
            for q in (-1.9,1.9): box((x+q,RY+s*8.7,.3),(2.3,5.4,.6),m['bej'],bevel=.05); inst(L,(x+q,RY+s*8.5,.6),-s*pi/2,1.12)
        n=58; R=random.Random(5+s)
        for i in range(n): inst(J[i%3],(a+4+(b-a-8)*i/(n-1),RY+s*(13.6+R.uniform(-.5,.5)),0),R.random()*6,R.uniform(.85,1.1))
        box(((a+b)/2,RY+s*11.8,.25),(b-a,.5,.5),m['bej'])
        tower(m,a-2,RY+s*13,rz=1)
def flag(m,x,y,z=0,h=29.5,wv=1):
    box((x,y,z+1.6),(3.2,3.2,3.2),m['bej']); lathe([(.32,0),(.12,h),(0,h+.2)],m['steel'],n=16,c=(x,y,z+3))
    W,H=9.0,6.0; n=48; v=[];f=[]; top=z+h+2.4
    for i in range(n+1):
        for j in (0,1): u=i/n; w=.6*u*sin(u*9+.8)*wv; v.append((x+(.15+W*u)*.72+w*.7,y-(.15+W*u)*.69+w*.7,top-H*(1-j)-.5*u*u+.12*sin(u*7)))
    f=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)]; o=mesh('bayrak',v,f,smooth=True); uv=o.data.uv_layers.new()
    for p in o.data.polygons:
        for l in p.loop_indices: k=o.data.loops[l].vertex_index; uv.data[l].uv=((k//2)/n,k%2)
    b=bpy.data.materials.new('bayrak'); b.use_nodes=True; N,L=b.node_tree.nodes,b.node_tree.links; t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{A}/bayrak.png'); L.new(t.outputs[0],N['Principled BSDF'].inputs['Base Color']); N['Principled BSDF'].inputs['Roughness'].default_value=.7; o.data.materials.append(b)
def complex_(m,front=True,rd=True):
    plaza(m); mozole(m)
    for s in (-1,1):
        X=s*69.5
        for y in (-4,29.5,54.5,88): tower(m,X,y,rz=1)
        gallery(m,1.5,24,'y',X,-s); gallery(m,60,82.5,'y',X,-s)
    if front: gallery(m,-64,-20,'x',-4,1); gallery(m,20,64,'x',-4,1); gallery(m,-20,20,'x',-4,1,both=True)
    box((0,85.4,.2),(129,3.2,.4),m['bej'])
    flag(m,80,RY)
    box((72,RY,.1),(16,16,.2),m['bej']); box((-72,RY,.1),(16,13,.2),m['bej'])
    if rd: road(m)
SHC=[(.75,.12,.08),(.10,.25,.45),(.85,.62,.15),(.16,.38,.30),(.80,.78,.74),(.45,.16,.30),(.30,.32,.36)]; SHP=[(.07,.10,.2),(.14,.13,.13),(.35,.28,.2)]; HA=[(.05,.03,.02),(.18,.09,.04),(.03,.03,.03)]
def crowd(pts,h=2.3,seed=1,poses=('walk','walkB','stand'),rz=None):
    R=random.Random(seed)
    for i,p in enumerate(pts): person((p[0],p[1],p[2] if len(p)>2 else .05),h*R.uniform(.92,1.05),(R.uniform(-pi,pi) if rz is None else rz+R.uniform(-.25,.25)),R.choice(poses),R.choice(SHC),R.choice(SHP),R.choice(HA),long=R.random()<.45)
def scatter(V,T,n=520,seed=1,ymax=640,trees=True,inner=True):
    R=random.Random(seed); pts=[]; k=0
    while len(pts)<n and k<n*12:
        k+=1; y=-10+(ymax+10)*R.random()**1.1; x=(R.random()*2-1)*(150+y*.55)
        if city.hill(x,y)>-19: continue
        if any(abs(x-a)<12 and abs(y-b)<12 for a,b in pts): continue
        pts.append((x,y)); inst(R.choice(V),(x,y,city.hill(x,y)-.4),R.choice([0,pi/2,pi])+R.uniform(-.08,.08),1.15)
        if trees and R.random()<.6: t,s=R.choice(T); inst(t,(x+7,y,city.hill(x+7,y)-.2),R.random()*6,s*1.2)
def wood_(T,n,area,seed=3,ok=lambda x,y:True,s=1.35):
    R=random.Random(seed); 
    for _ in range(n):
        x,y=R.uniform(*area[:2]),R.uniform(*area[2:])
        if ok(x,y): t,q=R.choice(T); inst(t,(x,y,city.hill(x,y)-.15),R.random()*6,q*s*R.uniform(.8,1.3))
