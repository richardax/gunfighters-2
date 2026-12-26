#!/usr/bin/env python3
"""index.src.html + inlined font and pictures -> web/index.html"""
import base64
b=lambda p: base64.b64encode(open(p,'rb').read()).decode()
s=open('web/index.src.html',encoding='utf8').read()
for k,p in(('FONT','build/gen/slab.woff2'),('CAST','build/gen/cast.png'),('FONT8','build/gen/font8.png'),('ZILLA400','web/fonts/zilla-slab-400.woff2'),('ZILLA600','web/fonts/zilla-slab-600.woff2')): s=s.replace('@@'+k+'@@',b(p))
open('build/gen/page.html','w',encoding='utf8').write(s)                       # tools/site.py adds what a web site needs
open('web/index.html','w',encoding='utf8').write(s.replace('<!--SITE-->\n','')); print('page',len(s))
