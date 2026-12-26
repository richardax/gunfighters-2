/* The room around the machine: screen, sound, joystick, POKEs, and his road on the wall. */
{
'use strict';
const $ = id => document.getElementById(id), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const loader = bytes(GAME.loader), game = bytes(GAME.game), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
// what the game's own loader leaves behind: itself at $032c, and everything else from $0900 to the top of memory
const image = new Uint8Array(65536); image.set(loader.subarray(2), 0x032c); image.set(game.subarray(2), 0x0900);
const museum = Museum(image, C64JS.PALETTE, GAME.people), INK = museum.INK;

/* ---- things worth remembering between visits ---- */
const KEY = 'gunfighters1990', mem = Object.assign({ best: 0, mute: false, auto: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };

/* ---- picture: 336 pixels wide, from raster line 49 down to the score, which he put in the lower border ---- */
const VW = 336, VH = 237, TOP = 49, screen = $('screen'), sctx = screen.getContext('2d'), off = document.createElement('canvas'); off.width = VW; off.height = VH;
const octx = off.getContext('2d'), img = octx.createImageData(VW, VH), px = new Uint32Array(img.data.buffer);
let scale = 0;
const fit = () => { const s = Math.max(2, Math.min(5, Math.ceil(screen.clientWidth * (window.devicePixelRatio || 1) / VW))); if (s !== scale) { scale = s; screen.width = VW * s; screen.height = VH * s; sctx.imageSmoothingEnabled = false; } };
new ResizeObserver(() => { fit(); blit(); }).observe(screen);
function blit() { octx.putImageData(img, 0, 0); sctx.drawImage(off, 0, 0, VW * scale, VH * scale); }
function draw() { const fb = m.fb, w = m.VW; for (let y = 0, o = 0; y < VH; y++) { let i = (TOP - m.VY + y) * w + 24; for (let x = 0; x < VW; x++) px[o++] = INK[fb[i++]]; } blit(); }

/* ---- blue screens: one to load the game, a small one for the POKEs ---- */
const glyph = $('font8');
function type(ctx, lines, x0, y0, cursor) {
  if (glyph.complete && glyph.naturalWidth) lines.forEach((l, r) => [...l].forEach((c, i) => { const k = c.charCodeAt(0) - 32; if (k > 0 && k < 64) ctx.drawImage(glyph, (k & 15) * 8, (k >> 4) * 8, 8, 8, x0 + i * 8, y0 + r * 10, 8, 8); }));
  if (cursor) { ctx.fillStyle = `rgb(${C64JS.PALETTE[14]})`; ctx.fillRect(x0 + cursor[1] * 8, y0 + cursor[0] * 10, 8, 8); }
}
let m = null, awake = true, booting = true, bootT = 0;
const BOOT = ['', '    **** RICKARD\'S C64, 1990 ****', '', ' 64K RAM SYSTEM  38911 BASIC BYTES FREE', '', 'READY.'];
function bootFrame(t) {
  if (!booting) return; if (!bootT) bootT = t; const s = still ? 1e6 : t - bootT, cmd = 'LOAD"GUNFIGHTERS",8,1', n = Math.max(0, Math.min(cmd.length, ((s - 500) / 60) | 0));
  const l = [...BOOT, cmd.slice(0, n)]; let cur = [6, n]; const t1 = 500 + cmd.length * 60 + 250;
  if (s > t1) { l.push('', 'SEARCHING FOR GUNFIGHTERS'); cur = null; } if (s > t1 + 600) l.push('LOADING'); if (s > t1 + 1300) { l.push('', '', '', '            TAP OR PRESS A KEY'); cur = null; }
  px.fill(INK[14]); for (let y = 18; y < 218; y++) px.fill(INK[6], y * VW + 8, y * VW + 328); octx.putImageData(img, 0, 0);
  type(octx, l, 8, 18, cur && (still || (s / 400 | 0) % 2 === 0) ? cur : null); sctx.drawImage(off, 0, 0, VW * scale, VH * scale); requestAnimationFrame(bootFrame);
}

/* ---- sound: hand the chip's samples to the browser in small slices ---- */
let ac = null, gain = null, next = 0, queue = [], queued = 0;
function audioOn() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); gain = ac.createGain(); gain.gain.value = mem.mute ? 0 : .8; gain.connect(ac.destination); } catch (e) { ac = null; } }
function pump() {
  const s = m.sid.take(); if (!ac || ac.state !== 'running') return;
  queue.push(Float32Array.from(s)); queued += s.length; if (queued < 1400) return;
  const b = ac.createBuffer(1, queued, ac.sampleRate), d = b.getChannelData(0); let o = 0; for (const q of queue) { d.set(q, o); o += q.length; } queue = []; queued = 0;
  const now = ac.currentTime, ahead = next - now; if (ahead < .005) next = now + .05; else if (ahead > .22) return;
  const n = ac.createBufferSource(); n.buffer = b; n.playbackRate.value = ahead > .12 ? 1.006 : ahead < .04 ? .994 : 1; n.connect(gain); n.start(next); next += b.duration / n.playbackRate.value;
}

