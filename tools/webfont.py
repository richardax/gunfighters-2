#!/usr/bin/env python3
"""The game font as a web font, so the page speaks with the same voice."""
import base64, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
glyphs={};rows=None;names=None
for ln in open('art/font.txt'):
    ln=ln.rstrip('\n')
    if ln.startswith('; '): continue
    if ln[:2]=='@ ': names=ln[2:].split(' ') if ln[2]!=' ' else None; rows=[]; block=[rows,len(glyphs)]; glyphs[len(glyphs)]=rows; continue
    if ln[:2]=='% ': rows=None; continue
    if rows is not None: rows.append(ln)
P=128; order=['.notdef']; cmap={}; out={}; code=32
def draw(bits):
    pen=TTGlyphPen(None)
    for y,row in enumerate(bits):
        x=0
        while x<8:
            if row[x]=='#':
                e=x
                while e<8 and row[e]=='#': e+=1
                a,b,t,u=x*P,e*P,(7-y)*P,(6-y)*P
                pen.moveTo((a,u)); pen.lineTo((a,t)); pen.lineTo((b,t)); pen.lineTo((b,u)); pen.closePath(); x=e
            else: x+=1
    return pen.glyph()
out['.notdef']=draw(['........']*7)
for b in range(8):
    for i in range(8):
        bits=[r[i*8:i*8+8] for r in glyphs[b]]; n=f'g{code}'; order.append(n); out[n]=draw(bits); cmap[code]=n
        if 65<=code<=90: cmap[code+32]=n
        code+=1
for a,b in((0x2019,39),(0x2018,39),(0x201c,34),(0x201d,34),(0x2013,45),(0x2014,45),(0xa0,32)): cmap[a]=f'g{b}'
fb=FontBuilder(1024,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(out)
fb.setupHorizontalMetrics({n:(1024,0) for n in order}); fb.setupHorizontalHeader(ascent=896,descent=-128)
fb.setupNameTable(dict(familyName='Twin Peak Slab',styleName='Regular')); fb.setupOS2(sTypoAscender=896,sTypoDescender=-128,usWinAscent=896,usWinDescent=128); fb.setupPost()
fb.font['head'].created=fb.font['head'].modified=2795299200; fb.font.recalcTimestamp=False   # a fixed date, so every build gives the same page
fb.font.flavor='woff2'; fb.save('build/gen/slab.woff2'); d=open('build/gen/slab.woff2','rb').read(); print('web font',len(d),'bytes')
