// node test/title.mjs out.png frames joyscript mode pokes   scripted run, contact sheet of the full visible window
import { boot, png } from './lib.mjs'; import { labels } from './bot.mjs';
const [, , out, list, script, mode, pk] = process.argv; const L = labels(), at = list.split(',').map(Number), m = boot('build/gf2.prg', { ntsc: mode !== 'pal' });
const js = (script || '').split(' ').filter(s => s.includes(':')).map(s => { const [a, b, v] = s.split(':'); return [+a, +b, [...v].reduce((o, c) => o | ({ u: 1, d: 2, l: 4, r: 8, f: 16 })[c], 0)]; });
const pokes = (pk || '').split(',').filter(Boolean).map(s => { const [f, n, v] = s.split(':'); return [+f, L[n] ?? +n, +v]; });
const W = 328, H = 208, X0 = 28, Y0 = 51 - m.VY - 4, cols = Math.min(3, at.length), rows = Math.ceil(at.length / cols), sheet = new Uint8Array(W * cols * H * rows); let k = 0;
for (let f = 1; f <= at[at.length - 1] && !m.jam; f++) { for (const [pf, a, v] of pokes) if (pf === f) m.ram[a] = v; let j = 0; for (const [a, b, v] of js) if (f >= a && f <= b) j |= v; m.joy2 = j; m.runFrame(); m.sid.drop();
  while (at[k] === f) { const ox = (k % cols) * W, oy = ((k / cols) | 0) * H; for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 2; x++) sheet[(oy + y) * W * cols + ox + x] = m.fb[(Y0 + y) * m.VW + X0 + x]; k++; } }
png(out, W * cols, H * rows, sheet, 1); console.log(m.jam ? 'JAM ' + m.pc.toString(16) : 'ok', 'pc', m.pc.toString(16));
