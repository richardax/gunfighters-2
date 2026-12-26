// average deaths per street over a few bot games (immortal, so every street is seen to the end)
import { boot } from './lib.mjs'; import { labels, think } from './bot.mjs';
const L = labels(), N = +process.argv[2] || 3, D = [[], [], []], G = [[], [], []], T = [[], [], []];
for (let g = 0; g < N; g++) { const m = boot('build/gf2.prg', { ntsc: process.argv[3] !== 'pal' }), st = {}; const R = (n, i = 0) => m.ram[L[n] + i]; let last = -1, t0 = 0, d = 0, ps = 1, da = 0, g0 = 0;
  for (let f = 0; f < 40000 && !m.jam; f++) { const s = R('scene'); if (s !== last) { if (last === 2) { const l = R('level'); D[l].push(d); T[l].push(((f - t0) / m.fps) | 0); G[l].push(parseInt(R('gifts').toString(16)) - g0); } if (s === 4) break; if (s === 2) g0 = parseInt(R('gifts').toString(16)); last = s; t0 = f; d = 0; ps = 1; }
    if (s === 2) m.ram[L.pLives] = 5; let j = 0; if (s < 2) j = (f - t0) > 60 && (f % 50) < 5 ? 16 : 0; else if (s === 2) { j = think(m, L, 0, st); const p = R('pS'); if (p === 2 && ps === 1) d++; ps = p; } else if (s === 3) { if (R('dst') === 3) { if (++da > 14 + g % 10) j = 16; } else da = 0; }
    m.joy2 = j; m.runFrame(); m.sid.drop(); }
  if (m.jam) console.log('JAM', m.regs()); }
for (let l = 0; l < 3; l++) console.log(`street ${l + 1}: deaths ${D[l].join(' ')}   presents ${G[l].join(' ')}   seconds ${T[l].join(' ')}`);
