#!/usr/bin/env python3
"""Title and duel pictures (multicolour characters, sky cells left free for the snow) and the duel silhouettes."""
import sys, math, random
sys.path.insert(0,'tools')
from paint import Canvas
from sprites import PAL
LOGO={
'G':"..#######..|.#########.|###.....###|###......##|###......##|###........|###........|###........|###...#####|###...#####|###.....###|###.....###|###.....###|###.....###|####...####|.#########.|..#######..",
'U':"#####.#####|#####.#####|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.####.####.|..#######..|...#####...",
'N':"####...####|#####..####|.####...##.|.#####..##.|.#####..##.|.######.##.|.######.##.|.##.###.##.|.##.######.|.##..#####.|.##..#####.|.##...####.|.##...####.|.##....###.|.##....###.|#####..###.|#####...##.",
'F':"###########|###########|.###....###|.###.....##|.###..#..##|.###..#....|.######....|.######....|.######....|.###..#....|.###..#....|.###.......|.###.......|.###.......|.###.......|#######....|#######....",
'I':"..#######..|..#######..|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|..#######..|..#######..",
'H':"#####.#####|#####.#####|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|.#########.|.#########.|.#########.|.###...###.|.###...###.|.###...###.|.###...###.|.###...###.|#####.#####|#####.#####",
'T':"###########|###########|###.###.###|##..###..##|##..###..##|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|....###....|..#######..|..#######..",
'E':"###########|###########|.###....###|.###.....##|.###..#..##|.###..#....|.######....|.######....|.######....|.###..#....|.###..#..##|.###.....##|.###.....##|.###.....##|.###....###|###########|###########",
'R':"#########..|##########.|.###...###.|.###....###|.###....###|.###....###|.###...###.|.########..|.#######...|.###.###...|.###..###..|.###..###..|.###...###.|.###...###.|.###...###.|#####...###|#####...###",
'S':"..#######..|.#########.|###.....###|###......##|###......##|####.......|.#######...|..#######..|...#######.|.......####|........###|##......###|##......###|###.....###|####...####|##########.|##.######.."}
def logo(cv, text, x0, y0):
    """letters on a grid of 1 double pixel x 2 lines, yellow melting into red, black edge and shadow"""
    W=len(text)*12+2; H=17; g=[[0]*(W+3) for _ in range(H+4)]
    for i,ch in enumerate(text):
        for y,row in enumerate(LOGO[ch].split('|')):
            for x,c in enumerate(row):
                if c=='#': g[y+1][i*12+x+1]=1
    def on(x,y): return 0<=y<H+4 and 0<=x<W+3 and g[y][x]
    for y in range(H+4):
        for x in range(W+3):
            if on(x,y):
                for l in (0,1):
                    Y=y*2+l; py=y0+Y; cell=(py//8)-(y0//8)
                    t=(y-1)/(H-1)
                    own=7 if cell<=2 else 2
                    if cell<=2: k = 7 if t<.34 or ((x+Y)%2==0 and t<.55) else 8
                    else: k = 8 if t<.72 or ((x+Y)%2==0 and t<.88) else 2
                    if y==1 and l==0 : k=7
                    cv.px(x0+x,py,k)
            elif any(on(x+dx,y+dy) for dx in(-1,0,1) for dy in(-1,0,1)) or on(x-2,y-2) or on(x-1,y-2) or on(x-2,y-1):
                for l in(0,1): cv.px(x0+x,y0+y*2+l,0)
def peaks(cv, base, spec, seed, snow=True):
    """mountains: spec = (x, height, slope left, slope right). black rock, white caps"""
    rnd=random.Random(seed); W=cv.C*4
    top=[base]*W
    for (px,h,sl,sr) in spec:
        jag=0
        for x in range(W):
            d=(px-x)*sl if x<px else (x-px)*sr
            y=base-h+d
            top[x]=min(top[x],y)
    for x in range(W): top[x]=int(top[x]+rnd.choice([0,0,1,2,-1]))
    for x in range(W):
        for y in range(max(0,top[x]),base):
            depth=y-top[x]
            cv.px(x,y,0)
    if snow:
        for (px,h,sl,sr) in spec:
            if h<30: continue
            for x in range(W):
                cap=int(h*.42-abs(x-px)*1.1+3*math.sin(x*1.9)+2*math.sin(x*.7))
                for y in range(max(0,top[x]+1),min(base,top[x]+1+cap)):
                    lit = x<px+(y-(base-h))*.12
                    cv.px(x,y,1 if lit or (x+y)%3==0 else 0)
def pines(cv, base, seed, hmin=8, hmax=26, step=4):
    rnd=random.Random(seed); x=-2
    while x<cv.C*4+3:
        h=rnd.randrange(hmin,hmax)
        for y in range(h):
            w=int((y%7)*.45+y*.16)
            for dx in range(-w,w+1): cv.px(x+dx,base-h+y,0)
        x+=rnd.randrange(step-2,step+3)
def windows(cv, pts):
    for x,y in pts:
        for dy in range(3): cv.px(x,y+dy,7)
def pine(cv,x,base,h):
    for y in range(h):
        w=int((y%6)*.5+y*.17)
        for dx in range(-w,w+1): cv.px(x+dx,base-h+y,0)
def house(cv,x,w,h,base,roof=0,wins=()):
    for a in range(x,x+w):
        for b in range(base-h,base): cv.px(a,b,0)
    if roof:
        for k in range(w//2+1):
            for a in range(x-1+k,x+w+1-k): cv.px(a,base-h-1-k,0)
    for (a,b) in wins:
        for d in range(4): cv.px(a,b+d,7); cv.px(a+1,b+d,7)
def title():
    cv=Canvas(18,15,8,0)               # bg is a stand-in: the raster paints the sky
    peaks(cv,121,[(52,64,1.25,1.05),(98,58,1.1,1.3),(20,26,.9,.8),(134,30,.8,.9)],3)
    for x in range(160):               # snow on the plain
        t=120+(0,0,1,1,1,2,2,1,1,0,0,0,1,1,0,0)[(x//2)%16]
        for y in range(t,144): cv.px(x,y,1)
        for y in(133,139): 
            if (x+y)%16<5: cv.px(x,y,0)
    for i in range(20):                # far pines: two shapes, on the character grid
        x=2+i*8
        if 54<x<110: continue
        pine(cv,x,128,(14,20)[(i*5//3)%2])
    for x in(14,38,126,150): pine(cv,x,144,30)
    # the town, lamps lit
    house(cv,56,8,14,136,1,[(60,128)]); house(cv,64,8,20,136,0,[(68,120),(68,128)]); house(cv,72,8,14,136,1)
    house(cv,80,4,30,136,1); house(cv,84,8,14,136,1,[(88,128)]); house(cv,92,8,20,136,0,[(96,120),(96,128)]); house(cv,100,8,14,136,1,[(104,128)])
    for y in range(98,103): cv.px(81,y,0); cv.px(82,y,0)
    for x in range(54,110): cv.px(x,136,0)
    for x in range(160):               # a little air above the text
        for y in range(140,144): cv.px(x,y,0)
    logo(cv,'GUNFIGHTERS',12,8)
    return cv
HOR=112
def duel():
    cv=Canvas(18,15,8,0)
    cx,cy,r=80,86,44                   # a very large sun; its colour is repainted line by line
    for y in range(HOR):
        for x in range(160):
            if (x-cx+.5)**2*4+(y-cy+.5)**2<r*r: cv.px(x,y,8)
    # twin peaks far away, own colour so that men in black stand out against them
    for (px,h,sl) in((40,30,1.15),(120,34,1.1),(18,20,.8),(143,22,.8)):
        for x in range(160):
            for y in range(int(HOR-h+abs(x-px)*sl*1.6),HOR):
                if y>=0 and cv.p[y][x]!=8: cv.px(x,y,4)
    for x in range(160):               # tidy the cells where a peak meets the sun
        pass
    for side in(0,1):                  # false fronts at the edges of the street
        def X(a): return a if side==0 else 159-a
        for (d,w,h,b) in((0,16,84,132),(16,8,56,124),(24,8,36,120)):
            for a in range(d,d+w):
                for y in range(b-h,b): cv.px(X(a),y,0)
            for a in range(d,d+w-2):
                for y in range(b-h-4,b-h): cv.px(X(a),y,0)
        for (a,y) in((4,64),(10,64),(4,88),(10,88),(4,112),(18,80),(18,100),(26,96)):
            for dy in range(6): cv.px(X(a),y+dy,7); cv.px(X(a+1),y+dy,7)
    house(cv,76,8,16,HOR,1); house(cv,78,4,30,HOR,1)
    for y in range(74,80): cv.px(79,y,0); cv.px(80,y,0)
    rnd=random.Random(5)
    for _ in range(26):                # pebbles
        x=rnd.randrange(8,38)*4+rnd.choice([0,2]); y=(HOR//8+rnd.randrange(0,4))*8+rnd.choice([2,5])
        if all(cv.p[y][x+d] ==15 for d in(0,1)): cv.px(x,y,0); cv.px(x+1,y,0)
    return cv
def compile_scene(cv, first):
    """-> charset bytes, 40 x R map, colours. pure sky cells become the 4x4 snow tile (chars 0-15)"""
    chars={};order=[];m=[];k=[]
    for r in range(cv.R):
        for c in range(40):
            bits,own=cv.cell(c,r)
            if bits==b'\0'*8: m.append((c&3)*4+(r&3)); k.append(1); continue
            if bits not in chars: chars[bits]=len(order)+first; order.append(bits)
            m.append(chars[bits]); k.append(8|(own if own is not None else (k[-1]&7 if k else 1)))
    if len(order)+first>256: return None,None,None,len(order)
    return b''.join(order),bytes(m),bytes(k),len(order)
def preview(cv,path,sky,sun=None):
    from PIL import Image
    im=Image.new('RGB',(160,cv.R*8)); q=im.load()
    for y in range(cv.R*8):
        for x in range(160):
            c=cv.p[y][x]
            q[x,y]=PAL[sky[min(len(sky)-1,y//2)] if c==15 else (sun[min(len(sun)-1,y//2)] if sun and c==8 else c)]
    im.resize((640,cv.R*16),0).save(path)
if __name__=='__main__':
    t=title(); print('title',t.check()[:6]); d=duel(); print('duel',d.check()[:6])
    for n,cv in(('title',t),('duel',d)):
        if not cv.check(): print(n,'chars',compile_scene(cv,16)[3])
    sky=[0]*4+[6,0,6,6,6,6,6,6,4,6,4,4,4,4,4,4,2,4,2,2,2,2,2,8,2,8,8,8,8,8,8,10,8,10,10,10,10,7,10,7,7,7,7,7,7,7]
    preview(t,'build/title.png',sky)
    sky2=[6]*6+[4,6,4,4,4,4,4,4,2,4,2,2,2,2,2,2,8,2,8,8,8,8,8,8,10,8,10,10,10,10,10,10,7,10,7,7,7]+[7]*13+[8]*6+[9]*20; sun=[1]*24+[1,7,1,7]+[7]*12+[7,10,7,10,10,10,10,8,10,8,8,8,8,2,8,2]
    preview(d,'build/duel.png',sky2,sun)
