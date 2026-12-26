// what the 1992 article describes: play, press reset, type the POKEs, SYS 16972. does the game come back, and is Hooper immortal?
import { boot, poke, run, wanderer } from './lib.mjs';
for (const cheat of [0, 1]) { const m = boot(), R = m.ram, w = wanderer(5); const play = n => { let lost = 0, L = null; for (let f = 0; f < n && !m.jam; f++) { run(m, f < 60 ? 0 : w(f)); if (f > 180) { if (L !== null && R[0x5db7] < L) lost++; L = R[0x5db7]; } } return lost; };
  const before = play(4000); R.fill(0, 2, 0x102); R.fill(0, 0x200, 0x400); R.fill(32, 0x400, 0x7e8); m.vic[0x1a] = 0; if (cheat) poke(m); m.reset(16972); for (let f = 0; f < 60; f++) run(m); const lit = m.fb.reduce((a, v) => a + (v ? 1 : 0), 0);
  console.log(cheat ? 'with the POKEs   ' : 'without the POKEs', '| lives lost before the reset', before, '| title on screen', lit > 1000, '| lives lost in 5 minutes after SYS 16972', play(15000), '| crash', m.jam); }
