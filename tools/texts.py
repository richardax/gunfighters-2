#!/usr/bin/env python3
"""Pack the text block and tell the main program where everything ends up."""
import re,sys
sys.path.insert(0,'tools')
from pack import pack
d=open('build/gen/texts.bin','rb').read(); p=pack(d); open('build/gen/texts.pak','wb').write(p)
o=[]
for l in open('build/gen/texts.lbl',encoding='latin1'):
    m=re.match(r'^(\w+)\s*=\s*(\$[0-9a-f]+)$',l.strip())
    if m: o.append(f'{m[1]} = {m[2]}')
open('build/gen/texts.inc','w').write('\n'.join(o)+'\n'); print('texts',len(d),'->',len(p))