/* ---- the machine ---- */
let immortal = false, spoiled = false, lives = 0;
const START = [0x78, 0xa9, 0x35, 0x85, 0x01, 0xa9, 0x00, 0x4c, 0x48, 0x40];   // SEI, RAM everywhere but the chips, and JMP $4048: how the loader ends
function power() {
  booting = false; audioOn(); $('power').hidden = true; next = 0;
  m = C64JS.C64({ ntsc: false, sampleRate: ac ? ac.sampleRate : 44100 }); m.ram.set(image); m.ram.set(START, 0x200); poke(); m.reset(0x200); lives = 0; spoiled = true; window.c64 = m;   // until a new game sets the score to 0, the score in memory is the old one
}
function poke() { if (m) { m.ram[19211] = immortal ? 16 : 240; m.ram[19994] = immortal ? 16 : 240; } }
function watch() {                                      // read the score and the lives the way a cartridge would
  const r = m.ram, l = r[0x5db7]; if (l < lives && !immortal) try { navigator.vibrate?.(120); } catch (e) {} lives = l;
  if (immortal) spoiled = true; let hi = 0; for (const p of [0, 6]) { let v = 0; for (let i = 0; i < 6; i++) { v = v * 10 + (r[0x5ea3 + p + i] & 15); } if (v > hi) hi = v; }
  if (!hi) spoiled = immortal; else if (!spoiled && hi > mem.best) { mem.best = hi; best(); clearTimeout(watch.t); watch.t = setTimeout(remember, 1500); }
}
const num = n => n.toLocaleString('en-US'), OLD = museum.ended.score;
const best = () => { $('best').textContent = !mem.best ? `Score to beat: ${num(OLD)}, left in the file` : mem.best > OLD ? `Best here: ${num(mem.best)}. The ${num(OLD)} left in the file is beaten` : `Best here: ${num(mem.best)}. To beat: ${num(OLD)}, left in the file`; };
let last = 0, acc = 0;
function tick(t) {
  requestAnimationFrame(tick); let dt = t - last; last = t; if (!m || !awake || lane.open) return;
  if (dt > 100) dt = 100; acc += dt; const per = 1000 / m.fps; let n = 0; while (acc >= per && n < 4) { acc -= per; n++; } if (acc > per) acc = 0; if (!n) return; pads();
  while (n--) { const pulse = mem.auto && (m.frame & 7) > 3 ? ~16 : ~0; m.joy2 = (held | padj[0]) & pulse; m.joy1 = (held2 | padj[1]) & pulse; m.runFrame(); pump(); }
  watch(); draw();
}

