import sys
from PIL import Image
d=sys.argv[1];ts=sys.argv[2:]
ims=[Image.open(f'{d}/t{t}.jpg').resize((360,640)) for t in ts]
c=Image.new('RGB',(360*len(ims),640));[c.paste(im,(i*360,0)) for i,im in enumerate(ims)];c.save(f'{d}/m.jpg')
