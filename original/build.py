#!/usr/bin/env python3
"""The 1990 game's page: original/ -> docs/original/. Run by build.sh, after the fonts and before tools/site.py."""
import base64, json, os, shutil
from PIL import Image
b=lambda p: base64.b64encode(open(p,'rb').read()).decode(); OUT='docs/original/'; os.makedirs(OUT,exist_ok=True)
SITE='https://richardax.github.io/gunfighters-2/original/'          # only the picture in link previews needs the full address
TITLE='Gunfighters (1990)'; TEXT="Rickard Axelsson's Commodore 64 western from 1990, the original program, with the C64 built in. Play it in your browser, on a phone or a computer."
people=json.load(open('original/web/people.json')); s=open('original/web/index.src.html',encoding='utf8').read()
for k,v in {'ZILLA400':b('web/fonts/zilla-slab-400.woff2'),'ZILLA600':b('web/fonts/zilla-slab-600.woff2'),'FONT8':b('build/gen/font8.png'),'POINTS':'12','PEOPLE':str(len(people)),'SPRITES':'98','C64JS':'../c64.js','ARTICLE':'gunfighters-article-english.pdf','GERMAN':'gunfighters-article-german.pdf','SEQUEL':'../'}.items():
    assert '@@'+k+'@@' in s,k; s=s.replace('@@'+k+'@@',v)
head=f'''<meta name="description" content="{TEXT}">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{TEXT}">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE}">
<meta property="og:image" content="{SITE}preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="628">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#000000">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Gunfighters 1990">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
<script>if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('../sw.js').catch(() => {{}});</script>
'''
assert s.count('<!--SITE-->\n')==1 and s.count('@@')==0; open(OUT+'index.html','w',encoding='utf8').write(s.replace('<!--SITE-->\n',head))
open(OUT+'game.js','w').write("/* Gunfighters, Rickard Axelsson, 1990: the two files from the disk of 64'er special issue 74, unchanged,\n   and where everyone on the road comes into view: [sprite, colour, x, height above the start] */\nconst GAME = { people: "+json.dumps(people,separators=(',',':'))+',\n loader: "'+b('original/files/loader.prg')+'",\n game: "'+b('original/files/game.prg')+'" };\n')
for f in ('museum.js','disk.js','shell.js'): shutil.copy('original/web/'+f,OUT+f)
shutil.copy('original/article/gunfighters-article-english.pdf',OUT)          # the scanned German page is kept only in docs/original/
icon=Image.frombytes('RGB',(32,32),open('build/gen/orig_icon.rgb','rb').read())
for n in (180,192,512): icon.resize((n,n),0).save(OUT+f'icon-{n}.png')
Image.frombytes('RGB',(300,157),open('build/gen/orig_preview.rgb','rb').read()).resize((1200,628),0).save(OUT+'preview.png')
json.dump(dict(name=TITLE,short_name='Gunfighters 1990',description=TEXT,start_url='./',scope='./',display='standalone',background_color='#000000',theme_color='#000000',icons=[dict(src=f'icon-{n}.png',sizes=f'{n}x{n}',type='image/png') for n in (192,512)]),open(OUT+'manifest.webmanifest','w'),indent=1)
print('original',sum(os.path.getsize(OUT+f) for f in os.listdir(OUT)),'bytes in',OUT)