/* ---- hands: touch, keys, gamepads. bits: up 1, down 2, left 4, right 8, fire 16 ---- */
let held = 0, held2 = 0; const padj = [0, 0], down = new Set();
const stick = $('stick'), knob = $('knob'), fire = $('fire'); let sid = null, ox = 0, oy = 0, tj = 0, tf = 0;
const merge = () => { let a = tj | tf, b = 0; for (const k of down) { a |= K1[k] || 0; b |= K2[k] || 0; } held = a; held2 = b; };
function steer(e) {
  const R = stick.clientWidth * .24; let x = e.clientX - ox, y = e.clientY - oy; const d = Math.hypot(x, y); if (d > R) { ox += x * (1 - R / d); oy += y * (1 - R / d); x *= R / d; y *= R / d; }   // the centre follows a thumb that wanders
  tj = 0; if (d > R * .32) { const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) & 7; tj = [8, 10, 2, 6, 4, 5, 1, 9][a]; } knob.style.transform = `translate(${x}px,${y}px)`; merge();
}
stick.addEventListener('pointerdown', e => { if (!m) power(); audioOn(); sid = e.pointerId; stick.setPointerCapture(sid); const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, far = Math.hypot(e.clientX - cx, e.clientY - cy); ox = far < r.width * .3 ? cx : e.clientX; oy = far < r.width * .3 ? cy : e.clientY; steer(e); e.preventDefault(); });
stick.addEventListener('pointermove', e => { if (e.pointerId === sid) steer(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(t, e => { if (e.pointerId === sid) { sid = null; tj = 0; knob.style.transform = ''; merge(); } });
let fid = null; fire.addEventListener('pointerdown', e => { if (!m) { power(); return; } audioOn(); fid = e.pointerId; fire.setPointerCapture(fid); tf = 16; fire.classList.add('on'); merge(); e.preventDefault(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) fire.addEventListener(t, e => { if (e.pointerId === fid) { fid = null; tf = 0; fire.classList.remove('on'); merge(); } });
for (const el of [stick, fire]) el.addEventListener('contextmenu', e => e.preventDefault());
const K1 = { ArrowUp: 1, ArrowDown: 2, ArrowLeft: 4, ArrowRight: 8, Space: 16, Enter: 16, ControlRight: 16 }, K2 = { KeyW: 1, KeyS: 2, KeyA: 4, KeyD: 8, KeyQ: 16, ShiftLeft: 16 };
addEventListener('keydown', e => { if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== 'ControlRight') || lane.open) return; if (e.target.closest?.('button,a') && (e.code === 'Space' || e.code === 'Enter') && e.target.id !== 'power') return; if (!m) { if (K1[e.code] || /^Key|^Digit/.test(e.code)) { power(); e.preventDefault(); } return; } if (awake && (K1[e.code] || K2[e.code])) { down.add(e.code); merge(); e.preventDefault(); } });
addEventListener('keyup', e => { if (down.delete(e.code)) merge(); }); addEventListener('blur', () => { down.clear(); merge(); });
function pads() { padj[0] = padj[1] = 0; let g = []; try { g = navigator.getGamepads?.() || []; } catch (e) {} let n = 0; for (const p of g) { if (!p || n > 1) continue; let j = 0; const [x = 0, y = 0] = p.axes, b = i => p.buttons[i]?.pressed; if (y < -.4 || b(12)) j |= 1; if (y > .4 || b(13)) j |= 2; if (x < -.4 || b(14)) j |= 4; if (x > .4 || b(15)) j |= 8; if (b(0) || b(1) || b(2) || b(7)) j |= 16; padj[n++] = j; } }

/* ---- buttons ---- */
const label = () => {
  $('mute').textContent = mem.mute ? 'Sound on' : 'Sound off'; $('auto').textContent = mem.auto ? 'Autofire: on' : 'Autofire: off'; $('auto').setAttribute('aria-pressed', mem.auto);
  $('immortal').textContent = immortal ? 'Immortal: on' : 'Immortal: off'; $('immortal').setAttribute('aria-pressed', immortal); $('basic').setAttribute('aria-label', immortal ? 'Take the POKEs back: mortal again' : 'Type the POKEs into the running game: immortal'); crt();
};
function cheat() { immortal = !immortal; poke(); label(); }
$('power').onclick = power; $('again').onclick = power; $('immortal').onclick = cheat;
$('basic').onclick = () => { cheat(); if (immortal) setTimeout(() => { if (!m) power(); $('machine').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); }, still ? 0 : 900); };
$('mute').onclick = () => { mem.mute = !mem.mute; if (gain) gain.gain.value = mem.mute ? 0 : .8; remember(); label(); };
$('auto').onclick = () => { mem.auto = !mem.auto; remember(); label(); };
if (document.documentElement.requestFullscreen) $('full').onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else $('machine').requestFullscreen({ navigationUI: 'hide' }).catch(() => { $('full').hidden = true; }); }; else $('full').hidden = true;
function crt() {                                        // the small blue screen shows what has been typed
  const c = $('crt'), x = c.getContext('2d'); x.fillStyle = `rgb(${C64JS.PALETTE[6]})`; x.fillRect(0, 0, c.width, c.height);
  type(x, immortal ? ['READY.', 'POKE 19211,16', 'READY.', 'POKE 19994,16', '', 'NOTHING CAN HURT YOU NOW.', 'TAP TO TAKE THEM BACK.'] : ['READY.', 'POKE 19211,16', 'READY.', 'POKE 19994,16', '', 'TAP TO TYPE THEM IN.'], 8, 14, null);
}
let shown = true, front = !document.hidden; function wake() { awake = shown && front; if (!awake) { down.clear(); merge(); } if (ac) awake ? ac.resume?.() : ac.suspend?.(); }
document.addEventListener('visibilitychange', () => { front = !document.hidden; wake(); });
new IntersectionObserver(es => { shown = es[es.length - 1].isIntersecting; wake(); }, { threshold: .15 }).observe($('screen'));   // scrolled away: the game waits

/* ---- lettering in his font, with the colour bars of his title screen ---- */
const signs = [...document.querySelectorAll('[data-sign]')].map(el => {
  const s = el.dataset.sign, w = museum.width(s), c = document.createElement('canvas'), t = document.createElement('span'); t.className = 'sr'; t.textContent = el.textContent; c.width = w; c.height = 8; c.className = 'sign'; c.setAttribute('aria-hidden', 'true'); el.textContent = ''; el.append(c, t);
  const size = () => { const z = Math.max(1, Math.min(el.tagName === 'H1' ? 6 : 3, Math.floor(el.clientWidth / w))); c.style.width = w * z + 'px'; }; size(); addEventListener('resize', size);
  const g = c.getContext('2d'), im = g.createImageData(w, 8), p = new Uint32Array(im.data.buffer), plain = !!el.closest('.poke');
  const paint = k => { p.fill(0); museum.text(p, w, 8, s, 0, 0, y => plain ? INK[1] : museum.bars[((y >> 1) + k + 1) & 7] === INK[0] ? INK[5] : museum.bars[((y >> 1) + k + 1) & 7]); g.putImageData(im, 0, 0); }; paint(2); return { el, paint };
});
{ let k = 2, t0 = 0, on = false; const h = signs[0]; if (!still) { new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; }).observe(h.el); setInterval(() => { if (on && front && !lane.open) h.paint(k = (k + 1) & 7); }, 120); } }

