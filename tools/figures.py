#!/usr/bin/env python3
"""Duellists: 48x63 one-bit silhouettes (2x3 hires sprites), drawn as shapes and thresholded."""
from PIL import Image, ImageDraw
import math
S=8; W,H=48,63
class Fig:
    def __init__(s): s.im=Image.new('L',(W*S,H*S),0); s.d=ImageDraw.Draw(s.im)
    def poly(s,*p,c=255): s.d.polygon([(x*S,y*S) for x,y in p],fill=c)
    def ell(s,x,y,rx,ry,c=255): s.d.ellipse([(x-rx)*S,(y-ry)*S,(x+rx)*S,(y+ry)*S],fill=c)
    def limb(s,pts,w0,w1,c=255):
        n=len(pts)-1; tot=n*24
        for i in range(tot+1):
            t=i/tot*n; k=min(n-1,int(t)); f=t-k; x=pts[k][0]+(pts[k+1][0]-pts[k][0])*f; y=pts[k][1]+(pts[k+1][1]-pts[k][1])*f
            r=(w0+(w1-w0)*i/tot)/2; s.ell(x,y,r,r,c)
    def bits(s,flip=False):
        im=s.im.resize((W,H),Image.BOX)
        if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
        px=im.load(); return [[1 if px[x,y]>118 else 0 for x in range(W)] for y in range(H)]
def boots(f,l,r,w=5):
    for (x,y) in(l,r): f.poly((x-2.4,y-5),(x+2.2,y-5),(x+2.6,y-2),(x+6.5,y-.6),(x+6.5,y+1),(x-2.6,y+1))
def gun(f,x,y,up=0):
    f.limb([(x,y),(x+9,y-1-up)],2.2,2.0); f.limb([(x,y),(x-1.2,y+3)],2.6,2.2)
def arm_draw(f,sx,sy,w=4.6):
    f.limb([(sx,sy),(sx+4,sy+2),(37,19)],w,3.6); gun(f,37,18.6)
def arm_rest(f,sx,sy,hx,hy,ex,ey,w=4.4): f.limb([(sx,sy),(ex,ey),(hx,hy)],w,3.4)
def hat(f,cx,y,brim=13,crown=6.2,h=8):
    f.poly((cx-crown,y),(cx-crown+.6,y-h),(cx-1.6,y-h+1.8),(cx+1.6,y-h+1.8),(cx+crown-.6,y-h),(cx+crown,y))
    f.limb([(cx-brim,y-1.6),(cx-brim*.55,y+.4),(cx,y+.9),(cx+brim*.55,y+.4),(cx+brim,y-1.6)],2.2,2.2)
def hooper(pose):
    f=Fig()
    f.limb([(21,37),(17.5,48),(15,58)],7,4.6); f.limb([(26,37),(29.5,48),(31,58)],7,4.6); boots(f,(15,61),(31,61))
    f.poly((15.5,17),(23.5,14.5),(31.5,17),(30.5,27),(29.8,37),(36,53),(30,51.5),(24,39),(17,51.5),(9.5,53),(17,37),(16.4,27))
    f.ell(24,11.5,4,4.8); hat(f,24,8.6)
    arm_rest(f,16.5,19.5,12.5,36.5,9.8,28)
    if pose=='stand': arm_rest(f,30.6,19.5,34.5,36,38,28); f.limb([(32.5,38),(33.5,45)],3.6,2.6)
    else: arm_draw(f,30.5,19.5)
    return f
def jack(pose):                        # tall hat, tailcoat, no depth perception
    f=Fig()
    f.limb([(22,38),(19.5,48),(18,58)],5.2,3.8); f.limb([(26,38),(28.5,48),(29.5,58)],5.2,3.8); boots(f,(18,61),(29.5,61))
    f.poly((17.5,20),(24,18),(30.5,20),(29.6,30),(28.4,38),(25,41),(20,58),(12.5,57),(18.4,38),(18.4,30))
    f.ell(24.2,14.6,3.5,4.6); f.poly((27,14),(29.8,15.4),(27,16.4))
    f.poly((18.6,10.4),(18,0),(30.2,0),(29.6,10.4)); f.limb([(14.6,10.2),(33.4,10.2)],2,2)
    f.limb([(27.5,18),(33.5,17)],1.3,1.3)                                   # cigar
    arm_rest(f,18.4,22,14.6,38,12.4,30,3.8)
    if pose=='stand': arm_rest(f,29.6,22,33,37.5,36,30,3.8); f.limb([(31.5,39),(32.4,45)],3,2.2)
    else: arm_draw(f,29.6,22,3.8)
    return f
