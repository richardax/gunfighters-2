#!/usr/bin/env python3
"""ASCII -> C64 sprite data, plus a preview sheet."""
import sys
PAL=[(0,0,0),(255,255,255),(170,58,66),(118,230,214),(172,70,200),(92,202,62),(50,56,216),(247,248,82),(190,104,36),(112,74,8),(230,118,128),(90,90,90),(140,140,140),(168,255,142),(120,126,255),(194,194,194)]
CODE={'.':0,'#':1,'@':2,'o':3}           # bit pairs: 01 = $d025, 10 = own colour, 11 = $d026
def load(path):
    out={};order=[];cur=None
    for ln in open(path):
        ln=ln.rstrip('\n')
        if ln.startswith(';') or not ln.strip(): continue
        if ln[0]==':':
            p=ln[1:].split()
            cur=p[0];order.append(cur)
            if len(p)>1 and p[1][0]=='=': out[cur]=[r[::-1] for r in out[p[1][1:]]]
            elif len(p)>1 and p[1][0]=='^': out[cur]=out[p[1][1:]][::-1]
            else: out[cur]=[]
        else:
            assert len(ln)==12,(cur,ln,len(ln)); out[cur].append(ln)
    for k in order: assert len(out[k])==21,(k,len(out[k]))
    return order,out
def encode(rows):
    b=bytearray()
    for r in rows:
        v=0
        for c in r: v=(v<<2)|CODE[c]
        b+=v.to_bytes(3,'big')
    return bytes(b)+b'\0'
def sheet(order,spr,cols,path,scale=3,bg=8,percol=10):
    from PIL import Image
    W=(24*scale+8)*percol; rows=(len(order)+percol-1)//percol; H=(21*scale+8)*rows
    im=Image.new('RGB',(W,H),PAL[bg]); px=im.load()
    for i,n in enumerate(order):
        ox=(i%percol)*(24*scale+8)+4; oy=(i//percol)*(21*scale+8)+4
        m={'#':0,'o':10,'@':cols.get(n,cols.get(n.split('_')[0],1))}
        for y,r in enumerate(spr[n]):
            for x,c in enumerate(r):
                if c!='.':
                    for a in range(2*scale):
                        for b in range(scale): px[ox+x*2*scale+a,oy+y*scale+b]=PAL[m[c]]
    im.save(path)
COLS=dict(hero=1,bandit=2,sniper=5,barrel=7,barrel_peek=7,dyn1=2,dyn2=2,boom1=7,boom2=7,boom3=7,boom4=1,snake1=5,snake2=5,snake=5,vulture1=9,vulture2=9,weed1=9,weed2=9,bull1=9,bull2=9,lady1=6,lady2=6,lady=6,present=2,coffee=1,pts500=1,pts250=1,pts1k=7,hat=1)
if __name__=='__main__':
    o,s=load('art/sprites.txt'); print(len(o),'sprites')
    sheet(o,s,COLS,'build/sprites.png',scale=3,percol=11)
