#!/usr/bin/env python3
"""Pack the title, the duel and its cast."""
import sys; sys.path.insert(0,'tools')
import scenes, figures
from pack import pack
G='build/gen/'
def L(s):
    """'6*6 4 6 4*6' -> list"""
    out=[]
    for t in s.split():
        a,_,n=t.partition('*'); out+=[int(a)]*(int(n) if n else 1)
    return out
def fit(l,n=72): return (l+[l[-1]]*n)[:n]
# one entry per two raster lines: sky ($d021) and sun ($d022). in the duels no change at entries 5, 9, 13, 17, 21
# and 25: there the VIC fetches characters on the line before, and with the DRAW! sign up nothing is left
SKIES={
 'title':(L('0*4 6 0 6*6 4 6 4*6 2 4 2*5 8 2 8*6 10 8 10*4 7 10 7*40'),L('8')),
 'calm': (L('0*5 6 0 6 0 6 '+'6 5 '*11+'6*12 6*40'),L('8')),
 'noon': (L('6*4 14 6 14*16 3 14 3*32 7*5 8 7 8*20'),L('1*26 7 1 7*50')),
 'dusk': (L('6*6 4 6 4*6 2 4 2*6 8 2 8*4 8*4 10 8 10*5 10 7 10 7*14 8*6 9 8 9*20'),L('1*26 7 1 7*5 7*4 7 7 10 7 10*8 8 10 8*30')),
 'night':(L('0*10 6 0 6*22 4 6 4*6 2 4 2*14 11 9 11*20'),L('1*28 1*12 13 1 13*4 3 13 3*30')),
}
def do():
    size=0
    for n,cv in(('title',scenes.title()),('duel',scenes.duel())):
        ch,m,k,cnt=scenes.compile_scene(cv,16); assert ch is not None,(n,cnt)
        b=pack(ch)+pack(m)+pack(k); open(G+n+'.pak','wb').write(b); size+=len(b); print(' ',n,cnt,'chars',len(b),'bytes packed')
    for n in figures.FIG:
        b=b''.join(figures.sprites_of(p) for p in figures.all_poses(n)); p=pack(b); open(G+n+'.pak','wb').write(p); size+=len(p); print(' ',n,len(b),'->',len(p))
    o=[]
    for n,(a,b) in SKIES.items():
        a=fit(a);b=fit(b); o.append(f'sky_{n} .byte '+','.join(str(x|y<<4) for x,y in zip(a,b)))
    open(G+'skies.inc','w').write('\n'.join(o)+'\n'); print(' scenes',size+72*len(SKIES),'bytes')
if __name__=='__main__': do()
