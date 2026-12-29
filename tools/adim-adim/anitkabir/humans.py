"""Gerçek oranlı insanlar: MakeHuman CC0 verisi (ara3d-data paketinden), kendi yükleyicimiz ve kemik pozlarımız."""
import sys
from lib import *
from mhp import pack, D, json, np
import colorsys
from PIL import Image
CAT=json.load(open(f'{D}/catalog.json')); IT={k:{o['id']:o for o in CAT[k]} for k in ('skins','eyes','eyebrows','hair','outfits','shoes','hats')}
BM,BA=pack('base.pack'); B0=BA['positions'].reshape(-1,3).astype(float); NV=len(B0)
WB=np.zeros((NV,len(BM['bones'])),np.float32); _r=np.repeat(np.arange(NV),np.diff(BA['wOff'])); np.add.at(WB,(_r,BA['wBone']),BA['wVal'])
BN=[b['name'] for b in BM['bones']]; BI={n:i for i,n in enumerate(BN)}
_T={}
def target(n):
    if n not in _T:
        _,a=pack('web/targets/'+n+'.pack'); m=_; i=np.cumsum(a['idx'].astype(int)); q=lambda c:np.cumsum((a[c+'lo'].astype(np.uint16)|(a[c+'hi'].astype(np.uint16)<<8)).view(np.int16).astype(int)).astype(np.int16).astype(float)*.001
        _T[n]=(i,np.stack([q('x'),q('y'),q('z')],1))
    return _T[n]
def shape(sex,old=0,heavy=0,seed=0):
    P=B0.copy(); yo=(('young',1-old),('old',old)); R=random.Random(seed)
    def ad(n,w):
        if w: i,d=target(n); P[i]+=d*w
    for a,w in yo:
        ad(f'macrodetails_caucasian-{sex}-{a}',w); k='maxweight' if heavy>0 else 'minweight'; h=min(1,abs(heavy))
        ad(f'macrodetails_universal-{sex}-{a}-averagemuscle-averageweight',w*(1-h)); ad(f'macrodetails_universal-{sex}-{a}-averagemuscle-{k}',w*h)
        ad(f'macrodetails_proportions_{sex}-{a}-averagemuscle-averageweight-idealproportions',w*.6)
    return P
def dress(P,f):
    m,a=pack(f); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); s=[abs(P[i,k]-P[j,k])/d for k,(i,j,d) in enumerate(m['scale'])]
    V=(P[r]*w[...,None]).sum(1)+a['offsets'].reshape(-1,3)*s; W=np.clip((WB[r]*w[...,None]).sum(1),0,None); W/=W.sum(1,keepdims=True)+1e-9
    return dict(V=V,W=W,fs=a.get('faceSizes'),fv=a['faceVerts'],fu=a['faceUVs'],uv=a['uvs'].reshape(-1,2),dele=a.get('deleteVerts'),refs=r,rw=w)
