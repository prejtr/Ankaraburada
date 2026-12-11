# Real-ESRGAN (x4plus_anime_6B) — torch olmadan numpy ile çıkarım. Kullanım: python3 esrgan_np.py model.pth in.png out.png
import sys,zipfile,pickle,numpy as np
from PIL import Image
def load_pth(path):
    z=zipfile.ZipFile(path); names=z.namelist(); root=names[0].split('/')[0]
    class S:  # storage placeholder
        def __init__(s,key,dtype): s.key,s.dtype=key,dtype
    class U(pickle.Unpickler):
        def find_class(s,mod,name):
            if name=='_rebuild_tensor_v2':
                def rb(st,off,size,stride,*a):
                    buf=np.frombuffer(z.read(f'{root}/data/{st.key}'),dtype=st.dtype)
                    n=int(np.prod(size)) if size else 1
                    return np.lib.stride_tricks.as_strided(buf[off:],shape=size,strides=[x*buf.itemsize for x in stride]).copy() if size else buf[off:off+1].copy()
                return rb
            if name=='FloatStorage': return np.float32
            if name=='HalfStorage': return np.float16
            if mod=='collections' and name=='OrderedDict':
                import collections;return collections.OrderedDict
            if mod.startswith('torch'): return lambda *a,**k:None
            return super().find_class(mod,name)
        def persistent_load(s,pid):
            _,stype,key,loc,n=pid
            return S(key,stype if isinstance(stype,type) else np.float32)
    d=U(z.open(f'{root}/data.pkl')).load()
    return d.get('params_ema',d.get('params',d))
def conv(x,w,b):  # x: H,W,Ci ; w: Co,Ci,3,3
    H,W,_=x.shape; p=np.pad(x,((1,1),(1,1),(0,0)))
    out=np.empty((H,W,w.shape[0]),np.float32); out[:]=b
    for i in range(3):
        for j in range(3):
            out+=p[i:i+H,j:j+W]@w[:,:,i,j].T
    return out
lr=lambda x:np.where(x>0,x,0.2*x)
def run(P,img):
    g=lambda k:(P[k+'.weight'].astype(np.float32),P[k+'.bias'].astype(np.float32))
    f=conv(img,*g('conv_first')); x=f
    for b in range(6):
        y=x
        for r in range(1,4):
            pre=f'body.{b}.rdb{r}.'
            feats=[y]
            for c in range(1,5):
                feats.append(lr(conv(np.concatenate(feats,2),*g(pre+f'conv{c}'))))
            y=conv(np.concatenate(feats,2),*g(pre+'conv5'))*0.2+feats[0]
        x=y*0.2+x
    f=f+conv(x,*g('conv_body'))
    for k in ('conv_up1','conv_up2'):
        f=f.repeat(2,0).repeat(2,1); f=lr(conv(f,*g(k)))
    return conv(lr(conv(f,*g('conv_hr'))),*g('conv_last'))
if __name__=='__main__':
    P=load_pth(sys.argv[1])
    for a in range(2,len(sys.argv),2):
        im=np.asarray(Image.open(sys.argv[a]).convert('RGB'),np.float32)/255
        o=run(P,im); Image.fromarray((np.clip(o,0,1)*255+0.5).astype(np.uint8)).save(sys.argv[a+1]); print('ok',sys.argv[a+1],o.shape)
