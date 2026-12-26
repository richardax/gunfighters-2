/* The room around the machine: screen, sound, joystick, and a hood to open. */
{
'use strict';
const $ = id => document.getElementById(id), L = GAME.labels, START = 16972;
const prg = Uint8Array.from(atob(GAME.prg), c => c.charCodeAt(0));
const PAL32 = new Uint32Array(C64JS.PALETTE.map(([r, g, b]) => 0xff000000 | b << 16 | g << 8 | r));

/* ---- things worth remembering between visits ---- */
const KEY = 'gunfighters2';
const mem = Object.assign({ best: null, conlev: 0, congif: 0, mute: false, pal: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };

/* ---- picture ---- */
const VW = 336, VH = 216, screen = $('screen'), sctx = screen.getContext('2d'), off = document.createElement('canvas'); off.width = VW; off.height = VH;
const octx = off.getContext('2d'), img = octx.createImageData(VW, VH), px = new Uint32Array(img.data.buffer);
let scale = 0;
const fit = () => { const s = Math.max(2, Math.min(5, Math.ceil(screen.clientWidth * (window.devicePixelRatio || 1) / VW))); if (s !== scale) { scale = s; screen.width = VW * s; screen.height = VH * s; sctx.imageSmoothingEnabled = false; } };
const sizer = new ResizeObserver(() => { fit(); blit(); }); sizer.observe(screen);
function blit() { octx.putImageData(img, 0, 0); sctx.drawImage(off, 0, 0, VW * scale, VH * scale); }
function draw() { const fb = m.fb, x0 = 24, y0 = 51 - m.VY - 8, w = m.VW; for (let y = 0, o = 0; y < VH; y++) { let i = (y0 + y) * w + x0; for (let x = 0; x < VW; x++) px[o++] = PAL32[fb[i++]]; } blit(); }

/* ---- the first thing you see: a blue screen that wants to be told RUN ---- */
const glyph = (() => { const im = new Image(); im.src = $('font8').src; return im; })();
function ready(lines, cursor) {
  px.fill(PAL32[14]); for (let y = 8; y < 208; y++) px.fill(PAL32[6], y * VW + 8, y * VW + 328); octx.putImageData(img, 0, 0);
  if (glyph.complete && glyph.naturalWidth) lines.forEach((l, r) => [...l].forEach((c, i) => { const k = c.charCodeAt(0) - 32; if (k > 0 && k < 64) octx.drawImage(glyph, (k & 15) * 8, (k >> 4) * 8, 8, 8, 8 + i * 8, 8 + r * 8, 8, 8); }));
  if (cursor) { octx.fillStyle = `rgb(${C64JS.PALETTE[14]})`; octx.fillRect(8 + cursor[1] * 8, 8 + cursor[0] * 8, 8, 8); }
  sctx.drawImage(off, 0, 0, VW * scale, VH * scale);
}
const BOOT = ['', '    **** TWIN PEAK 64 BASIC V36 ****', '', ' 64K RAM SYSTEM  38911 BASIC BYTES FREE', '', 'READY.'];
let m = null, running = false, booting = true, bootT = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
function bootFrame(t) {
  if (!booting) return; if (!bootT) bootT = t; const s = still ? 1e6 : t - bootT, cmd = 'LOAD"GUNFIGHTERS II",8,1', n = Math.max(0, Math.min(cmd.length, ((s - 500) / 60) | 0));
  const l = [...BOOT, cmd.slice(0, n)]; let cur = [6, n]; const t1 = 500 + cmd.length * 60 + 250;
  if (s > t1) { l.push('', 'SEARCHING FOR GUNFIGHTERS II'); cur = null; } if (s > t1 + 600) l.push('LOADING'); if (s > t1 + 1500) { l.push('READY.', 'RUN', '', '', '', '', '            TAP OR PRESS A KEY'); cur = [11, 3]; }
  ready(l, cur && (still || (s / 400 | 0) % 2 === 0) ? cur : null); requestAnimationFrame(bootFrame);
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
function power(poke) {
  booting = false; audioOn(); $('power').hidden = true;
  m = C64JS.C64({ ntsc: !mem.pal, sampleRate: ac ? ac.sampleRate : 44100 }); m.loadPrg(prg);
  if (mem.best) mem.best.forEach((b, i) => { m.ram[L.hisc + i] = b; }); m.ram[L.conlev] = mem.conlev; m.ram[L.congif] = mem.congif;
  if (poke) m.ram[1990] = 36;
  m.reset(START); seen = -1; next = 0; running = true; hood(); window.c64 = m;
}
let seen = -1, dead = 1;
function watch() {                                      // peek at a few variables, the way a cartridge would
  const s = m.ram[L.scene], p = m.ram[L.pS];
  if (p === 2 && dead === 1) try { navigator.vibrate?.(120); } catch (e) {} dead = p;
  if (s !== seen) { seen = s; const best = [0, 1, 2].map(i => m.ram[L.hisc + i]); if (m.frame > 60 && !auto) { mem.best = best; mem.conlev = m.ram[L.conlev]; mem.congif = m.ram[L.congif]; remember(); } }
}
let last = 0, acc = 0, avg = 16.7, skip = 0;
function tick(t) {
  requestAnimationFrame(tick); if (!m || !running) { last = t; return; }
  let dt = t - last; last = t; if (dt > 100) dt = 100; if (dt < 50) avg += (dt - avg) * .02;
  const per = 1000 / m.fps, k = Math.round(per / avg); let n = 0;
  if (k >= 1 && Math.abs(k * avg - per) < .25) { if (++skip >= k) { skip = 0; n = Math.max(1, Math.min(3, Math.round(dt / (k * avg)))); if (k > 1) n = 1; } acc = 0; }   // the display keeps time
  else { acc += dt; while (acc >= per && n < 4) { acc -= per; n++; } if (acc > per) acc = 0; }
  if (!n) return; pads(); if (auto && (held | padj[0])) self(false);
  while (n--) { m.joy2 = auto ? PILOT.fly(m, L, auto) : held | padj[0]; m.joy1 = held2 | padj[1]; m.runFrame(); pump(); }
  watch(); draw(); if (open) look(t);
}

/* ---- hands: touch, keys, gamepads. bits: up 1, down 2, left 4, right 8, fire 16 ---- */
let held = 0, held2 = 0; const padj = [0, 0], down = new Set();
const stick = $('stick'), knob = $('knob'), fire = $('fire'); let sid = null, ox = 0, oy = 0, tj = 0, tf = 0;
const merge = () => { let a = tj | tf, b = 0; for (const k of down) { a |= K1[k] || 0; b |= K2[k] || 0; } held = a; held2 = b; };
function steer(e) {
  const R = stick.clientWidth * .24; let x = e.clientX - ox, y = e.clientY - oy; const d = Math.hypot(x, y); if (d > R) { ox += x * (1 - R / d); oy += y * (1 - R / d); x *= R / d; y *= R / d; }   // the centre follows a thumb that wanders
  tj = 0; if (d > R * .32) { const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) & 7; tj = [8, 10, 2, 6, 4, 5, 1, 9][a]; } knob.style.transform = `translate(${x}px,${y}px)`; merge();
}
stick.addEventListener('pointerdown', e => { if (!running) power(); sid = e.pointerId; stick.setPointerCapture(sid); const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, far = Math.hypot(e.clientX - cx, e.clientY - cy); ox = far < r.width * .3 ? cx : e.clientX; oy = far < r.width * .3 ? cy : e.clientY; steer(e); e.preventDefault(); });
stick.addEventListener('pointermove', e => { if (e.pointerId === sid) steer(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(t, e => { if (e.pointerId === sid) { sid = null; tj = 0; knob.style.transform = ''; merge(); } });
let fid = null; fire.addEventListener('pointerdown', e => { if (!running) { power(); return; } audioOn(); fid = e.pointerId; fire.setPointerCapture(fid); tf = 16; fire.classList.add('on'); merge(); e.preventDefault(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) fire.addEventListener(t, e => { if (e.pointerId === fid) { fid = null; tf = 0; fire.classList.remove('on'); merge(); } });
for (const el of [stick, fire]) el.addEventListener('contextmenu', e => e.preventDefault());
const K1 = { ArrowUp: 1, ArrowDown: 2, ArrowLeft: 4, ArrowRight: 8, Space: 16, Enter: 16, ControlRight: 16 }, K2 = { KeyW: 1, KeyS: 2, KeyA: 4, KeyD: 8, KeyQ: 16, ShiftLeft: 16 };
addEventListener('keydown', e => { if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== 'ControlRight')) return; if (e.target.closest?.('button,a,summary,input') && (e.code === 'Space' || e.code === 'Enter') && e.target.id !== 'power') return; if (!running) { if (K1[e.code] || /^Key|^Digit/.test(e.code)) { power(); e.preventDefault(); } return; } if (K1[e.code] || K2[e.code]) { down.add(e.code); merge(); e.preventDefault(); } });
addEventListener('keyup', e => { if (down.delete(e.code)) merge(); }); addEventListener('blur', () => { down.clear(); merge(); });
function pads() { padj[0] = padj[1] = 0; let g = []; try { g = navigator.getGamepads?.() || []; } catch (e) {} let n = 0; for (const p of g) { if (!p || n > 1) continue; let j = 0; const [x = 0, y = 0] = p.axes, b = i => p.buttons[i]?.pressed; if (y < -.4 || b(12)) j |= 1; if (y > .4 || b(13)) j |= 2; if (x < -.4 || b(14)) j |= 4; if (x > .4 || b(15)) j |= 8; if (b(0) || b(1) || b(2) || b(7)) j |= 16; padj[n++] = j; } }

/* ---- the test pilot ---- */
let auto = null; function self(on) { auto = on ? {} : null; $('auto').textContent = on ? 'I\u2019ll take over' : 'Let it play itself'; }
$('auto').onclick = () => { if (!running) power(); self(!auto); };

/* ---- buttons ---- */
$('power').onclick = () => power();
$('again').onclick = () => { self(false); mem.conlev = 0; mem.congif = 0; remember(); power(); };
$('poke').onclick = () => { power(true); $('machine').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };
const label = () => { $('mute').textContent = mem.mute ? 'Sound on' : 'Sound off'; $('pal').textContent = mem.pal ? 'PAL, 50 Hz' : 'NTSC, 60 Hz'; };
$('mute').onclick = () => { mem.mute = !mem.mute; if (gain) gain.gain.value = mem.mute ? 0 : .8; remember(); label(); };
$('pal').onclick = () => { mem.pal = !mem.pal; remember(); label(); if (m) power(); };
if (document.documentElement.requestFullscreen) $('full').onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else $('machine').requestFullscreen({ navigationUI: 'hide' }).catch(() => { $('full').hidden = true; }); }; else $('full').hidden = true;
label();
document.addEventListener('visibilitychange', () => { running = !!m && !document.hidden; if (document.hidden) ac?.suspend?.(); else ac?.resume?.(); });

/* ---- under the hood ---- */
let open = false, seenAt = 0; const hr = new Uint8Array(65536), hw = new Uint8Array(65536), hx = new Uint8Array(65536), trace = new Float32Array(3 * 2048);
const map = $('map'), mctx = map.getContext('2d'), mimg = mctx.createImageData(256, 256), mp = new Uint32Array(mimg.data.buffer), sc = $('scope'), cctx = sc.getContext('2d');
function hood() { if (!m) return; if (open) { m.heat(hr, hw, hx); m.sid.setScope(trace); } else { m.heat(null, null, null); m.sid.setScope(null); } }
const peek = new IntersectionObserver(es => { open = es.some(e => e.isIntersecting); hood(); }); peek.observe($('inside'));
function graticule() {
  const W = sc.width, H = sc.height; cctx.fillStyle = '#0a1410'; cctx.fillRect(0, 0, W, H); cctx.strokeStyle = 'rgba(120,200,160,.16)'; cctx.lineWidth = 1; cctx.beginPath(); for (let i = 1; i < 10; i++) { cctx.moveTo(i * W / 10 + .5, 0); cctx.lineTo(i * W / 10 + .5, H); } for (let i = 1; i < 6; i++) { cctx.moveTo(0, i * H / 6 + .5); cctx.lineTo(W, i * H / 6 + .5); } cctx.stroke();
}
const INK = ['#f7f852', '#76e6d6', '#ff8a96'];
function look(t) {
  if (t - seenAt < 45) return; seenAt = t; const ram = m.ram;
  for (let i = 0; i < 65536; i++) { const w = hw[i], r = hr[i], x = hx[i], v = ram[i] >> 3; let R = v + (w * .95 | 0) + (x * .9 | 0), G = v + (r * .6 | 0) + (x * .85 | 0), B = v + 10 + (r * .85 | 0); mp[i] = 0xff000000 | (B > 255 ? 255 : B) << 16 | (G > 255 ? 255 : G) << 8 | (R > 255 ? 255 : R); if (w) hw[i] = w > 28 ? w - 28 : 0; if (r) hr[i] = r > 40 ? r - 40 : 0; if (x) hx[i] = x > 40 ? x - 40 : 0; }
  mctx.putImageData(mimg, 0, 0);
  graticule(); const W = sc.width, H = sc.height, h = H / 3;
  const N = 2048, pos = m.sid.scopePos(), span = 900; cctx.lineWidth = 2; cctx.lineJoin = 'round';
  for (let v = 0; v < 3; v++) { const at = i => trace[((pos + i) % N) * 3 + v]; let s = 0; for (let i = 40; i < N - span; i++) if (at(i - 1) < 0 && at(i) >= 0 && at(i + 3) > .02) { s = i; break; } cctx.strokeStyle = INK[v]; cctx.beginPath(); for (let x = 0; x <= W; x += 2) { const y = h * (v + .5) - at(s + (x / W * span | 0)) * h * .44; x ? cctx.lineTo(x, y) : cctx.moveTo(x, y); } cctx.stroke(); }
}

/* ---- a page of the listing, for old times' sake ---- */
{ const hex = (n, w) => n.toString(16).padStart(w, '0'); let out = '', a = 0x0801; for (let i = 0; i < 12; i++, a += 8) { const b = prg.subarray(2 + i * 8, 10 + i * 8); let s = (a & 255) + (a >> 8); b.forEach((x, k) => { s = (s * 2 + x + k) & 255; }); out += `${hex(a, 4)} : ${[...b].map(x => hex(x, 2)).join(' ')}  ${hex(s, 2)}\n`; } $('listing').textContent = out; const rows = Math.ceil((prg.length - 2) / 8) - 12; $('more').textContent = `${rows.toLocaleString('en-US')} more lines. At ten seconds a line, about ${Math.round(rows * 10 / 3600)} hours.`; }

/* ---- take it home ---- */
const save = (name, data) => async () => { try { await dl.save({ filename: name, data }); } catch (e) { $('saved').textContent = 'The file could not be saved here.'; } };
const link = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } };   // on a web page of its own
let dl = null; (window.claude?.use ? window.claude.use('downloads') : Promise.resolve(window.top === window ? link : null)).then(d => { if (!d) return; dl = d; $('files').hidden = false; $('d64').onclick = () => save('gunfighters2.d64', new Blob([D64.build(prg, 'GUNFIGHTERS II')], { type: 'application/octet-stream' }))(); $('prg').onclick = () => save('gunfighters2.prg', new Blob([prg], { type: 'application/octet-stream' }))(); }).catch(() => {});

{ const ram = new Uint8Array(65536); ram.set(prg.subarray(2), 0x801); for (let i = 0; i < 65536; i++) { const v = ram[i] >> 2; mp[i] = 0xff000000 | (v + 14) << 16 | v << 8 | v; } mctx.putImageData(mimg, 0, 0); graticule(); }
fit(); requestAnimationFrame(bootFrame); requestAnimationFrame(tick);
}
