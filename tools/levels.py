#!/usr/bin/env python3
"""The three streets Agent Hooper walks up. Everything is painted with multicolour characters."""
import sys, random
sys.path.insert(0,'tools')
from paint import Canvas, F35

# ---------------------------------------------------------------- patterns
GROUND=[ # 2x2 cells, the staggered dashes of the 1990 main road
"........","..b.....","......b.","........","b.......","....b...","........","........",
"...b....","........",".......b","..b.....","........","........","b....b..","........"]
def gflip(p): return [r[::-1] for r in p]

BOARD=[ # porch boards seen from above
"ckc.","....","kckc",".c.k","ckc.","....","kkkk",".b.b"]
BOARD2=[
"c.c.","kckc","..c.","ckck","c.c.",".b.b","kkkk","...."]
PLANK=["cccc","cccc","cccc","bbbb","cccc","cccc","cccc","kkkk"]
PLANKV=["cccc","ccck","cccc","bbbb","cccc","kccc","cccc","kkkk"]
SHING=["cccbcccb","cccbcccb","cccbcccb","bbbbbbbb","cbcccbcc","cbcccbcc","cbcccbcc","kkkkkkkk"]
TIN  =["cbck","cbck","cbck","cbck","cbck","cbck","cbck","cbck"]
ADOBE=["....","..b.","....","....","b...","....","...b","...."]
SNOWTOP=["wwww","wwww","wwww","wwww","wwww","ww.w","b.bb","kkkk"]
SNOWBOT=["wwww","wwww","wwww","wbww","bbwb","kkbk","kkkk","...."]

