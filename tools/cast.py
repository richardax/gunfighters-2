#!/usr/bin/env python3
"""Sprite strip for the page: the cast, on a transparent ground."""
import sys,base64,io; sys.path.insert(0,'tools')
import sprites
from PIL import Image
o,s=sprites.load('art/sprites.txt')
CAST=[('hero_n1',1),('bandit_s1',2),('sniper_e',5),('barrel_peek',7),('bandit_se1',4),('snake1',5),('vulture2',9),('weed1',9),('bull1',9),('lady1',6),('present',2),('coffee',1),('hero_n1',2)]
im=Image.new('P',(24*len(CAST),21),16); pal=[c for p in sprites.PAL for c in p]+[255,0,255]; im.putpalette(pal+[0]*(768-len(pal)))
for i,(n,c) in enumerate(CAST):
    m={'#':0,'o':10,'@':c}
    for y,r in enumerate(s[n]):
        for x,k in enumerate(r):
            if k!='.': im.putpixel((i*24+x*2,y),m[k]); im.putpixel((i*24+x*2+1,y),m[k])
b=io.BytesIO(); im.save(b,'PNG',transparency=16); open('build/gen/cast.png','wb').write(b.getvalue()); print('cast',len(b.getvalue()),'bytes')
# the first 64 glyphs as a little picture, for the blue start screen
from PIL import ImageDraw
g=[];rows=None
for ln in open('art/font.txt'):
    ln=ln.rstrip('\n')
    if ln.startswith('; '): continue
    if ln[:2] in('@ ','% '): rows=[]; g.append(rows); continue
    rows.append(ln)
f=Image.new('P',(128,32),0); f.putpalette([0,0,0]+list(sprites.PAL[14])+[0]*762)
for n in range(64):
    b=g[n//8]; i=n%8
    for y,r in enumerate(b):
        for x in range(8):
            if r[i*8+x]=='#': f.putpixel(((n%16)*8+x,(n//16)*8+y),1)
b=io.BytesIO(); f.save(b,'PNG',transparency=0,bits=1); open('build/gen/font8.png','wb').write(b.getvalue()); print('font8',len(b.getvalue()),'bytes')