def rot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c+1e-9)
def ax(v,t): v=np.array(v,float); v/=np.linalg.norm(v); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+sin(t)*K+(1-cos(t))*K@K
# yön: y yukarı, +z öne. açı: ileri (rad), dışa (rad)
def d_(fwd,out,s): return np.array([s*sin(out),-cos(fwd)*cos(out),sin(fwd)*cos(out)])
def pose(name,ph=0):
    T={}; X={}; dy=0
    if name in ('walk','walkd'):
        for s,sg,f in (('L',1,ph),('R',-1,ph+pi)):
            # f: uyluk evresi; cos(f)>0 iken bacak öne savrulur (diz bükülür), cos(f)<0 iken yerde
            th=.40*sin(f)+.05; k=.08+.92*max(0,cos(f+.45))**2+.10*max(0,-cos(f)); T['upperleg01.'+s]=d_(th,.03,sg); T['lowerleg01.'+s]=d_(th-k,.02,sg); X['foot.'+s]=(-.26*max(0,sin(f))**2+.55*max(0,-sin(f-.25))**3)
            a=-.40*sin(f)+.03; T['upperarm01.'+s]=d_(a,.13,sg); T['lowerarm01.'+s]=d_(a+.30+.16*max(0,-sin(f)),.04,sg)
        dy=-.12*abs(sin(ph))**2; X['sp']=.03; X['tw']=-.09*sin(ph); X['hd']=.42 if name=='walkd' else 0
    else:
        for s,sg in (('L',1),('R',-1)):
            T['upperleg01.'+s]=d_(.02,.05 if name!='saygi' else .015,sg); T['lowerleg01.'+s]=d_(-.02,.03 if name!='saygi' else .01,sg); T['upperarm01.'+s]=d_(-.02,.11,sg); T['lowerarm01.'+s]=d_(.16,.03,sg)
        if name=='saygi':
            for s,sg in (('L',1),('R',-1)): T['upperarm01.'+s]=d_(.0,.09,sg); T['lowerarm01.'+s]=d_(.06,.03,sg)
            X['hd']=.22
        if name=='photo':
            for s,sg in (('L',1),('R',-1)): T['upperarm01.'+s]=d_(.95,.22,sg); T['lowerarm01.'+s]=np.array([-sg*.42,.55,.72])
        if name=='point': T['upperarm01.R']=d_(1.35,.35,-1); T['lowerarm01.R']=d_(1.5,.25,-1); X['tw']=.15
        if name=='talk': T['lowerarm01.R']=np.array([.25,.25,.9]); T['upperarm01.R']=d_(.12,.16,-1); X['tw']=-.12
        if name=='clasp':
            for s,sg in (('L',1),('R',-1)): T['upperarm01.'+s]=d_(.18,.16,sg); T['lowerarm01.'+s]=np.array([-sg*.62,-.62,.52])
        if name=='brush': T['upperarm01.R']=d_(.7,.2,-1); T['lowerarm01.R']=np.array([.15,-.25,.95]); X['sp']=.35; X['hd']=.2
    return T,X,dy
NEXT={'upperleg01':'lowerleg01','lowerleg01':'foot','upperarm01':'lowerarm01','lowerarm01':'wrist'}
def skinning(P,name,ph=0):
    J={k:P[v].mean(0) for k,v in BM['joints'].items()}; T,X,dy=pose(name,ph); n=len(BN); Rw=[None]*n; Pw=[None]*n; H=[None]*n; done=set()
    par=[BI.get(b['parent'],-1) if b['parent'] else -1 for b in BM['bones']]
    def go(i):
        if i in done: return
        b=BM['bones'][i]; p=par[i]; H[i]=J[b['head']]; t=J[b['tail']]
        if p>=0: go(p); R=Rw[p]; pos=Pw[p]+R@(H[i]-H[p])
        else: R=np.eye(3); pos=H[i].copy()
        nm=b['name']
        if nm in T: R=rot(J[BM['bones'][BI[NEXT[nm[:-2]]+nm[-2:]]]['head']]-H[i],T[nm])
        elif nm.startswith('foot.') : R=ax((1,0,0),X.get(nm,0))
        elif nm=='spine03' and 'sp' in X: R=ax((1,0,0),X['sp'])@ax((0,1,0),X.get('tw',0))
        elif nm=='spine03' and 'tw' in X: R=ax((0,1,0),X['tw'])
        elif nm=='neck01': R=ax((1,0,0),X.get('hd',0)*.5+X.get('sp',0)*.4)
        elif nm=='head': R=ax((1,0,0),X.get('hd',0)+X.get('sp',0)*.3)
        elif nm.startswith('finger') and not nm.startswith('finger1') and nm[7:9] in ('-2','-3'):
            f=t-H[i]; f=R@f; sd=1 if nm.endswith('L') else -1; R=ax(np.cross(f,np.array([-sd*1.0,0,.0])) if abs(f[1])>.5*np.linalg.norm(f) else (1,0,0),.38)@R
        Rw[i]=R; Pw[i]=pos; done.add(i)
    for i in range(n): go(i)
    Rw=np.array(Rw); tr=np.array([Pw[i]-Rw[i]@H[i] for i in range(n)]); return Rw,tr