def left(p): return p
class Town(Canvas):
    def ground(s, r0, r1, pat=GROUND, c0=0, c1=40): s.fill(c0,r0,c1,r1,pat,1,0)
    def building(s, side, top, h, w, col, roof=PLANK, sign=None, signcol=1, bw=4, snow=True, board=BOARD, bcol=7, solidporch=0):
        """w roof columns, bw porch columns; side L or R"""
        L=side=='L'
        if not hasattr(s,'blds'): s.blds=[]
        s.blds.append((side,top,h,w,bw,sign))
        def X(c): return c if L else 39-c
        F=not L
        def st(c,r,p,cc=1,solid=None):
            s.stamp(X(c),r,p,cc,solid,flip=F)
        # roof
        for r in range(top,top+h):
            for c in range(w):
                pw=len(roof[0])//4; cell=[row[(c%pw)*4:(c%pw)*4+4] for row in roof]
                st(c,r,cell,col,1)
            # eave: dark edge toward the porch
            st(w,r,["bbkk","bbkk","bbkk","bbkk","bbkk","bbkk","bbkk","kkkk"],1,1)
            # porch
            for c in range(w+1,w+1+bw): st(c,r,board,bcol,solidporch)
            st(w+1+bw,r,["kw..","kw..","kkb.","k.b.","kw..","kw..","kkb.","k.b."],1,0)
        # near and far ends
        for c in range(w+1):
            st(c,top-1,["....","....","wwww","wwww","wwww","wwww","ww.w","b.bb"] if snow else ["....","....","....","....","....","kkkk","bbbb","bbbb"],1,1)
            st(c,top+h,["kkkk","bbkb","bbkb","bbkb","kkkk","b.b.",".b.b","...."],1,1)
        for c in range(w+1,w+1+bw):
            st(c,top-1,["....","....","....","....","....","....","kkkk","b.b."],1,0)
            st(c,top+h,["kkkk","wbkw","wbkw","kkkk",".b.b","....","....","...."],1,0)
        st(w+1+bw,top-1,["....","....","....","....","....","....","k...","kb.."],1,0)
        st(w+1+bw,top+h,["kb..","kb..","k...","....","....","....","....","...."],1,0)
        # a chimney and some snow that has not slid off
        rnd=random.Random(top*7+w)
        if snow and h>9:
            cy=top+rnd.randrange(1,3); cx=rnd.randrange(0,max(1,w-3))
            s.stamp(X(cx) if L else X(cx)-1,cy,["wwwwwwww","wkkkkkkw","wkbbbbkw","wkbkkbkw","wkbkkbkw","wkbbbbkw","wkkkkkkw","kkkkkkkk"],1,1)
            for _ in range(w*h//26):
                cx=rnd.randrange(0,w-1); cy=top+rnd.randrange(3,h-1)
                if abs(cy-(top+(h-3)//2))>1:
                    s.stamp(X(cx) if L else X(cx)-1,cy,["bbbbbbbb","bwwwwbbb","wwwwwwwb","wwwwwwww","bwwwwwwb","bbwwwbbb","bbbbbbbb","kkkkkkkk"],1,1)
        if sign: s.sign(side, top+(h-3)//2, w, sign, signcol)
    def sign(s, side, r, w, text, col=1):
        """a board on the roof, one letter per cell"""
        n=len(text); c0=(w-n)//2 if side=='L' else 39-(w-n)//2-n+1
        for i in range(-1,n+1):
            c=c0+i
            if i==-1: s.stamp(c,r,["...k","...k","...k","...k","...k","...k","...k","...k"],1)
            elif i==n: s.stamp(c,r,["k...","k...","k...","k...","k...","k...","k...","k..."],1)
            if 0<=i<n:
                g=F35[text[i]]; rows=["kkkk"]
                for y in range(5): rows.append('k'+''.join('c' if g[y*3+x]=='1' else 'k' for x in range(3)))
                rows+=["kkkk","kkkk"]; s.stamp(c,r,rows,col)
    def steps(s, side, r, c):
        p=["wwwwwwk.","kkkkkwk.","wwwwkwk.","bbbwkwk.","wwbwkwk.","wwbwkwk.","wwbwkwk.","wwbwkwk.",
           "wwbwkwk.","wwbwkwk.","wwbwkwk.","wwbwkwk.","bbbwkwk.","wwwwkwk.","kkkkkwk.","wwwwwwk."]
        s.stamp(c,r,p,1,0,flip=side!='L')
    def barrel(s,c,r,col=7):
        p=["..kkkk..",".kcccck.","kcckkcck","kccccccc"[:7]+"k","kkkkkkkk","kckcckck","kckcckck","kckcckck",
           "kkkkkkkk","kckcckck","kckcckck","kckcckck","kkkkkkkk",".kcccck.","..kkkk.b","...bbbb."]
        s.stamp(c,r,p,col,1)
    def crate(s,c,r,col=7):
        p=["kkkkkkkk","kccccccck"[:7]+"k","kckcckck","kcckkcck","kcckkcck","kckcckck","kcccccck","kkkkkkkk",
           "kbbbbbbk","kbkbbkbk","kbbkkbbk","kbkbbkbk","kbbbbbbk","kkkkkkkk",".b.b.b.b","........"]
        s.stamp(c,r,p,col,1)
    def lights(s, c0, c1, r):
        """a string of Christmas lights across the street"""
        cols=[2,7,5,3,1,7,2,5]
        n=c1-c0
        for i in range(n):
            sag=1 if 3<i<n-4 else 0
            p=[ ["k...",".kkk","..kc","..cc","..cc","....","....","...."],
                ["....","....","kkkk","..kc","..cc","..cc","....","...."] ][sag]
            s.stamp(c0+i,r,p,cols[i%8],0)
    def snowpatch(s,c,r,kind=0):
        P=[["....wwwwwww.....","..wwwwwwwwwww...",".wwwwwwwwwwwwww.","wwwwwwwwwwwwwwww","wwwwwwwwwwwwwwwb",".wwwwwwwwwwwwbb.","..bwwwwwwwbbb...","....bbbbb......."],
           ["...www..",".wwwwww.","wwwwwwww","wwwwwwwb","bwwwwwb.",".bbwbb..","........","........"]]
        s.stamp(c,r,P[kind],1,0)
    def tree(s,c,r):
        """a small Christmas tree, 3 x 4 cells"""
        p=["............","......y.....".replace("......y","....kyyk")[:12],"...kyyyyk...","....kyyk....","....ykky....","....kkkk....","............","............",
           "....kggk....","....kggk....","...kggggk...","...kgbggk...","..kggggggk..","..kgbggbgk..","...kggggk...","..kggggggk..",
           "..kgggbggk..",".kgbggggggk.",".kggggggbgk.","..kggggggk..",".kgggbggggk.","kggggggggggk","kgbggggbgggk","kkkkkkkkkkkk",
           "....kbbk....","...wkbbkww..","..wwwwwwwww.","...bbbbbbb..","............","............","............","............"]
        s.stamp(c,r,p,1,None)
        for y in range(r,r+3):
            for x in range(c,c+3): s.solid[y][x]=1
    def trough(s,side,c,r):
        p=["kkkkkkkk","kbqqqqbk","kbqqwqbk","kbqqqqbk","kbqwqqbk","kbqqqqbk","kbqqqqbk","kbqqqqbk",
           "kbqqqqbk","kbqqwqbk","kbqqqqbk","kbqqqqbk","kbbbbbbk","kkkkkkkk","k.k..k.k","........"]
        p=[x.replace('w','q') for x in p]
        s.stamp(c,r,p,1,1)
    def post(s,c,r):
        s.stamp(c,r,["....","kkkk","kbbk","kkkk",".kk.",".kk.",".kkb","..bb"],1,0)

    def alley(s, side, r, w):
        """fence between two houses"""
        for c in range(w):
            s.stamp(c if side=='L' else 39-c, r, ["....","w.w.","wkwk","wwww","wkwk","wkwk","kbkb","...."],1,1)
    def wreath(s,side,c,r):
        s.stamp(c,r,["..ggggg.",".gggkggg","ggk...kg","gg.....g","gg.....g","ggk...kg",".ggkkkgg","..ggggg."],1,None)
        s.stamp(c,r+1,["...rr...","..rrrr..",".rr..rr.",".r....r.","........","........","........","........"],1,None)
    def bigtree(s,c,r):
        """the town tree: 8 cells wide, 11 tall"""
        W=32; rows=[]
        import math
        rnd=random.Random(34)
        for y in range(88):
            line=['.']*W
            if y<8: # star
                hw=[0,1,1,4,3,2,3,2][y]
                for x in range(16-hw,16+hw): line[x]='y'
            elif y<74:
                t=(y-8)%22; k=(y-8)//22
                hw=2+int((t/21)*(5+k*4.2))+k
                hw=min(hw,15)
                for x in range(16-hw,16+hw):
                    edge=x in(16-hw,15+hw) or t==21
                    line[x]='k' if edge else ('k' if t>17 and (x+y)%2 else 'g')
            elif y<82:
                for x in range(13,19): line[x]='k' if x in(13,18) else 'b'
            else:
                hw=[15,16,16,15,12,8][y-82]
                for x in range(16-hw,16+hw): line[x]='w' if y<86 else 'b'
            rows.append(line)
        # ornaments: whole cells of another colour would clash, so baubles are painted into cells with no green
        s.stamp(c,r,[''.join(l) for l in rows],1,None)
        for y in range(r+1,r+11):
            for x in range(c+1,c+7): s.solid[y][x]=1
        # baubles: replace green by the bauble colour inside single interior cells
        for (dx,dy,col) in [(3,2,2),(4,3,7),(3,4,3),(2,4,7),(5,5,2),(4,6,7),(3,6,2),(2,7,3),(5,7,7),(3,8,7),(4,8,2),(6,8,3),(1,8,2)]:
            s.stamp(c+dx,r+dy,["kkkk","kcck","cc.c","cccc","cccc","kcck","kkkk","kkkk"],col,None)

def snowfield(s, r0, r1, density, seed, c0=0, c1=40):
    """scatter snow patches on open ground"""
    rnd=random.Random(seed)
    for r in range(r0,r1):
        for c in range(c0,c1-4):
            if rnd.random()<density:
                k=0 if rnd.random()<.55 else 1; w=4 if k==0 else 2
                ok=all(s.isground(x,r) for x in range(c-1,c+w+1)) and all(s.isground(x,r-1) and s.isground(x,r+1) for x in range(c,c+w))
                if ok: s.snowpatch(c,r,k)

def level1():
    H=252
    s=Town(H,8,9,0)
    s.ground(0,H)
    G=[row[:] for row in s.p]
    s.isground=lambda c,r: 0<=c<40 and 0<=r<H and all(s.p[r*8+y][c*4+x]==G[r*8+y][c*4+x] for y in range(8) for x in range(4))
    # --- the corner from the magazine's screenshot, no snow yet
    s.building('L',233,12,5,8,PLANK,None,1,4,False)
    s.steps('L',243,10)
    s.building('R',226,14,4,6,PLANK,None,1,4,False)
    s.steps('R',232,29)
    s.barrel(36,242); s.barrel(38,243)
    s.post(13,238); s.post(27,227)
    # --- SHERIFF / BANK
    s.building('L',212,15,8,2,PLANK,'SHERIFF',7,3); s.steps('L',220,12)
    s.lights(13,30,209)
    s.building('R',206,14,6,5,SHING,'BANK',7,3); s.steps('R',213,28)
    s.crate(33,221); s.crate(35,222); s.tree(12,206)
    # --- SALOON (long) / HOTEL
    s.building('L',182,22,9,7,PLANKV,'SALOON',2,4); s.steps('L',194,14); s.trough('L',15,186)
    s.building('R',186,16,7,6,PLANK,'HOTEL',7,4); s.steps('R',193,26); s.tree(24,203)
    s.barrel(11,205)
    # --- store, newspaper
    s.building('R',160,20,8,3,TIN,'STORE',2,3); s.steps('R',170,26); s.barrel(24,163); s.crate(25,181)
    s.building('L',160,17,6,2,SHING,"64'ER",7,4); s.steps('L',167,11)
    s.lights(12,27,157)
    s.alley('L',179,7); s.alley('R',183,6)
    # --- DIANE'S
    s.building('L',132,22,8,5,PLANK,"DIANE'S",7,5); s.steps('L',142,14); s.tree(15,134); s.barrel(9,155)
    s.building('R',138,18,6,7,PLANKV,"BOB'S",2,4); s.steps('R',146,29); s.post(28,140); s.post(28,143)
    s.trough('R',27,150)
    # --- narrow part
    s.building('R',112,22,10,2,SHING,'THEATER',7,3); s.steps('R',122,25); s.crate(23,113); s.barrel(24,130)
    s.building('L',108,19,10,6,PLANK,'STABLES',7,3); s.steps('L',116,14); s.barrel(15,109); s.barrel(15,126)
    s.lights(14,26,105)
    # --- twin houses
    s.building('L',84,20,7,3,TIN,'BATHS',2,4); s.steps('L',92,12); s.tree(13,86); s.crate(8,105)
    s.building('R',86,20,7,7,PLANKV,'LAWYER',2,4); s.steps('R',95,27); s.tree(24,88); s.barrel(33,108)
    # --- church and jail
    s.building('R',56,24,9,4,SHING,'CHURCH',7,3); s.steps('R',68,26); s.tree(24,58)
    s.building('L',60,18,6,2,PLANK,'JAIL',7,4); s.steps('L',68,11); s.trough('L',12,62); s.barrel(8,80)
    s.lights(11,26,54)
    # --- the square
    s.building('L',30,22,8,5,PLANK,'TOWN',7,3); s.steps('L',40,12)
    s.building('R',28,20,8,2,PLANKV,'HALL',7,3); s.steps('R',38,27)
    s.bigtree(16,9)
    s.building('L',2,18,5,6,PLANK,None,7,4); s.building('R',2,18,5,3,TIN,None,7,4)
    # snow gets deeper the further north he walks
    snowfield(s,190,212,.010,1); snowfield(s,140,190,.022,2); snowfield(s,80,140,.035,3); snowfield(s,0,80,.055,4)
    return s

# ---------------------------------------------------------------- level 2: the badlands
GROUND2=["........","........","..b.....","........",".......b","........","........",".b......",
         "........",".....b..","........","........","b.......","........","...b....","........"]
def rocks(s, side, r0, r1, seed, wmin=3, wmax=7):
    """canyon wall down one side"""
    rnd=random.Random(seed); w=rnd.randrange(wmin,wmax)
    ROCK=["bbb.bbbb","bbb..bbb","bb.k.bbb",".bbbk.bb","bbbbb.k.","kbbbbb.k",".kbbb..k","b.k..bbb",
          "bbbbb.bb",".bbbbb.b","k.bbb.k.","bk...kbb","bbk.kbbb","bbbkbbb.","b.bbbb.k","bbkbb.kb"]
    for r in range(r0,r1):
        if (r-r0)%2==0: 
            nw=max(wmin,min(wmax,w+rnd.choice([-1,0,0,1])))
        else: nw=w
        for c in range(nw):
            cell=[ROCK[((r&1)*8)+y][(c&1)*4:(c&1)*4+4] for y in range(8)]
            s.stamp(c if side=='L' else 39-c,r,cell,1,1,flip=side!='L')
        E=[["bb.k","bbb.","bbbk","bb.k","bbkk","bbbk","b.kk","bb.k"],["bbk.","bb.k","bbbk","bbkk","b.kk","bbk.","bbbk","bb.k"]][r&1]
        s.stamp(nw if side=='L' else 39-nw,r,E,1,1,flip=side!='L')
        s.stamp(nw+1 if side=='L' else 38-nw,r,[["k...","k.k.","....","k...","k.k.","k...","k...",".k.."],["k.k.","k...",".k..","k...","k...","k.k.","....","k..."]][r&1],1,0,flip=side!='L')
        w=nw
def boulder(s,c,r):
    p=["...kkkkkk...","..kbbbbbbk..",".kbbbbbb.bk.",".kbbb.bbb.k.","kbbbbbb.b..k","kbb.bbbb.b.k","kbbbbb.b..kk","kb.bbbb.b.kk",
       "kbbb.b.b..kk","k.bbb.b..kkk",".k.b.b..kkk.",".kk....kkkk.","..kkkkkkkk..",".k.k.k.k.k..","............","............"]
    s.stamp(c,r,p,1,1)
def cactus(s,c,r,hat=False):
    p=["...kgk..","...kggk."[:8],"..kgkgk.","..kgggk.","..kggkk.","..kgggk.","kk.kggk."[:8],"gkkgkgkk",
       "gkkggkkg","gkkgggkg","kggkggkg","kgggkggk","kkkggggk","..kgkgkk","..kgggk.","..kkggk.",
       "..kgggk.","..kgkgk.","..kgggk.","..kkkkk.",".k.k.k..","........","........","........"]
    s.stamp(c,r,p,1,None)
    for y in range(r+1,r+3):
        for x in(c,c+1): s.solid[y][x]=1
    if hat:
        s.stamp(c,r-1,["........","......ww",".....rrw","....rrr.","...rrrr.","..rrrrr.",".kkkkkk.",".kkkkkk."][0:1]+["........","....rr..","...rrrr.","...rrrr.","..rrrrrr","..rrrrrr","..kkkkkk"],1,None)
def skull(s,c,r):
    s.stamp(c,r,["ww....ww",".ww..ww.","..wwww..","..kwwk..","..wwww..","...ww...","...kk...","........"],1,0)
def grave(s,c,r):
    s.stamp(c,r,["..ww....","..wwk...","wwwwwwk.","wwwwwwk.","..wwk...","..wwk...","..wwk...",".bbbbbk."],1,1)
def track(s,r):
    """railway across the whole valley, 3 rows"""
    s.fill(0,r,40,r+3,["kk.bkk.b","kk.bkk.b","wwwwwwww","kkkkkkkk","bk.bbk.b","bk.bbk.b","bk.bbk.b","bk.bbk.b",
                       "bk.bbk.b","bk.bbk.b","bk.bbk.b","bk.bbk.b","bk.bbk.b","bk.bbk.b","bk.bbk.b","bk.bbk.b",
                       "bk.bbk.b","bk.bbk.b","bk.bbk.b","wwwwwwww","kkkkkkkk","kk.bkk.b","kk.bkk.b","....b..."],1,0)
def wagon(s,c,r,n,col,label=None):
    """a railway car seen from above: n cells long, 3 rows, sits on the track"""
    for i in range(n):
        L=i==0; R=i==n-1
        for y in range(3):
            p=[["kkkk","cccc","cccc","cbcb","cccc","cccc","cccc","cccc"],["cccc","cccc","kkkk","bbbb","kkkk","cccc","cccc","cccc"],["cccc","cccc","cccc","cbcb","cccc","cccc","kkkk","kkkk"]][y]
            if L: p=['k'+q[1:] for q in p]
            if R: p=[q[:3]+'k' for q in p]
            s.stamp(c+i,r+y,p,col,1)
    if label:
        for i,ch in enumerate(label):
            g=F35[ch]; rows=["kkkk"]+['k'+''.join('c' if g[y*3+x]=='1' else 'k' for x in range(3)) for y in range(5)]+["kkkk","kkkk"]
            s.stamp(c+(n-len(label))//2+i,r+1,rows,7,1)
def engine(s,c,r):
    p=["....kkkkkkkkkkkkkkkkkkkkkkkkkkkk","...kcccccccckbbbbbbbbbbbbbbbbbbk","...kcccccccckbkkkkbbbbkkkkbbbbbk","..kkcccccccckbkbbkbbbbkbbkbbbbbkk"[:32],"..kkcccccccckbkbbkbbbbkbbkbbbbbkk"[:32],"...kcccccccckbkkkkbbbbkkkkbbbbbk","...kcccccccckbbbbbbbbbbbbbbbbbbk","...kcccccccckkkkkkkkkkkkkkkkkkkk",
       "...kcccccccckbbbbbbbbbbbbbbbbbbk","...kcccccccckbbbbbbbbbbbbbbbbbbkk"[:32],"...kccckkccckbbbkkkkkkbbbbkkkbbkk"[:32],"...kccckkccckbbbkkkkkkbbbbkkkbbkk"[:32],"...kccckkccckbbbkkkkkkbbbbkkkbbkk"[:32],"...kcccccccckbbbbbbbbbbbbbbbbbbkk"[:32],"...kcccccccckbbbbbbbbbbbbbbbbbbk","...kcccccccckkkkkkkkkkkkkkkkkkkk",
       "...kcccccccckbbbbbbbbbbbbbbbbbbk","...kcccccccckbkkkkbbbbkkkkbbbbbk","..kkcccccccckbkbbkbbbbkbbkbbbbbkk"[:32],"..kkcccccccckbkbbkbbbbkbbkbbbbbkk"[:32],"...kcccccccckbkkkkbbbbkkkkbbbbbk","...kcccccccckbbbbbbbbbbbbbbbbbbk","....kkkkkkkkkkkkkkkkkkkkkkkkkkkk",".....k.k.k.k.k.k.k.k.k.k.k.k.k.."]
    s.stamp(c,r,p,2,1)
def river(s,r,h,bc,bw):
    """water with a plank bridge of bw cells starting at column bc"""
    W=["uuuuuuuu","uuquuuuu","uuuuuuuu"]
    pat=["uuuuuuuu","uuuuuuuu","ukkuuuuu","uuuuuuuu","uuuuuuuu","uuuuukku","uuuuuuuu","uuuuuuuu"]
    for r0 in range(r,r+h):
        for c in(0,39): s.stamp(c,r0,["bb.k","bbb.","bbbk","bb.k","bbkk","bbbk","b.kk","bb.k"],1,1,flip=c>0)
    for c in range(1,39):
        for y in range(h):
            if y==0: p=["bb.bbbb.","kbbbkbbb","kkkkkkkk","uuukuuuu","uuuuuuuu","uuuuuuuu","ukkuuuuu","uuuuuuuu"]
            elif y==h-1: p=["uuuuuuuu","uuuuukku","uuuuuuuu","kkuuukkk","bbkkkbbb",".bbbbb.b","..b...b.","........"]
            else: p=pat
            s.stamp(c,r+y,[q[(c&1)*4:(c&1)*4+4] for q in p],1,1)
    for y in range(-1,h+1):
        for x in range(bw):
            p=["bbbb","bbbk","bbbb","kkkk","bbbb","kbbb","bbbb","kkkk"]
            if x==0: p=['k'+'k'+q[2:] for q in p]
            if x==bw-1: p=[q[:2]+'kk' for q in p]
            s.stamp(bc+x,r+y,p,1,0)
def tent(s,c,r):
    p=["......wwww......",".....wwkkww.....","....wwwkkwww....","....wwwkkwww....","...wwwwkkwwww...","...wwwwkkwwww...","..wwwwkkkkwwww..","..wwwwkkkkwwww..",
       ".wwwwwkkkkwwwww.",".wwwwkkkkkkwwww.","wwwwwkkkkkkwwwww","wwwwkkkkkkkkwwww","wwwwkkkkkkkkwwww","kkkkkkkkkkkkkkkk",".b.b.b.b.b.b.b.b","................"]
    s.stamp(c,r,p,1,1)
def fire(s,c,r):
    s.stamp(c,r,["...yy...","..yyy...","..yyyy..",".yybyyy.",".ybbbyy.",".kyyyyk.","kbkkkkbk",".k.kk.k."],1,1)

def level2():
    H=252
    s=Town(H,9,8,0)
    s.fill(0,0,40,H,GROUND2,1,0)
    G=[row[:] for row in s.p]
    s.isground=lambda c,r: 0<=c<40 and 0<=r<H and all(s.p[r*8+y][c*4+x]==G[r*8+y][c*4+x] for y in range(8) for x in range(4))
    rocks(s,'L',196,252,1,2,6); rocks(s,'R',196,252,2,2,7)
    rocks(s,'L',150,186,3,3,8); rocks(s,'R',150,186,4,2,6)
    rocks(s,'L',84,132,5,2,7); rocks(s,'R',84,132,6,4,9)
    rocks(s,'L',0,64,7,3,7); rocks(s,'R',0,64,8,3,7)
    for c,r,h in[(12,240,0),(27,232,1),(16,222,0),(29,214,0),(11,206,1),(24,176,0),(14,166,0),(28,158,1),(13,126,0),(25,118,1),(15,104,0),(24,92,0),(13,52,1),(26,44,0),(14,30,0),(26,18,1)]: cactus(s,c,r,h)
    for c,r in[(20,244),(24,218),(17,200),(20,172),(12,154),(20,130),(22,110),(18,88),(20,58),(18,38),(12,14)]: boulder(s,c,r)
    for c,r in[(24,238),(14,212),(22,184),(18,160),(28,126),(21,98),(25,60),(20,24)]: skull(s,c,r)
    # the railway, and what is left of the Christmas train
    track(s,190); engine(s,2,190); wagon(s,10,190,6,5,'XMAS'); wagon(s,24,190,6,6,'MAIL'); wagon(s,31,190,6,2,'TOYS')
    # the river
    river(s,140,6,16,8)
    # bandit camp
    for c,r in[(11,74),(18,70),(26,75),(12,80)]: tent(s,c,r)
    fire(s,20,77); fire(s,24,82); s.barrel(30,81); s.crate(9,71); s.crate(29,70)
    # boot hill
    for c,r in[(12,64),(15,66),(12,68)]: grave(s,c,r)
    s.lights(10,30,7)
    snowfield(s,0,252,.012,9,8,34)
    return s

# ---------------------------------------------------------------- level 3: Double Peak City by night
GROUND3=["........","..b.....","......b.","........","b.......","....b...","........","........",
         "...b....","........",".......b","..b.....","........","........","b....b..","........"]
BOARD3=["ckc.","....","kckc","....","ckc.","....","kkkk","...."]
LOGS=["wwww","bbbb","bbbb","....","kkkk","bbbb","....","kkkk"]
SLATE=["bbbkbbbk","bbbkbbbk","...k...k","kkkkkkkk","bkbbbkbb","bkbbbkbb",".k...k..","kkkkkkkk"]
SNOWROOF=["wwww","wwww","wwww","wwbw","wwww","wwww","bwww","wwww"]
class Night(Town):
    def drift(s,c,r,n):
        for i in range(n):
            p=["....","..ww",".www","wwww","wwww","wwww","bwbw","bbbb"] if i==0 else ["....","ww..","www.","wwww","wwww","wwww","wbwb","bbbb"] if i==n-1 else ["wwww","wwww","wwww","wwww","wwww","wwww","wbww","bbbb"]
            s.stamp(c+i,r,p,1,0)
    def lamp(s,c,r):
        s.stamp(c,r,["..yyyy..",".yyyyyy.","yykkkkyy","yykyykyy","yykyykyy","yykkkkyy",".yykkyy.","..ykky.."],1,1)
        s.stamp(c,r+1,["...kk...","...kk...","...kk...","...kk...","..kkkk..",".kkkkkk.","........","........"],1,1)
    def fence(s,c0,c1,r):
        for c in range(c0,c1): s.stamp(c,r,["w...","k.w.","kkkk","bkbk","kkkk","k.k.","k...","...."],1,1)
def level3():
    H=252
    s=Night(H,6,14,0)
    s.fill(0,0,40,H,GROUND3,1,0)
    G=[row[:] for row in s.p]
    s.isground=lambda c,r: 0<=c<40 and 0<=r<H and all(s.p[r*8+y][c*4+x]==G[r*8+y][c*4+x] for y in range(8) for x in range(4))
    B=lambda side,top,h,w,col,roof,sign,sc,bw: s.building(side,top,h,w,col,roof,sign,sc,bw,True,BOARD3,7)
    B('L',232,14,7,2,PLANK,None,7,4); s.steps('L',240,12)
    B('R',228,18,8,1,SLATE,'DOUBLE',7,3); s.steps('R',238,26)
    s.lamp(14,236); s.lamp(24,226); s.lights(13,29,224)
    B('L',204,20,9,1,SLATE,'PEAK',7,3); s.steps('L',212,13)
    B('R',200,20,6,4,SHING,'CITY',7,4); s.steps('R',208,27)
    s.barrel(15,206); s.barrel(24,200); s.lamp(15,220); s.tree(24,214)
    B('L',178,18,6,2,SHING,'CASINO',7,4); s.steps('L',184,11)
    B('R',176,16,9,1,LOGS,'HOTEL',7,3); s.steps('R',182,25)
    s.fence(12,18,196); s.fence(22,27,194); s.lamp(12,180)
    B('L',152,18,10,1,LOGS,'LUMBER',7,3); s.steps('L',158,14); s.crate(15,154); s.crate(17,156)
    B('R',150,18,7,5,PLANK,'DINER',7,4); s.steps('R',156,26); s.tree(24,170); s.lamp(24,150)
    s.lights(14,27,148)
    B('L',124,20,7,4,SHING,'OPERA',7,4); s.steps('L',132,12); s.barrel(14,144); s.barrel(14,126)
    B('R',122,20,9,1,SLATE,'ARMORY',7,3); s.steps('R',130,25); s.lamp(23,144); s.fence(22,26,120)
    s.fence(13,19,120)
    B('L',94,22,9,2,PLANK,'CANTINA',7,3); s.steps('L',104,13); s.tree(15,96); s.lamp(15,112)
    B('R',98,16,6,1,LOGS,'MILL',7,4); s.steps('R',104,27); s.crate(25,114); s.crate(25,96)
    s.lights(13,28,92)
    B('L',68,18,6,1,SLATE,"JACK'S",2,4); s.steps('L',74,11); s.barrel(13,84); s.fence(12,20,88)
    B('R',70,20,8,6 if False else 4,PLANK,'BULLS',7,3); s.steps('R',78,26); s.lamp(24,88); s.barrel(25,70)
    B('L',42,18,8,1,LOGS,'RALTON',2,3); s.steps('L',50,12); s.tree(15,60); s.lamp(14,42)
    B('R',44,18,7,2,SHING,'GANG',7,4); s.steps('R',52,26); s.tree(23,64); s.lamp(24,44)
    s.lights(12,27,40)
    # the ring where the gang keeps its sleigh
    for r in range(6,34):
        s.stamp(6,r,["kwwk","kbbk","kbbk","kkkk","kwwk","kbbk","kbbk","kkkk"],1,1); s.stamp(33,r,["kwwk","kbbk","kbbk","kkkk","kwwk","kbbk","kbbk","kkkk"],1,1)
    s.fence(7,16,34); s.fence(24,33,34); s.lamp(16,34); s.lamp(22,34)
    for r in range(0,36,1):
        for c in range(0,6): s.stamp(c,r,SNOWROOF,1,1)
        for c in range(34,40): s.stamp(c,r,SNOWROOF,1,1)
    for r in(8,16,24): s.tree(2,r); s.tree(35,r)
    snowfield(s,36,252,.05,5); snowfield(s,0,36,.03,6,7,33)
    return s

def stats(s,name):
    bad=s.check()
    if bad: print(name,'BAD',len(bad),bad[:8]); return
    order,cm,km=s.compile()
    keyed=set()
    for r in range(s.R):
        for c in range(40):
            bits,own=s.cell(c,r); keyed.add((bits,own,s.solid[r][c]))
    tiles={}
    for r in range(0,s.R,4):
        for c in range(0,40,4):
            k=(tuple(cm[r+i][c+j] for i in range(4) for j in range(4)),tuple(km[r+i][c+j] for i in range(4) for j in range(4)))
            tiles.setdefault(k,len(tiles))
    tr=[sum(km[r][c]!=km[r+1][c] for c in range(40)) for r in range(s.R-1)]
    win=[sum(tr[i:i+21]) for i in range(0,s.R-21)]
    print(name,'chars',len(order),'with colour',len(keyed),'tiles',len(tiles),'colour changes per step max/avg',max(win),sum(win)//len(win))

def columns(s,path,n=3):
    from PIL import Image
    from sprites import PAL
    h=(s.R+n-1)//n; im=Image.new('RGB',(n*330,h*8))
    for i in range(n):
        r1=s.R-i*h; r0=max(0,r1-h); q=Image.new('RGB',(160,(r1-r0)*8)); px=q.load()
        for y in range((r1-r0)*8):
            for x in range(160): px[x,y]=PAL[s.p[r0*8+y][x]]
        im.paste(q.resize((320,(r1-r0)*8),0),(i*330,h*8-(r1-r0)*8))
    im.save(path)

if __name__=='__main__':
    for i,f in enumerate([level1,level2,level3]):
        s=f(); stats(s,f.__name__); columns(s,f'build/l{i+1}.png')