/* ---- his fence, and the men behind it ---- */
{
  const c = $('fence'), g = c.getContext('2d'), POP = [30, 29, 28, 27, 25, 25, 25, 25, 25, 27, 28, 29, 30]; let W = 0, im, p, base, men = [], on = false, step = 0;
  const size = () => { const w = Math.ceil(c.clientWidth / 2); if (w === W || !w) return; W = c.width = w; c.height = 40; im = g.createImageData(W, 40); p = new Uint32Array(im.data.buffer); base = new Uint32Array(W * 40); for (let x = 0; x < W; x += 40) { const t = museum.tile(0x21); for (let y = 0; y < 40; y++) for (let i = 0; i < 40 && x + i < W; i++) base[y * W + x + i] = t[y * 40 + i]; } men = []; for (let x = 26; x < W - 30; x += 74) men.push([x + (x * 7 % 23), (x * 5) % 40]); paint(); };
  const paint = () => { p.set(base); for (const [x, d] of men) { const n = POP[Math.min(12, Math.max(0, ((step + d) % 44) - 16))]; if (n !== 30) museum.sprite(p, W, 40, n, 10, x, -1); } g.putImageData(im, 0, 0); };
  new ResizeObserver(size).observe(c); size(); if (still) { step = 24; paint(); } else { new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; }).observe(c); setInterval(() => { if (on && front && !lane.open) { step++; paint(); } }, 110); }
}

