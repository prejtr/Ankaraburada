import json,os,sys,subprocess
from concurrent.futures import ThreadPoolExecutor as P
A=sys.argv[1]
def get(u,o):
    os.makedirs(os.path.dirname(o),exist_ok=True)
    if not os.path.exists(o): subprocess.run(['curl','-sfL','--retry','3','-o',o,u],check=True)
def js(a): return json.loads(subprocess.run(['curl','-s','https://api.polyhaven.com/files/'+a],capture_output=True).stdout)
def job(x):
    k,a,r=x
    try:
        d=js(a)
        if k=='h': get(d['hdri'][r]['hdr']['url'],f'{A}/{a}.hdr')
        if k=='t':
            for m,n in (('Diffuse','d'),('nor_gl','n'),('Rough','r')):
                get(d[m][r]['jpg']['url'],f'{A}/tex/{a}_{n}.jpg')
        if k=='m':
            g=d['gltf'][r]['gltf']; get(g['url'],f'{A}/m/{a}/{a}.gltf')
            for p,i in g['include'].items(): get(i['url'],f'{A}/m/{a}/{p}')
        return a,'ok'
    except Exception as e: return a,repr(e)[:150]
L=[tuple(s.split(':')) for s in sys.argv[2:]]
with P(6) as p:
    for r in p.map(job,L): print(*r)
