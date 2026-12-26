#!/usr/bin/env python3
"""Turn art into the binaries and include files the assembler wants."""
import sys, os
sys.path.insert(0,'tools')
import sprites, levels, script
from pack import pack
G='build/gen/'; os.makedirs(G,exist_ok=True)

# ---- sprites: laid out in the holes of VIC bank 3 ($d000-$dfff, $e400-$e7ff, $f000-$ffbf)
SLOTS=list(range(64,128))+list(range(144,160))+list(range(192,255))
def do_sprites():
    order,spr=sprites.load('art/sprites.txt')
    if len(order)>len(SLOTS): raise SystemExit('too many sprites')
    inc=[];blob=bytearray()
    for i,n in enumerate(order):
        inc.append(f'SP_{n} = {SLOTS[i]}'); blob+=sprites.encode(spr[n])
    inc.append(f'NSPRITES = {len(order)}')
    open(G+'sprites.inc','w').write('\n'.join(inc)+'\n'); open(G+'sprites.pak','wb').write(pack(bytes(blob)))
    return len(order)

# ---- font
def do_font():
    rows=None;gl=[]
    def flush():
        if rows:
            for i in range(8): gl.append([r[i*8:i*8+8] for r in rows]+['.'*8]*(8-len(rows)))
    for ln in open('art/font.txt'):
        ln=ln.rstrip('\n')
        if ln.startswith('; '): continue
        if ln[:2] in('@ ','% '): flush(); rows=[]; continue
        rows.append(ln)
    flush()
    b=bytearray()
    for g in gl:
        for r in g: b.append(int(''.join('1' if c=='#' else '0' for c in r),2))
    open(G+'font.pak','wb').write(pack(bytes(b))); return len(gl)

# ---- levels: colour-bound characters + a row stream predicted from two rows further down
def do_level(name,cv,first=0):
    keys={};order=[];rows=[]
    for r in range(cv.R-1,-1,-1):
        a=[]
        for c in range(40):
            bits,own=cv.cell(c,r)
            if own is None and not cv.solid[r][c]: own=1      # open ground stays white-capable: bullets are drawn there
            k=(bits,own,cv.solid[r][c])
            if k not in keys: keys[k]=len(order); order.append(k)
            a.append(keys[k])
        rows.append(a)
    n=len(order); assert n<=240,(name,n)
    chars=b''.join(k[0] for k in order)
    attr=bytes((0x80 if k[1] is None else k[1]) | (0x40 if k[2] else 0) for k in order)
    raw=bytes(x for r in rows for x in r)
    # transitions per row, as the runtime will see them
    cur=[None]*40; worst=0
    for row in rows:
        t=0
        for c in range(40):
            o=order[row[c]][1]
            if o is not None and o!=cur[c]:
                t+= cur[c] is not None; cur[c]=o
        worst=max(worst,t)
    assert worst<=31,(name,'transitions',worst)
    p=[pack(chars),pack(attr),pack(raw)]
    open(G+name+'.pak','wb').write(b''.join(p))          # three streams back to back
    return dict(chars=n,rows=len(rows),maxtrans=worst,packed=[len(x) for x in p],nchars=n)

if __name__=='__main__':
    print('sprites',do_sprites()); print('glyphs',do_font())
    inc=[]; total=0
    for i,f in enumerate([levels.level1,levels.level2,levels.level3],1):
        cv=f(); sc=[script.script1,script.script2,script.script3][i-1](cv); b=sc.bytes(); total+=sc.gifts
        open(G+f'ev{i}.bin','wb').write(b); print('  script',i,len(b)//4,'events',sc.gifts,'presents')
        d=do_level(f'l{i}',cv); print(f'level {i}',d); inc.append(f"L{i}_NCH = {d['nchars']}\nL{i}_ROWS = {d['rows']}")
    print('presents in all:',total); assert total==35,total   # the 36th is a surprise
    open(G+'levels.inc','w').write('\n'.join(inc)+'\n')
