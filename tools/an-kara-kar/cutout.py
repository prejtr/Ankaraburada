# Sticker setinden karakterleri kesip saydam PNG yapar (kenardan flood-fill ile arka planı siler)
import numpy as np, cv2
from PIL import Image
from scipy import ndimage
SRC='../../docs/karakterler/an-kara/an-kara-sticker-seti.png'
im=np.array(Image.open(SRC).convert('RGB'))
P={ # ad: (x0,y0,x1,y1)  -- yalnızca alt kenar kadraj kenarı sayılır
 'an_yanak':(120,300,397,592),'an_kahkaha':(402,300,697,592),'an_gulumse':(402,4,697,296),
 'an_boy':(967,300,1251,592),'an_goz':(967,4,1251,296),'an_on':(4,4,397,296),'an_yan':(702,4,964,296),
 'kara_on':(150,596,397,868),'kara_yan':(402,596,697,868),'kara_ense':(967,596,1251,868),
 'kara_profil':(702,596,964,868),
 'kara_kahkaha':(406,872,705,1250),'kara_sirit':(708,872,964,1250),'kara_boy':(967,872,1251,1250),
 'cift':(4,1070,402,1250),
}
import os,sys
if sys.argv[1:]==['crops']:
    for name,(x0,y0,x1,y1) in P.items(): Image.fromarray(im[y0:y1,x0:x1]).save(f'build/up/{name}_in.png')
    sys.exit()
for name,(x0,y0,x1,y1) in P.items():
    up=f'build/up/{name}_x4.png'
    c=np.array(Image.open(up).convert('RGB')).astype(int) if os.path.exists(up) else im[y0:y1,x0:x1].astype(int)
    K=4 if os.path.exists(up) else 1
    h,w=c.shape[:2]
    bg=np.array([236,227,226])
    d=np.abs(c-bg).max(axis=2)
    cand=(d<26)|(c.min(axis=2)>238)
    lab,n=ndimage.label(cand)
    edge=set(lab[0,:])|set(lab[:,0])|set(lab[:,-1])
    if name not in ('an_boy','kara_boy'): pass
    edge.discard(0)
    bgm=np.isin(lab,list(edge))
    # sticker beyaz kenarı: arka plana komşu beyaz/açık gri bölgeleri de sil
    wh=(c.min(axis=2)>190)&((c.max(axis=2)-c.min(axis=2))<30)&~bgm
    lw,_=ndimage.label(wh)
    near=ndimage.binary_dilation(bgm,iterations=6*K)
    ids=np.unique(lw[near&wh]); ids=ids[ids>0]
    bgm|=np.isin(lw,ids)
    # bottom edge: hoodies touch -> keep, but bg at bottom also connects through sides anyway
    a=(~bgm).astype(np.uint8)*255
    a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((3*K,3*K),np.uint8))
    L,_=ndimage.label(a>0);sz=np.bincount(L.ravel());sz[0]=0;a=np.where(L==sz.argmax(),255,0).astype(np.uint8)
    a=cv2.erode(a,np.ones((2*K+1,2*K+1),np.uint8));a=cv2.GaussianBlur(a,(2*K+1,2*K+1),0)
    out=np.dstack([c.astype(np.uint8),a])
    Image.fromarray(out,'RGBA').save(f'assets/{name}.png')
    print(name,w,h)
