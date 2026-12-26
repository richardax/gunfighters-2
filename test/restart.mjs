// play a while, press RESET the way the KERNAL does it, type SYS 16972 (with and without the POKE): must come up clean
import { boot, png } from './lib.mjs'; import { labels, fly } from './bot.mjs'; const L = labels();
const title = m => { for (let f = 0; f < 400; f++) { m.joy2 = 0; m.runFrame(); m.sid.drop(); } return Uint8Array.from(m.fb); };
const a = boot('build/gf2.prg', { ntsc: true }), ref = title(a);
for (const poke of [0, 36]) { const m = boot('build/gf2.prg', { ntsc: true }), st = { hurry: 60 }; for (let f = 0; f < 3000; f++) { m.joy2 = fly(m, L, st); m.runFrame(); m.sid.drop(); }
  const s0 = m.ram[L.scene]; m.ram.fill(0, 2, 0x102); m.ram.fill(0, 0x200, 0x400); m.ram.fill(32, 0x400, 0x7e8); if (poke) m.ram[1990] = poke; m.vic[0x1a] = 0; m.reset(16972); const t = title(m); let d = 0; for (let i = 0; i < t.length; i++) if (t[i] !== ref[i]) d++;
  console.log('was in scene', s0, '-> restarted, scene', m.ram[L.scene], 'cheat', m.ram[L.cheat], 'jam', m.jam, 'pixels unlike a fresh title', d, '(snow and scroll phase)'); if (poke) png('build/restart.png', m.VW, m.VH, m.fb); }