def apply(V,W,S): Rw,tr=S; M=np.einsum('vb,bij->vij',W,Rw); return np.einsum('vij,vj->vi',M,V)+W@tr
RECT={'male_casualsuit04':[(0,.41,.80,1)],'male_casualsuit02':[(0,.41,.78,1)],'male_casualsuit01':[(.36,0,.74,.93),(0,.07,.31,.27),(.71,.12,.86,.21)],'male_casualsuit03':[(.12,0,.785,.585)],'male_casualsuit06':[(0,.44,.80,1)],'female_casualsuit01':[(0,.42,.765,1)],'female_elegantsuit01':[(0,0,.79,.56)]}
def texvar(o,shirt,pants):
    out=f'{D}/../v_{o}_{shirt}_{pants}.png'.replace(' ','')
    if os.path.exists(out): return out
    im=np.asarray(Image.open(f"{D}/textures/{IT['outfits'][o]['material']['diffuse']}").convert('RGB').resize((1024,1024))).astype(float)/255; H=1024; L=im.mean(2,keepdims=True); keep=np.zeros((H,H,1))
    for a,b,c,d in RECT[o]: keep[int(b*H):int(d*H),int(a*H):int(c*H)]=1
    S=np.clip(np.array(shirt)*(1+.25*(L-L[keep[...,0]==0].mean())),0,1) if shirt else im; Q=im if not pants else np.clip(np.array(pants)*(.45+1.3*L),0,1)
    Image.fromarray((np.where(keep>0,Q,S)*255).astype('uint8')).save(out); return out
def tmat(key,img,rough=.8,mask=False,tint=None,normal=None,bright=1):
    if key in MATS: return MATS[key]
    m=bpy.data.materials.new(key); MATS[key]=m; m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img,check_existing=True); o=t.outputs[0]
    if tint: x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.clamp_result=False; x.inputs[0].default_value=1; L.new(o,x.inputs[6]); x.inputs[7].default_value=(*tint,1); o=x.outputs[2]
    L.new(o,b.inputs['Base Color'])
    if mask: g=N.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.35; L.new(t.outputs[1],g.inputs[0]); L.new(g.outputs[0],b.inputs['Alpha'])
    if normal: n=N.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(normal,check_existing=True); n.image.colorspace_settings.name='Non-Color'; k=N.new('ShaderNodeNormalMap'); L.new(n.outputs[0],k.inputs[1]); L.new(k.outputs[0],b.inputs['Normal'])
    return m
