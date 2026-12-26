// node test/shots.mjs out.png f1,f2,...  bot-driven contact sheet (3 columns)
import { boot, png } from './lib.mjs'; import { labels, think } from './bot.mjs';
const L = labels(), at = process.argv[3].split(',').map(Number), m = boot('build/gf2.prg', { ntsc: process.argv[4] !== 'pal' }), st = {}, st2 = {};
const pokes = (process.argv[5] || '').split(',').filter(Boolean).map(s => s.split('=')); const two = process.argv.includes('two');
const W = 328, H = 204, X0 = 28, Y0 = 51 - m.VY - 2, cols = 3, rows = Math.ceil(at.length / cols), sheet = new Uint8Array(W * cols * H * rows); let k = 0;
for (let f = 1; f <= at[at.length - 1] && !m.jam; f++) { if (f === 3) for (const [n, v] of pokes) m.ram[L[n] ?? +n] = +v; m.joy2 = think(m, L, 0, st); if (two) m.joy1 = f < 100 ? 16 : think(m, L, 1, st2); m.runFrame(); m.sid.drop();
  if (at[k] === f) { const ox = (k % cols) * W, oy = ((k / cols) | 0) * H; for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 2; x++) sheet[(oy + y) * W * cols + ox + x] = m.fb[(Y0 + y) * m.VW + X0 + x]; k++; } }
png(process.argv[2], W * cols, H * rows, sheet, 1); if (m.jam) console.log('JAM');
