"""Kalem işi, vitray ve halı desenleri (tamamı kodla çizilir; yazı içermez)."""
import bpy, numpy as np, math
from math import sin,cos,pi
from PIL import Image, ImageDraw
from lib import MATS
KREM=(226,214,190); TURK=(70,138,146); LAC=(28,48,104); KIR=(158,42,34); ALT=(196,150,62); ACIK=(150,190,190); SIY=(26,20,16)
def tuval(w,h,c): i=Image.new('RGB',(w*2,h*2),c); return i,ImageDraw.Draw(i)
def bit(i): return i.resize((i.width//2,i.height//2),Image.LANCZOS)
def badem(d,x,y,a,b,c,s=2):
    """şemse: iki ucu sivri badem"""
    P=[]
    for k in range(41): t=-1+k/20; P.append((x+a*(1-abs(t)**1.7)*(1-.12*cos(6*pi*t)),y+b*t))
    for k in range(41): t=1-k/20; P.append((x-a*(1-abs(t)**1.7)*(1-.12*cos(6*pi*t)),y+b*t))
    d.polygon([(p*s,q*s) for p,q in P],fill=c)
def cicek(d,x,y,r,c,o,n=6,s=2,f=0):
    for k in range(n): a=f+k*2*pi/n; X,Y=x+r*.6*cos(a),y+r*.6*sin(a); d.ellipse([(X-r*.42)*s,(Y-r*.42)*s,(X+r*.42)*s,(Y+r*.42)*s],fill=c)
    d.ellipse([(x-r*.33)*s,(y-r*.33)*s,(x+r*.33)*s,(y+r*.33)*s],fill=o)
def kivrim(d,x,y,r,c,yon=1,s=2,w=3,f=0,tur=1.35):
    P=[((x+r*(1-t/30*.85)*cos(f+yon*t/30*tur*2*pi))*s,(y+r*(1-t/30*.85)*sin(f+yon*t/30*tur*2*pi))*s) for t in range(31)]; d.line(P,fill=c,width=int(w*s),joint='curve'); X,Y=P[-1]; q=w*1.7*s; d.ellipse([X-q,Y-q,X+q,Y+q],fill=c)
def tarla(sira=11,w=128,h=1024,ust=.80):
    """yarım kubbe dilimi: şaşırtmalı bademler, alt kenar bordürü, tepede koyu göbek. y=0 tepe"""
    i,d=tuval(w,h,KREM); y0=h*(1-ust)
    for k in range(sira):
        y=y0+45+(h-y0-190)*k/(sira-1); z=.62+.38*k/(sira-1)
        for x in ((w/2,) if k%2 else (0,w)): badem(d,x,y,25*z,34*z,(74,70,52)); badem(d,x,y,15*z,22*z,ALT); cicek(d,x,y,8*z,LAC,KREM,5)
    d.rectangle([0,0,2*w,2*y0],fill=SIY); 
    for q,c,t in ((y0,ALT,9),(y0-26,TURK,16),(y0-34,ALT,4)): d.rectangle([0,2*(q-t),2*w,2*q],fill=c)
    for x in (0,w/2,w): badem(d,x,y0*.56,13,44,ALT); badem(d,x,y0*.56,6,26,SIY)
    y=h-95; d.rectangle([0,2*y,2*w,2*(y+95)],fill=TURK); d.rectangle([0,2*y,2*w,2*(y+7)],fill=LAC); d.rectangle([0,2*(y+86),2*w,2*(y+95)],fill=ALT); badem(d,w/2,y+47,26,34,KREM); badem(d,w/2,y+47,16,24,LAC); cicek(d,w/2,y+47,10,KIR,KREM); [cicek(d,x,y+47,16,KREM,KIR) for x in (0,w)]
    return bit(i)
def anatarla(w=160,h=1024):
    """ana kubbe dilimi: büyük şemse, rumi kıvrımlar, göbek"""
    i,d=tuval(w,h,KREM)
    d.rectangle([0,0,2*w,2*170],fill=SIY); [d.rectangle([0,2*a,2*w,2*b],fill=c) for a,b,c in ((162,170,ALT),(140,156,TURK),(170,215,LAC),(215,222,ALT))]; [badem(d,x,85,16,52,ALT) for x in (0,w)]; badem(d,w/2,70,10,38,ALT); [cicek(d,x,192,16,KREM,KIR) for x in (0,w/2,w)]
    for k,(y,a,b) in enumerate(((330,34,86),(560,46,112),(800,58,96))):
        badem(d,w/2,y,a+7,b+9,ALT); badem(d,w/2,y,a,b,(LAC,KIR,TURK)[k]); badem(d,w/2,y,a*.62,b*.66,KREM); badem(d,w/2,y,a*.42,b*.5,(KIR,LAC,LAC)[k]); cicek(d,w/2,y,a*.3,KREM,ALT)
        for s,x in ((1,0),(-1,w)): kivrim(d,x+s*4,y+b*.98,24+6*k,TURK,s,w=3); kivrim(d,x+s*4,y-b*.35,17+4*k,KIR,-s,w=2.4); cicek(d,x,y+b*.55,13+2*k,LAC,ALT)
    y=h-110; d.rectangle([0,2*y,2*w,2*h],fill=LAC); d.rectangle([0,2*y,2*w,2*(y+8)],fill=ALT); d.rectangle([0,2*(h-9),2*w,2*h],fill=ALT); badem(d,w/2,y+56,34,38,KREM); badem(d,w/2,y+56,22,27,KIR); [cicek(d,x,y+56,20,TURK,KREM,8) for x in (0,w)]
    return bit(i)
def bordur(w=256,h=192,z=ACIK):
    i,d=tuval(w,h,z)
    for a,b,c in ((0,14,TURK),(14,20,ALT),(h-20,h-14,ALT),(h-14,h,TURK)): d.rectangle([0,2*a,2*w,2*b],fill=c)
    for x in (0,w): badem(d,x,h/2,50,58,KREM); badem(d,x,h/2,38,46,LAC); cicek(d,x,h/2,22,ALT,KIR,8)
    badem(d,w/2,h/2,34,52,LAC); badem(d,w/2,h/2,22,38,KREM); cicek(d,w/2,h/2,16,KIR,ALT)
    for x in (w*.27,w*.73): cicek(d,x,h/2,12,KIR,KREM); kivrim(d,x,h*.27,13,TURK,1,w=2.5); kivrim(d,x,h*.73,13,TURK,-1,w=2.5)
    return bit(i)
def bahar(w=384,h=384):
    """pandantif zemini: kırmızı-lacivert sık çiçek"""
    i,d=tuval(w,h,KREM); R=np.random.RandomState(3)
    for a in range(6):
        for b in range(8):
            x=a*64+(32 if b%2 else 0); y=b*48+24
            for X in (x,x-w): kivrim(d,X+30,y,21,KIR if (a+b)%2 else LAC,1 if a%2 else -1,w=5,f=a+b); cicek(d,X,y,19,(KIR,LAC,TURK)[(a+2*b)%3],ALT,6,f=.3*a); [badem(d,X+q,y+22,6,13,(LAC,KIR)[(a+b)%2]) for q in (-15,15)]
    return bit(i)
def gobek(n=512):
    """koyu zeminli altın geometrik madalyon"""
    i,d=tuval(n,n,ALT); c=n/2; e=lambda r,q: d.ellipse([2*(c-r),2*(c-r),2*(c+r),2*(c+r)],fill=q); e(c*.98,TURK); e(c*.88,ALT); e(c*.84,SIY)
    for k in range(16):
        a=k*pi/8; P=[(c+c*r*cos(a+t),c+c*r*sin(a+t)) for r,t in ((.42,0),(.60,.15),(.78,0),(.60,-.15))]; d.polygon([(2*x,2*y) for x,y in P],fill=ALT)
        P=[(c+c*r*cos(a+t),c+c*r*sin(a+t)) for r,t in ((.5,0),(.60,.07),(.70,0),(.60,-.07))]; d.polygon([(2*x,2*y) for x,y in P],fill=KIR if k%2 else TURK)
    e(c*.38,ALT); e(c*.34,LAC); cicek(d,c,c,c*.26,ALT,KREM,8); return bit(i)
def vitray(w=128,h=256):
    i,d=tuval(w,h,(214,232,240)); C=[(232,170,60),(206,70,50),(70,130,190),(236,214,150),(90,160,140)]
    for y in range(0,h,32):
        for x in range(0,w,32): cicek(d,x+16,y+16,13,(196,220,236),(150,196,226),6)
    for k in range(0,h,22):
        for x in (7,w-7): d.rectangle([2*(x-7),2*k,2*(x+7),2*(k+20)],fill=C[(k//22+x)%5])
    for x in range(0,w,22): d.rectangle([2*x,2*(h-16),2*(x+20),2*h],fill=C[(x//22)%5]); d.rectangle([2*x,0,2*(x+20),2*14],fill=C[(x//22+2)%5])
    badem(d,w/2,h*.52,28,66,C[2]); badem(d,w/2,h*.52,20,52,C[3]); cicek(d,w/2,h*.52,16,C[1],C[0]); [d.line([(0,2*k),(2*w,2*k)],fill=(70,74,80),width=3) for k in range(0,h,32)]; [d.line([(2*x,0),(2*x,2*h)],fill=(70,74,80),width=3) for x in (16,w/2,w-16)]
    return bit(i)
def hali(w=256,h=256):
    """saf düzeninde kırmızı halı: 1 döşeme = 2.4 x 1.2 m iki seccade boyu"""
    Z=(120,16,18); i,d=tuval(w,h,Z); [d.rectangle([0,2*a,2*w,2*b],fill=c) for a,b,c in ((0,26,(20,30,72)),(26,31,(190,150,80)),(h-31,h-26,(190,150,80)),(h-26,h,(20,30,72)))]
    for x in range(0,w,32): cicek(d,x+16,13,8,(190,150,80),Z,6)
    for x in (0,w/2,w): badem(d,x,h/2,20,62,(150,40,30)); badem(d,x,h/2,12,44,(24,34,80)); cicek(d,x,h/2,8,(200,160,90),Z)
    for x in (w/4,3*w/4): cicek(d,x,h/2-40,12,(190,150,80),(20,30,72)); cicek(d,x,h/2+40,12,(190,150,80),(20,30,72)); badem(d,x,h/2,6,16,(190,150,80))
    return bit(i)
def imat(k,img,rough=.7,emit=0,metal=0,gain=1):
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new(k); MATS[k]=m; m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; b=N['Principled BSDF']; a=np.asarray(img.convert('RGBA'),np.float32)[::-1]/255
    I=bpy.data.images.new(k,img.width,img.height); I.pixels.foreach_set(a.ravel()); I.pack(); t=N.new('ShaderNodeTexImage'); t.image=I; L.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    if emit: L.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    return m
if __name__=='__main__':
    import sys; W=Image.new('RGB',(1500,1060),(90,90,90)); x=8
    for f in (tarla,anatarla,bordur,bahar,gobek,vitray,hali):
        i=f(); i.thumbnail((400,1024)); 
        if f in (tarla,anatarla): W.paste(i,(x,10)); x+=i.width+10
        else: k=(bordur,bahar,gobek,vitray,hali).index(f); W.paste(i,(330+(k%2)*420,10+(k//2)*350 if k<4 else 760))
    W.save(sys.argv[1])
