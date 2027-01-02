# Rocketbox TGA → JPG/PNG
import glob,os
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
def f(p):
    im=Image.open(p); n=os.path.basename(p)[:-4]; o='build/ch/'+n
    if 'opacity' in n: im.convert('RGBA').resize((1024,1024)).save(o+'.png')
    else: im.convert('RGB').save(o+'.jpg',quality=90)
    return n,im.size
if __name__=='__main__':
    os.makedirs('build/ch',exist_ok=True)
    with ProcessPoolExecutor(4) as p:
        for r in p.map(f,glob.glob(os.environ['RB']+'/Assets/Avatars/*/*/Textures/*.tga')): print(*r)
