#!/usr/bin/env python3
"""Compile art/music.txt into tables for music.asm"""
import re,sys
NN={'c':0,'c#':1,'d':2,'d#':3,'e':4,'f':5,'f#':6,'g':7,'g#':8,'a':9,'a#':10,'b':11}
def note(s):
    m=re.match(r'([a-g]#?)(\d)$',s); return NN[m[1]]+12*int(m[2])
def compile_(path='art/music.txt',out='build/gen/music.inc'):
    ins=[];wt=[];songs=[];pats=[];pidx={};cur=None
    raw=[l.rstrip('\n') for l in open(path)]
    # patterns may be used before they are defined inside a song, so two passes
    song=None;local={}
    for l in raw:
        if not l.strip() or l.startswith(';'): continue
        if l[0]=='@':
            f=l[1:].split(); name,ad,sr,pw,ps,vd,vdep,gl,cut=f[:9]; tab=f[9:]
            start=len(wt)//2
            for i,t in enumerate(tab):
                m=re.match(r'([0-9a-f]{2})([+=])(\d+)(\*(\d*))?$',t); assert m,(name,t)
                w=int(m[1],16); n=int(m[3]); n=(0x80|n) if m[2]=='=' else n
                wt+= [w,n]
                if m[4] is not None: wt+=[0xff,start+(int(m[5]) if m[5] else i)]
            pwv=int(pw,16)
            ins.append(dict(name=name,ad=int(ad,16),sr=int(sr,16),pl=pwv&255,ph=pwv>>8,ps=int(ps)&255,vd=int(vd),vdep=int(vdep),gl=int(gl),cut=int(cut),wt=start))
        elif l[0]=='#':
            f=l[1:].split(); song=dict(name=f[0],speed=int(f[1]),tr=[None]*3); songs.append(song)
        elif l[0]=='%':
            f=l[1:].split(); name=f[0]; b=[]; dl=None; ln=None; total=0
            for t in f[1:]:
                if t=='|': continue
                if re.match(r'i\d+$',t): b.append(0xa0+int(t[1:])); continue
                if re.match(r'l\d+$',t): dl=int(t[1:]); continue
                n,_,x=t.partition(':'); L=int(x) if x else dl; total+=L
                assert 1<=L<=32,(name,t)
                if L!=ln: b.append(0x80+L-1); ln=L
                b.append(0x60 if n=='r' else 0x61 if n=='-' else note(n))
            b.append(0xff); pidx[(song['name'],name)]=len(pats); pats.append((name,b,total))
        elif l[0]=='$':
            f=l[1:].split(); song['tr'][int(f[0])-1]=f[1:]
        else: raise SystemExit('? '+l)
    o=[]
    o.append('; made by tools/music.py from art/music.txt')
    for k,f in [('in_ad','ad'),('in_sr','sr'),('in_pl','pl'),('in_ph','ph'),('in_ps','ps'),('in_vd','vd'),('in_vp','vdep'),('in_ct','cut'),('in_wt','wt')]:
        o.append(f'{k:8}.byte '+','.join(str(i[f]) for i in ins))
    o.append('wtw     .byte '+','.join(f'${x:02x}' for x in wt[0::2])); o.append('wtn     .byte '+','.join(f'${x:02x}' for x in wt[1::2]))
    assert len(wt)//2<256
    size=len(wt)+9*len(ins)
    for i,(n,b,t) in enumerate(pats): o.append(f'pt{i} .byte '+','.join(f'${x:02x}' for x in b)+f' ; {n} {t} ticks'); size+=len(b)
    o.append('ptl     .byte '+','.join(f'<pt{i}' for i in range(len(pats)))); o.append('pth     .byte '+','.join(f'>pt{i}' for i in range(len(pats)))); size+=2*len(pats)
    assert len(pats)<128
    for si,s in enumerate(songs):
        lens=[]
        for v in range(3):
            b=[];loop=None;tot=0;ltot=0;tr=0
            for t in s['tr'][v]:
                if t==':': loop=len(b); ltot=0; continue
                if t=='!': loop=-1; continue
                if re.match(r'[+-]\d+$',t):
                    tr=int(t); b.append(0x80+tr+0x20); continue
                p=pidx[(s['name'],t)]; b.append(p); tot+=pats[p][2]; ltot+=pats[p][2]
            if loop==-1: b.append(0xff)
            else: b+=[0xfe,loop or 0]
            assert len(b)<256
            o.append(f'so{si}_{v} .byte '+','.join(f'${x:02x}' for x in b)); size+=len(b); lens.append((tot,ltot))
        print(f"  {s['name']:7} ticks per voice (total, loop): {lens}")
    for v in range(3):
        o.append(f'sol{v}   .byte '+','.join(f'<so{i}_{v}' for i in range(len(songs)))); o.append(f'soh{v}   .byte '+','.join(f'>so{i}_{v}' for i in range(len(songs))))
    o.append('sospd   .byte '+','.join(str(s['speed']) for s in songs))
    for i,s in enumerate(songs): o.append(f"SONG_{s['name'].upper()} = {i}")
    open(out,'w').write('\n'.join(o)+'\n'); print('music',size,'bytes,',len(pats),'patterns')
if __name__=='__main__': compile_()
