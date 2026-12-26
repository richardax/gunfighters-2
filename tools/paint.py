"""A tiny multicolour-character paint program: draw with real C64 colours, get charset + tiles + map."""
from sprites import PAL
import random
class Canvas:
    def __init__(s, rows, bg, mc1, mc2, cols=40):
        s.R=rows; s.C=cols; s.bg=bg; s.m1=mc1; s.m2=mc2
        s.p=[[bg]*(cols*4) for _ in range(rows*8)]
        s.solid=[[0]*cols for _ in range(rows)]
    # patterns: list of 8 strings of 4: . bg, b mc1, k mc2, digits/hex via cmap
    def stamp(s, c, r, pat, col=1, solid=None, flip=False):
        """pattern may be several characters wide (4 px each) and tall (8 lines each)"""
        for y,row in enumerate(pat):
            if flip: row=row[::-1]
            for x,ch in enumerate(row):
                if ch==' ': continue
                Y=r*8+y; X=c*4+x
                if 0<=Y<s.R*8 and 0<=X<s.C*4:
                    s.p[Y][X]={'.':s.bg,'b':s.m1,'k':s.m2,'c':col,'w':1,'y':7,'r':2,'g':5,'u':6,'q':3,'v':4}[ch]
        if solid is not None:
            for y in range(r,r+(len(pat)+7)//8):
                for x in range(c,c+(len(pat[0])+3)//4):
                    if 0<=y<s.R and 0<=x<s.C: s.solid[y][x]=solid
    def fill(s, c0,r0,c1,r1, pat, col=1, solid=None):
        h=len(pat)//8; w=len(pat[0])//4
        for r in range(r0,r1):
            for c in range(c0,c1):
                if not(0<=r<s.R and 0<=c<s.C): continue
                oy=((r-r0)%h)*8; ox=((c-c0)%w)*4
                s.stamp(c,r,[row[ox:ox+4] for row in pat[oy:oy+8]],col,solid)
    def px(s,x,y,c):
        if 0<=y<s.R*8 and 0<=x<s.C*4: s.p[y][x]=c
    def rect(s,x0,y0,x1,y1,c):
        for y in range(y0,y1):
            for x in range(x0,x1): s.px(x,y,c)
    def cell(s,c,r):
        """returns (bits, colour) or raises when a cell needs too many colours"""
        shared={s.bg:0,s.m1:1,s.m2:2}; own=None; out=bytearray()
        for y in range(8):
            v=0
            for x in range(4):
                k=s.p[r*8+y][c*4+x]
                if k in shared: b=shared[k]
                else:
                    if own is None: own=k
                    if own!=k or k>7: raise ValueError(f'cell {c},{r}: colours {own},{k}')
                    b=3
                v=(v<<2)|b
            out.append(v)
        return bytes(out), own
    def check(s):
        bad=[]
        for r in range(s.R):
            for c in range(s.C):
                try: s.cell(c,r)
                except ValueError as e: bad.append(str(e))
        return bad
    def image(s, path, r0=0, r1=None, scale=2):
        from PIL import Image
        r1=r1 or s.R; W=s.C*4; H=(r1-r0)*8
        im=Image.new('RGB',(W,H)); q=im.load()
        for y in range(H):
            for x in range(W): q[x,y]=PAL[s.p[r0*8+y][x]]
        im.resize((W*2*scale,H*scale),Image.NEAREST).save(path)
    def compile(s, first=0, maxchars=240, defcol=1):
        """-> chars(list of 8-byte), charmap[r][c], colmap[r][c], flags"""
        chars={}; order=[]; cm=[]; km=[]
        for r in range(s.R):
            a=[];b=[]
            for c in range(s.C):
                bits,own=s.cell(c,r); key=(bits,s.solid[r][c])
                if key not in chars: chars[key]=len(order); order.append(key)
                a.append(chars[key]+first); b.append(own)
            cm.append(a); km.append(b)
        # cells that do not use their own colour may take any: copy the neighbour below to save colour writes
        for c in range(s.C):
            last=defcol
            for r in range(s.R-1,-1,-1):
                if km[r][c] is None: km[r][c]=last
                else: last=km[r][c]
        return order,cm,km
# 3x5 letters for signs painted on roofs (one character cell each)
F35={'A':"010101111101101",'B':"110101110101110",'C':"011100100100011",'D':"110101101101110",'E':"111100110100111",'F':"111100110100100",'G':"011100101101011",'H':"101101111101101",'I':"111010010010111",'J':"001001001101010",'K':"101101110101101",'L':"100100100100111",'M':"101111111101101",'N':"110101101101101",'O':"010101101101010",'P':"110101110100100",'Q':"010101101110011",'R':"110101110101101",'S':"011100010001110",'T':"111010010010010",'U':"101101101101111",'V':"101101101101010",'W':"101101111111101",'X':"101101010101101",'Y':"101101010010010",'Z':"111001010100111","'":"010010000000000",'6':"011100110101010",'4':"101101111001001",'&':"010101010101011",'.':"000000000000010",' ':"0"*15,'-':"000000111000000",'1':"010110010010111",'2':"110001010100111",'3':"110001010001110",'9':"010101011001110",'0':"010101101101010",'5':"111100110001110",'7':"111001010010010",'8':"010101010101010"}