def matador(pose):                     # still angry
    f=Fig()
    f.limb([(22,37),(20.5,47),(20,58)],5.6,3.4); f.limb([(26,37),(28,47),(28.5,58)],5.6,3.4); boots(f,(20,61),(28.5,61))
    f.poly((15.5,18.5),(24,16),(32.5,18.5),(29.4,28),(28.6,38),(19.4,38),(18.6,28))
    f.ell(16.5,19.5,3.4,2.6); f.ell(31.5,19.5,3.4,2.6)                      # epaulettes
    f.ell(24.2,12,3.6,4.6); f.poly((27.2,11.4),(29.6,12.8),(27.2,13.6))
    f.ell(24,6.6,5,3.4); f.ell(18.4,6.4,2.8,2.6); f.ell(29.8,6.4,2.8,2.6)   # montera
    if pose=='stand':
        arm_rest(f,16.5,20.5,9.5,29,11,24,3.8); f.poly((2,28),(16.5,27),(18.5,44),(15,56),(11,50),(7,58),(3.4,49),(.6,53))
        arm_rest(f,31.6,20.5,33.2,36.5,36.4,28.5,3.8); f.limb([(31,38),(32,44)],3,2.2)
    else:
        arm_rest(f,16.5,20.5,10,34,10,27,3.8); f.poly((2,55),(20,52),(18,61.5),(1,61.5)); arm_draw(f,31.4,20.5,3.8)
    return f
def ralton(pose):                      # ho. ho. ho.
    f=Fig()
    f.limb([(19,40),(16.5,49),(15,57)],9,7); f.limb([(28,40),(31,49),(32,57)],9,7)
    for x in(15,32): f.poly((x-4.6,53),(x+4.4,53),(x+4.6,58),(x+8.5,60),(x+8.5,62),(x-4.8,62))
    f.ell(24,31.5,12.6,13); f.poly((13,20),(24,16.5),(35,20),(36,33),(12,33)); f.poly((10,39),(38,39),(40,48),(30,46.5),(24,43),(18,46.5),(8,48))
    f.ell(24.4,13,4.8,5); f.poly((20,14),(29.6,13),(31,18),(28,25),(24.6,28),(21,24))       # beard
    f.poly((18.4,9.6),(30.4,9.6),(28.4,3.6),(21,1),(12,3.4),(8.6,9.8),(12.6,9),(17,7)); f.limb([(17.6,9.8),(31,9.8)],3,3); f.ell(8.4,12,2.9,2.9)
    f.d.line([(12*S,36*S),(36*S,36*S)],fill=0,width=int(1.2*S)); f.poly((21.4,33.6),(26.6,33.6),(26.6,38.4),(21.4,38.4))
    arm_rest(f,14.6,22.5,8.6,37,6.6,30,6)
    if pose=='stand': arm_rest(f,33.4,22.5,38.4,37,41.4,30,6); f.limb([(37,39),(38,46)],3.6,2.6)
    else: f.limb([(33.4,22.5),(37,21.5),(39,19.4)],6,4.6); gun(f,38,18.6)
    return f
def lying(maker):
    """flat on his back, hat beside him"""
    a=maker('stand').im.resize((W*S,H*S)); b=a.rotate(90,expand=True)      # feet to the right
    b=b.resize((int(48*S),int(48*S*48/63*.62)),Image.LANCZOS); out=Image.new('L',(W*S,H*S),0); out.paste(b,(0,H*S-b.height)); f=Fig(); f.im=out; return f
FIG=dict(hooper=hooper,jack=jack,matador=matador,ralton=ralton)
def sprites_of(bits):
    """2x3 sprites, row by row"""
    out=bytearray()
    for r in range(3):
        for c in range(2):
            for y in range(21):
                v=0
                for x in range(24): v=v<<1|bits[r*21+y][c*24+x]
                out+=v.to_bytes(3,'big')
            out.append(0)
    return bytes(out)
def all_poses(name): 
    m=FIG[name]; fl=name!='hooper'
    return [m('stand').bits(fl),m('draw').bits(fl),lying(m).bits(fl)]
if __name__=='__main__':
    im=Image.new('RGB',(12*50*1,64*1),(190,104,36)); q=im.load(); i=0
    for n in FIG:
        for b in all_poses(n):
            for y in range(H):
                for x in range(W):
                    if b[y][x]: q[i*50+x+1,y]=(0,0,0)
            i+=1
    im.resize((im.width*2,im.height*2),0).save('build/fig.png')
