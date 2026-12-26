#!/usr/bin/env python3
"""docs/: the same page as a web site of its own, ready for GitHub Pages. Plays offline once it has been opened."""
import json, os, shutil, sys
from PIL import Image, ImageDraw
sys.path.insert(0,'tools')
SITE='https://richardax.github.io/gunfighters-2/'          # only the picture in link previews needs the full address
TITLE='Gunfighters II: The Return'; TEXT='A new Commodore 64 western with the C64 built in. Play it in your browser, on a phone or a computer.'
os.makedirs('docs',exist_ok=True)
for f in ('c64.js','d64.js','game.js','pilot.js','shell.js'): shutil.copy('web/'+f,'docs/'+f)
shutil.copy('dist/gunfighters2.d64','docs/gunfighters2.d64'); open('docs/.nojekyll','w').close()
# icon: the hero on the main road
cast=Image.open('build/gen/cast.png').convert('RGBA'); h=cast.height; hero=cast.crop((0,0,h*24//21,h)).resize((24,21),0)
road=Image.new('RGBA',(32,32),(190,104,36,255)); d=ImageDraw.Draw(road)
for x,y in((3,2),(19,1),(11,5),(27,7),(1,12),(29,17),(2,23),(26,26),(9,29),(18,30)): d.line((x,y,x+1,y),fill=(138,74,18,255))
road.alpha_composite(hero,(4,6))
for n in (180,192,512): road.resize((n,n),0).convert('RGB').save(f'docs/icon-{n}.png')
raw=open('build/gen/preview.rgb','rb').read(); Image.frombytes('RGB',(300,157),raw).resize((1200,628),0).save('docs/preview.png')
json.dump(dict(name=TITLE,short_name='Gunfighters',description=TEXT,start_url='./',scope='./',display='standalone',background_color='#0e0c0c',theme_color='#0e0c0c',icons=[dict(src=f'icon-{n}.png',sizes=f'{n}x{n}',type='image/png') for n in (192,512)]),open('docs/manifest.webmanifest','w'),indent=1)
open('docs/sw.js','w').write('''// The network comes first, so a new version always arrives. Without one, the last copy still plays.
const C = 'gunfighters2', FILES = ['./', 'c64.js', 'd64.js', 'game.js', 'pilot.js', 'shell.js', 'manifest.webmanifest', 'icon-192.png',
  'original/', ...['museum.js', 'disk.js', 'game.js', 'shell.js', 'manifest.webmanifest', 'icon-192.png'].map(f => 'original/' + f)];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
''')
head=f'''<meta name="description" content="{TEXT}">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{TEXT}">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE}">
<meta property="og:image" content="{SITE}preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="628">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0e0c0c">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Gunfighters">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
<script>if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {{}});</script>
'''
s=open('build/gen/page.html',encoding='utf8').read(); assert s.count('<!--SITE-->\n')==1
s=s.replace(f'href="{SITE}original/','href="original/').replace('<!--SITE-->\n',head).replace('<title>Gunfighters II</title>',f'<title>{TITLE}</title>')
open('docs/index.html','w',encoding='utf8').write(s); print('site',sum(os.path.getsize('docs/'+f) for f in os.listdir('docs') if os.path.isfile('docs/'+f)),'bytes in docs/')
