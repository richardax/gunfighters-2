// same program, same moves, two emulators: ours and VICE. node test/versus.mjs pal|ntsc cycles...
import { boot, png } from './lib.mjs'; import { labels } from './bot.mjs'; import { execSync } from 'node:child_process';
const [, , mode, ...cyc] = process.argv, L = labels('build/auto.lbl'), names = ['title', 'telegram', 'street', 'duel', 'ending'];
const COL = { pal: [0x000000, 0xffffff, 0xbd516c, 0x91f5dc, 0xb855f6, 0x77dc46, 0x3e51f0, 0xffff5c, 0xc4792d, 0x8a6700, 0xf08fa6, 0x777777, 0xa5a5a5, 0xc3ff99, 0x8898ff, 0xd5d5d5],
  ntsc: [0x000000, 0xffffff, 0xad465c, 0x7ee7d0, 0x8f5abb, 0x76bb61, 0x104ea5, 0xfff793, 0xc36043, 0x8d4300, 0xeb8499, 0x616161, 0x939393, 0xcbffb6, 0x5796ec, 0xcbcbcb] };   // what VICE paints
for (const c of cyc.map(Number)) {
  execSync(`test/vice.sh build/auto.prg build/vs_${mode}.png ${c} ${mode}`); const raw = execSync(`python3 -c "
from PIL import Image; import sys
sys.stdout.buffer.write(Image.open('build/vs_${mode}.png').convert('RGB').tobytes())"`, { maxBuffer: 1e8 });
  const m = boot('build/auto.prg', { ntsc: mode === 'ntsc' }), VH = Math.min(m.VH, 235), N = m.VW * VH, code = new Int32Array(N); for (let i = 0; i < N; i++) code[i] = raw[i * 3] << 16 | raw[i * 3 + 1] << 8 | raw[i * 3 + 2];
  const v = Uint8Array.from(code, x => { const k = COL[mode].indexOf(x); return k < 0 ? 99 : k; });
  const guess = Math.round(c / (m.CYC * m.LINES)); let best = [1e9], prev = null; const span = +process.env.SPAN || 300;
  for (let f = 1; f <= guess; f++) { m.runFrame(); m.sid.drop(); if (f < guess - span) continue;
    // VICE stops in the middle of a frame: up to some pixel its picture is already the next one
    let a = 0, b = 0; for (let x = 0; x < N; x++) if (!prev || prev[x] !== v[x]) b++; let d = b;
    for (let x = 0; x < N; x++) { if (m.fb[x] !== v[x]) a++; if (!prev || prev[x] !== v[x]) b--; if (a + b < d) d = a + b; }
    if (d < best[0]) best = [d, f, m.ram[L.scene], m.ram[L.level]]; prev = Uint8Array.from(m.fb); }
  console.log(mode, 'cycle', c, '->', names[best[2]], 'frame', best[1], 'differing pixels', best[0], 'of', N);
}
