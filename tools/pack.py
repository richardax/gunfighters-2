#!/usr/bin/env python3
"""Byte-aligned LZ77 with an optimal parse. 45 bytes of 6502 unpack it.
   0 = end | 1-127 = that many literals | $80+n = copy n+2 bytes from 1-256 back | $c0+n = same, two-byte offset"""
def pack(d):
    n=len(d); INF=1<<30
    # longest match per position for near and far offsets
    last={}; near=[(0,0)]*n; far=[(0,0)]*n
    chains={}
    for i in range(n-1):
        k=d[i:i+2]; c=chains.setdefault(k,[])
        bn=(0,0);bf=(0,0)
        for j in reversed(c[-600:]):
            L=2
            while i+L<n and L<65 and d[j+L]==d[i+L]: L+=1
            o=i-j
            if o<=256:
                if L>bn[0]: bn=(L,o)
            elif L>bf[0]: bf=(L,o)
            if L==65 and o<=256: break
        near[i]=bn; far[i]=bf; c.append(i)
    cost=[INF]*(n+1); step=[None]*(n+1); cost[n]=0
    # literals: cost 1 each + 1 per run; approximate with run DP
    lit=[INF]*(n+1)
    for i in range(n-1,-1,-1):
        best=INF;st=None
        for L in range(1,min(127,n-i)+1):
            c=1+L+cost[i+L]
            if c<best: best=c;st=('l',L)
            if L>24 and cost[i+L]>best: break
        for (ML,o),h in ((near[i],2),(far[i],3)):
            for L in range(2,ML+1):
                c=h+cost[i+L]
                if c<best or (c==best and st[0]=='l'): best=c;st=('m',L,o)
        cost[i]=best;step[i]=st
    out=bytearray();i=0
    while i<n:
        s=step[i]
        if s[0]=='l':
            L=s[1]; out.append(L); out+=d[i:i+L]; i+=L
        else:
            _,L,o=s
            if o<=256: out+=bytes([0x80|(L-2),o&255])
            else: out+=bytes([0xc0|(L-2),o&255,o>>8])
            i+=L
    out.append(0); return bytes(out)
def unpack(p):
    out=bytearray();i=0
    while p[i]:
        c=p[i];i+=1
        if c<0x80: out+=p[i:i+c];i+=c
        else:
            L=(c&0x3f)+2
            if c&0x40: o=p[i]|p[i+1]<<8;i+=2
            else: o=p[i] or 256;i+=1
            for _ in range(L): out.append(out[-o])
    return bytes(out)
if __name__=='__main__':
    import sys,zlib,time
    for f in sys.argv[1:]:
        d=open(f,'rb').read(); t=time.time(); p=pack(d); assert unpack(p)==d; print(f.split('/')[-1],len(d),'->',len(p),'zlib',len(zlib.compress(d,9)),f'{time.time()-t:.1f}s')
