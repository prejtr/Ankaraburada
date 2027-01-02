# Poly Haven dokuları (CC0) → build/ph
import json,urllib.request,os
os.makedirs('build/ph',exist_ok=True)
from concurrent.futures import ThreadPoolExecutor
H={'User-Agent':'asset-fetch/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read()
J=[]
f=json.loads(get('https://api.polyhaven.com/files/farmland_overcast')); J.append((f['hdri']['2k']['hdr']['url'],'build/ph/sky.hdr'))
for t in ['granite_tile','granite_tile_02','granite_tile_03','large_grey_tiles','asphalt_02','rectangular_facade_tiles','concrete_slab_wall','slab_tiles']:
    f=json.loads(get('https://api.polyhaven.com/files/'+t))
    for k,n in (('Diffuse','d'),('nor_gl','n'),('Rough','r')):
        if k in f: J.append((f[k]['2k']['jpg']['url'],f'build/ph/{t}_{n}.jpg'))
f=json.loads(get('https://api.polyhaven.com/files/WetFloorSign_01')); g=f['gltf']['1k']['gltf']; os.makedirs('build/ph/sign/textures',exist_ok=True); J.append((g['url'],'build/ph/sign/sign.gltf'))
for k,v in g['include'].items(): J.append((v['url'],'build/ph/sign/'+k))
with ThreadPoolExecutor(6) as p: list(p.map(lambda a:open(a[1],'wb').write(get(a[0])),J))
