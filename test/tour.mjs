// node test/tour.mjs out.png scene level t1,t2,...   (seconds into that scene, cheat on)   contact sheet
import { boot, png } from './lib.mjs'; import { labels, think } from './bot.mjs';
const [, , out, sc, lv, list, mode] = process.argv; const L = labels(), m = boot('build/gf2.prg', { ntsc: mode !== 'pal' }), st = {}, st2 = {}, at = list.split(',').map(Number); m.ram[1990] = 36;
const R = (n, i = 0) => m.ram[L[n] + i]; const W = 328, H = 208, X0 = 28, Y0 = 51 - m.VY - 4, cols = Math.min(3, at.length), rows = Math.ceil(at.length / cols), sheet = new Uint8Array(W * cols * H * rows);
let last = -1, t0 = 0, k = 0, d = 0;
for (let f = 0; f < 60000 && k < at.length && !m.jam; f++) { const s = R('scene'); if (s !== last) { last = s; t0 = f; if (s === 2 && R('level') < +lv) { m.ram[L.level] = +lv; } }
  let j = 0; if (s < 2) j = (f - t0) > 40 && (f % 40) < 5 && !(s === +sc && s === 1) ? 16 : 0; else if (s === 2) j = think(m, L, 0, st); else if (s === 3) { if (R('dst') === 3) { if (++d > 16) j = 16; } else d = 0; }
  if (f === 1) { m.ram[L.conlev] = +lv; }
  if (process.argv.includes('two')) m.joy1 = s === 2 ? (R('pS', 1) === 0 ? 16 : think(m, L, 1, st2)) : 0;
  m.joy2 = j; m.runFrame(); m.sid.drop();
  if (s === +sc && R('level') >= +lv && (f - t0) / m.fps >= at[k]) { const ox = (k % cols) * W, oy = ((k / cols) | 0) * H; for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 2; x++) sheet[(oy + y) * W * cols + ox + x] = m.fb[(Y0 + y) * m.VW + X0 + x]; k++; } }
png(out, W * cols, H * rows, sheet, 1); console.log(m.jam ? 'JAM ' + m.pc.toString(16) : 'ok', k);