class Human:
    """sex, outfit, shirt(rgb 0-1 | None), pants, hair, haircol, shoes, old, heavy, hat"""
    def __init__(s,sex='male',outfit='male_casualsuit04',shirt=None,pants=None,hair='short02',haircol=(.22,.15,.11),shoes='shoes02',old=0,heavy=0,hat=None,skin=None,hi=False,seed=0,otint=None):
        s.id=f'h{seed}'; s.sexf=sex=='female'; s.P=shape(sex,old,heavy,seed); s.parts=[]; X=f'{D}/textures/'; g=sex
        age='old' if old>.6 else 'middleage' if old>.25 else 'young'; sk=skin or f'{age}_caucasian_{g}'; sm=IT['skins'][sk]['material']; dele=set()
        def add(kind,i,m):
            o=dress(s.P,IT[kind][i]['file']); 
            if o['dele'] is not None: dele.update(o['dele'].tolist())
            s.parts.append((o,m)); return o
        O=IT['outfits'][outfit]['material']; img=texvar(outfit,shirt,pants) if (shirt or pants) and outfit in RECT else X+O['diffuse']; nm=X+O['normal'] if O.get('normal') else None
        add('outfits',outfit,tmat(f'o{outfit}{shirt}{pants}{otint}',img,.85,O.get('alpha')=='mask',otint,nm))
        if shoes: M=IT['shoes'][shoes]['material']; add('shoes',shoes,tmat('s'+shoes,X+M['diffuse'],.5))
        if hair: M=IT['hair'][hair]['material']; add('hair',hair,tmat(f'k{hair}{haircol}',X+M.get('dye',M['diffuse']),.55,M['alpha']=='mask',tuple(c*1.6 for c in haircol)))
        if hat: M=IT['hats'][hat]['material']; add('hats',hat,tmat('hat'+hat,X+M['diffuse'],.8,tint=(.55,.5,.45)))
        eb=dress(s.P,IT['eyebrows']['eyebrow010' if g=='male' else 'eyebrow002']['file']); s.parts.append((eb,tmat('kas',X+IT['eyebrows']['eyebrow010' if g=='male' else 'eyebrow002']['material']['diffuse'],.8,True,(.45,.35,.3))))
        ey=dress(s.P,'proxies/eyes_low-poly.pack'); s.parts.append((ey,tmat('goz_kahve',X+'eyes_brown.png',.1)))
        bo=dress(s.P,'proxies/'+(f'body_{g}_generic' if hi else {'male':'body_male1591','female':'body_female1605'}[g])+'.pack')
        dm=np.zeros(NV,bool); dm[list(dele)]=True; bo['hide']=(dm[bo['refs']]|(bo['rw']==0)).all(1); s.parts.append((bo,tmat('ten'+sk,X+sm['diffuse'],.5,tint=(.96,.80,.68))))
        s.h=(s.P[:13380,1].max()-s.P[:13380,1].min()); s.cache={}; s.top=None
    def col(s,name='stand',ph=0):
        k=(name,round(ph,3))
        if k in s.cache: return s.cache[k]
        S=skinning(s.P,name,ph); V=np.concatenate([apply(o['V'],o['W'],S) for o,_ in s.parts])
        V=np.stack([V[:,0],-V[:,2],V[:,1]],1)/s.h; V[:,2]-=V[:,2].min()
        if s.top is None:
            f=[];uv=[];mi=[];n=0
            for j,(o,m) in enumerate(s.parts):
                fs=(o['fs'] if o['fs'] is not None else np.full(len(o['fv'])//4,4)).tolist(); hide=o.get('hide'); e=0
                for q in fs:
                    fv=o['fv'][e:e+q]; fu=o['fu'][e:e+q]; e+=q
                    if hide is not None and hide[fv].all(): continue
                    if q==4 and fv[3]==fv[0]: fv=fv[:3]; fu=fu[:3]
                    f.append([int(i)+n for i in fv]); uv.append(o['uv'][fu]); mi.append(j)
                n+=len(o['V'])
            me=bpy.data.meshes.new('h'); me.from_pydata(V.tolist(),[],f); U=me.uv_layers.new(); U.data.foreach_set('uv',np.concatenate(uv).astype('f4').ravel()); [me.materials.append(m) for _,m in s.parts]; me.polygons.foreach_set('material_index',mi); me.polygons.foreach_set('use_smooth',[True]*len(f)); s.top=me
        else: me=s.top.copy(); me.vertices.foreach_set('co',V.astype('f4').ravel())
        me.update(); c=newcol('human'); c.objects.link(bpy.data.objects.new('h',me)); s.cache[k]=c; return c
    def put(s,loc,h=2.05,rz=0,name='stand',ph=0): return inst(s.col(name,ph),loc,rz,h)
BLK=(.045,.035,.03); BRN=(.16,.09,.05); DBR=(.09,.055,.035); GRY=(.45,.44,.42); BLN=(.42,.28,.15)
def halk(n=99,hi=False):
    """bugünün ziyaretçileri"""
    L=[dict(outfit='male_casualsuit04',shirt=(.92,.91,.88),hair='short02',haircol=BLK),
       dict(sex='female',outfit='female_casualsuit01',shirt=(.72,.20,.22),hair='long01',haircol=BRN,shoes='shoes03'),
       dict(outfit='male_casualsuit03',shirt=(.30,.45,.62),hair='short01',haircol=DBR,old=.35,shoes='shoes04'),
       dict(sex='female',outfit='female_elegantsuit01',shirt=(.88,.84,.76),hair='rehmanpolanski_hair_bun_brown',haircol=DBR,old=.3,shoes='shoes01'),
       dict(outfit='male_casualsuit02',shirt=(.20,.36,.30),hair='short04',haircol=BRN,shoes='shoes04'),
       dict(sex='female',outfit='female_casualsuit01',shirt=(.22,.42,.52),hair='ponytail01',haircol=BLN,shoes='shoes03'),
       dict(outfit='toigo_male_double-breasted_suit',hair='short02',haircol=GRY,old=.75,heavy=.25,shoes='shoes02'),
       dict(outfit='male_casualsuit05',hair='short02',haircol=DBR,shoes='shoes04'),
       dict(sex='female',outfit='toigo_female_double-breasted_suit',hair='toigo_blunt_bob',haircol=BRN,old=.4,shoes='shoes01'),
       dict(outfit='male_casualsuit06',shirt=(.78,.55,.24),hair='short01',haircol=BRN,heavy=.2,shoes='shoes04')]
    return [Human(seed=i,hi=hi,**d) for i,d in enumerate(L[:n])]
def kazi():
    """1945 kazı ekibi: sade gömlek, kumaş pantolon, fötr şapka"""
    P=(.42,.35,.26); L=[dict(outfit='male_casualsuit03',shirt=(.86,.83,.76),pants=P,hair='short01',haircol=DBR,hat='fedora01',old=.4,shoes='shoes02'),dict(outfit='male_casualsuit03',shirt=(.62,.66,.68),pants=(.30,.27,.24),hair='short02',haircol=BLK,shoes='shoes02'),
       dict(outfit='male_casualsuit03',shirt=(.66,.56,.42),pants=P,hair='short04',haircol=BRN,old=.3,shoes='shoes02'),dict(outfit='toigo_male_double-breasted_suit',hair='short01',haircol=GRY,old=.6,hat='fedora01',shoes='shoes02',otint=(.8,.72,.6))]
    return [Human(seed=40+i,hi=True,**d) for i,d in enumerate(L)]
NPH=16
class Yuru:
    """adımı yola kilitli yürüyen; yön: rz, hız m/sn"""
    def __init__(s,h,p0,rz,v=1.25,boy=1.85,poz='walk',i=0):
        s.h,s.p,s.rz,s.v,s.b,s.poz,s.i=h,p0,rz,v,boy*(.94 if h.sexf else 1),poz,i; s.e=h.put(p0,s.b,rz,poz,0); s.dir=(sin(rz),-cos(rz))
    def at(s,t,on=True):
        d=s.v*t; ph=int(((d/(1.42*s.b/1.75)+s.i*.37)%1)*NPH); s.e.instance_collection=s.h.col(s.poz,ph*2*pi/NPH); s.e.location=(s.p[0]+s.dir[0]*d,s.p[1]+s.dir[1]*d,s.p[2]); s.e.hide_render=not on
def crowd(pts,h=2.0,seed=1,poses=('walk','walk','stand','talk','photo'),rz=None,H=None,hi=False):
    global _H
    if H is None:
        if not MATS.get('_halk'): MATS['_halk']=halk(hi=hi)
        H=MATS['_halk']
    R=random.Random(seed); idx=list(range(len(H)))
    for i,p in enumerate(pts):
        if i%len(H)==0: R.shuffle(idx)
        k=H[idx[i%len(H)]]; ps=R.choice(poses); sh=.94 if k.sexf else 1.0
        k.put((p[0],p[1],p[2] if len(p)>2 else .06),h*sh*R.uniform(.97,1.03),(R.uniform(-pi,pi) if rz is None else rz+R.uniform(-.22,.22)),ps,R.choice((0,.8,1.6,2.4,3.2,4.0,4.8,5.6)) if ps=='walk' else 0)
if __name__=='__main__':
    import lib,time
    reset(); mesh('z',[(-30,-30,0),(30,-30,0),(30,30,0),(-30,30,0)],[(0,1,2,3)],mat('z',(.5,.46,.38),.8)); t=time.time(); H=halk(2,hi=True)
    for j in range(2):
        for i in range(8): H[j].put((-4.2+i*1.2,j*3.2,0),1.75,pi/2-.15,'walk' if j==0 else 'walkd',i*2*pi/8)
    print('SURE',time.time()-t); camera((0,-12,3.2),(0,1,.95),46); s=bpy.context.scene; world('kloofendal_48d_partly_cloudy_puresky',radians(120),.9); sun((48,0,-38),4)
    lib.RES=(1920,1080); s.camera.data.sensor_fit='HORIZONTAL'
    render(sys.argv[1],int(sys.argv[2]),10)