/* ---- the whole road ---- */
const lane = $('lane'), poster = $('poster'), SHOW = [[0, 46, 'LEVEL 1', 'TWIN PEAK CITY'], [46, 95, 'LEVEL 2', 'DOUBLE PEAK CITY'], [95, 134, 'LEVEL 3', ''], [134, 173, '', ''], [173, 219, 'LEVEL 4', '']], EDGE = 24, GAP = 16, HEAD = 112, TALL = 49 * 40 + 40, ended = museum.ended;
function tag(p, W, H, x, y) { const s = 'THE LAST GAME ' + ended.score, w = museum.width(s) + 8; for (let j = -12; j < 0; j++) p.fill(INK[7], (y + j) * W + x, (y + j) * W + x + w); museum.text(p, W, H, s, x + 4, y - 9, () => INK[0], 1); }
{
  const W = EDGE * 2 + SHOW.length * 320 + (SHOW.length - 1) * GAP, H = HEAD + TALL + EDGE; poster.width = W; poster.height = H; const g = poster.getContext('2d'), im = g.createImageData(W, H), p = new Uint32Array(im.data.buffer); p.fill(INK[0]);
  museum.text(p, W, H, 'GUNFIGHTERS', EDGE, 24, y => museum.bars[((y >> 1) + 3) & 7], 7); const by = 'BY RICKARD AXELSSON 1990'; museum.text(p, W, H, by, W - EDGE - museum.width(by) * 3, 52, () => INK[14], 3);
  SHOW.forEach(([lo, hi, a, b], k) => { const x = EDGE + k * (320 + GAP), y = HEAD + TALL - (hi - lo) * 40; museum.road(p, W, H, lo, hi, x, y); if (a) museum.text(p, W, H, a, x, y - 26, () => INK[7], 2); if (b) museum.text(p, W, H, b, x + 320 - museum.width(b), y - 18, () => INK[14], 1); });
  museum.sprite(p, W, H, 0, 14, EDGE + 113, HEAD + TALL - 51);
  { const x = EDGE + 2 * (320 + GAP); for (let y = HEAD - 26; y < HEAD + 366; y++) p.fill(INK[9], y * W + x, y * W + x + 656); }
  museum.drawn.forEach(([n, c], i) => { const x = EDGE + 2 * (320 + GAP) + (i % 12) * 54 + 7, y = HEAD - 21 + (i / 12 | 0) * 43; museum.sprite(p, W, H, n, c === 0 ? 11 : c, x, y, 0, W, 2); });   // the free corner: everything he drew
  { const k = SHOW.findIndex(([lo, hi]) => ended.up <= hi * 40 && ended.up > lo * 40), x = EDGE + k * (320 + GAP); y = HEAD + TALL - (ended.up - SHOW[k][0] * 40); museum.frame(p, W, H, x, y, 320, ended.tall, 6, INK[7]); tag(p, W, H, x, y); }
  g.putImageData(im, 0, 0);
}
let tall = null; function walk(up) {                       // up: how far along the road, 0 at the start, 1 at the end
  if (!tall) { tall = document.createElement('canvas'); tall.width = 320; tall.height = museum.ROWS * 40; const g = tall.getContext('2d'), im = g.createImageData(320, tall.height), p = new Uint32Array(im.data.buffer); museum.road(p, 320, tall.height, 0, museum.ROWS, 0, 0); museum.sprite(p, 320, tall.height, 0, 14, 113, tall.height - 51); museum.frame(p, 320, tall.height, 0, tall.height - ended.up, 320, ended.tall, 2, INK[7]); tag(p, 320, tall.height, 0, tall.height - ended.up); g.putImageData(im, 0, 0); tall.setAttribute('role', 'img'); tall.setAttribute('aria-label', 'The road at full size. The game starts at the bottom.'); $('walk').append(tall); }
  wake(); if (ac) ac.suspend?.(); lane.showModal(); const w = $('walk'); w.scrollTop = (1 - up) * tall.clientHeight - w.clientHeight * (up ? .5 : 0); w.focus({ preventScroll: true });
}
$('stroll').onclick = () => walk(0); $('where').onclick = () => walk((ended.up - ended.tall / 2) / (museum.ROWS * 40));
{ const c = $('saving'), g = c.getContext('2d'), im = g.createImageData(c.width, c.height); museum.cells(new Uint32Array(im.data.buffer), c.width, 17, 21, 0, 30, INK[1]); g.putImageData(im, 0, 0); }   // rows 17 to 20 of the screen in the file
$('points').textContent = num(OLD); $('shut').onclick = () => lane.close(); lane.addEventListener('close', wake);
$('open').onclick = e => { const r = poster.getBoundingClientRect(); if (!e.clientX && !e.clientY) { walk(0); return; } const x = (e.clientX - r.left) / r.width * poster.width, y = (e.clientY - r.top) / r.height * poster.height, k = Math.max(0, Math.min(SHOW.length - 1, Math.floor((x - EDGE + GAP / 2) / (320 + GAP)))), row = SHOW[k][0] + (HEAD + TALL - y) / 40; walk(Math.max(0, Math.min(1, Math.min(row, SHOW[k][1]) / museum.ROWS))); };

/* ---- take it home ---- */
const link = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } };   // on a web page of its own
(window.claude?.use ? window.claude.use('downloads') : Promise.resolve(window.top === window ? link : null)).then(dl => {
  if (!dl) return; const save = async (filename, data) => { try { await dl.save({ filename, data }); } catch (e) { $('saved').textContent = 'The file could not be saved here.'; } };
  $('d64').hidden = $('keep').hidden = false; $('d64').onclick = () => save('gunfighters-1990.d64', new Blob([DISK.build(loader, game)], { type: 'application/octet-stream' }));
  $('keep').onclick = () => { const c = document.createElement('canvas'), z = 2; c.width = poster.width * z; c.height = poster.height * z; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(poster, 0, 0, c.width, c.height); c.toBlob(b => b && save('gunfighters-road-1990.png', b), 'image/png'); };
}).catch(() => {});

best(); fit(); if (glyph.complete) label(); else glyph.onload = label; label(); requestAnimationFrame(bootFrame); requestAnimationFrame(tick);
}
