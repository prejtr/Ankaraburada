"""Canlandırma yardımcıları"""
from shots import *
from mhp import np
SC=lambda: bpy.context.scene
cl=lambda x:max(0,min(1,x)); lin=lambda t,a,b:cl((t-a)/(b-a))
sm=lambda t,a,b:(lambda x:x*x*(3-2*x))(lin(t,a,b)); mixv=lambda a,b,k:tuple(p+(q-p)*k for p,q in zip(a,b))
def back(t,a,b,s=1.2):
    x=lin(t,a,b)-1; return 1+(s+1)*x**3+s*x*x if x>-1 else 0
def setcam(c,loc,look,lens=None):
    c.location=loc; c.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if lens: c.data.lens=lens
def yeni(fn):
    b=set(o.name for o in SC().collection.objects); fn(); return [o for o in SC().collection.objects if o.name not in b]
def sinir(o):
    if o.type!='MESH': 
        if o.type=='CURVE': P=[p.co for s in o.data.splines for p in s.points]; a=np.array([p[:3] for p in P]); return a.min(0),a.max(0)
        return np.array(o.location),np.array(o.location)
    a=np.empty(len(o.data.vertices)*3,'f4'); o.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); return a.min(0),a.max(0)
def zbuy(o,zb,k): k=float(k); o.hide_render=k<=.004; k=max(k,.004); o.scale.z=k; o.location.z=zb*(1-k)
def indir(o,dz,on=True): o.hide_render=not on; o.location.z=float(dz)
class Parca:
    """tek ağ içindeki parçaları (sabit sayıda köşe) tek tek büyütür"""
    def __init__(s,o,n,skip=0):
        s.o=o; a=np.empty(len(o.data.vertices)*3,'f4'); o.data.vertices.foreach_get('co',a); s.a=a.reshape(-1,3); s.n=n; s.k0=skip; s.P=s.a[skip:].reshape(-1,n,3); s.c=(s.P.min(1)+s.P.max(1))/2; s.last=None
    def koy(s,k,dz=0,gen=None):
        """k: parça başına 0..1 ; gen: x,y ölçeği (aralık için)"""
        key=(k.tobytes(),str(gen))
        if key==s.last: return
        s.last=key; Q=s.P.copy(); c=s.c[:,None,:]; g=k[:,None] if gen is None else k[:,None]*gen
        Q[...,0]=c[...,0]+(Q[...,0]-c[...,0])*g; Q[...,1]=c[...,1]+(Q[...,1]-c[...,1])*g; Q[...,2]=np.where(k[:,None]<=.001,-3,Q[...,2]-(1-k[:,None])*dz)
        b=s.a.copy(); b[s.k0:]=Q.reshape(-1,3); s.o.data.vertices.foreach_set('co',b.ravel()); s.o.data.update()
def vsm(t,a,d): x=np.clip((t-a)/d,0,1); return x*x*(3-2*x)
