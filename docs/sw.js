// The network comes first, so a new version always arrives. Without one, the last copy still plays.
const C = 'gunfighters2', FILES = ['./', 'c64.js', 'd64.js', 'game.js', 'pilot.js', 'shell.js', 'manifest.webmanifest', 'icon-192.png',
  'original/', ...['museum.js', 'disk.js', 'game.js', 'shell.js', 'manifest.webmanifest', 'icon-192.png'].map(f => 'original/' + f)];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
