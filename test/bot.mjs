// A bot that plays by peeking at RAM. Used to prove the game can be finished and to measure CPU load.
import { boot, png } from './lib.mjs';
import fs from 'node:fs';
export function labels(f = 'build/gf2.lbl') { const L = {}; for (const l of fs.readFileSync(f, 'latin1').split('\n')) { const k = l.match(/^([\w.]+)\s*=\s*(\$?)([0-9a-f]+)$/i); if (k) L[k[1]] = parseInt(k[3], k[2] ? 16 : 10); } return L; }
import { createRequire } from 'node:module'; const pilot = createRequire(import.meta.url)('../web/pilot.js');
export const think = (m, L, pl = 0, st = {}) => pilot.think(m, L, pl, st), fly = pilot.fly;
if (process.argv[1].endsWith('bot.mjs')) {
  const L = labels(), m = boot('build/gf2.prg', { ntsc: process.argv[2] !== 'pal' }), frames = +process.argv[3] || 3000, st = {};
  let idle = 0, drops = 0, lastG = 0, minIdle = 1e9, hist = [], worst = [];
  const lo = L['main'], hi = lo + 9; let deaths = 0, ps = 0, rep = 0;
  for (let f = 0; f < frames; f++) {
    m.joy2 = think(m, L, 0, st);
    const fr = m.frame; idle = 0; let last = m.clk;
    while (m.frame === fr && !m.jam) { const a = m.pc; m.step(); if (a >= lo && a < hi) idle += m.clk - last; last = m.clk; }
    m.sid.sync(m.clk); m.sid.drop();
    const g = m.ram[L.frame]; if (f > 60) { hist.push(idle); if (g === lastG) { rep++; if (rep > 1) { drops++; worst.push(f); } } else rep = 0; } lastG = g;
    const s = m.ram[L.pS]; if (s === 2 && ps === 1) deaths++; ps = s;
    if (m.jam) { console.log('JAM', m.regs()); break; }
  }
  hist.sort((a, b) => a - b); const q = p => hist[(hist.length * p) | 0];
  console.log({ drops, deaths, idleMin: hist[0], p1: q(.01), p10: q(.1), median: q(.5), lives: m.ram[L.pLives], score: [2, 1, 0].map(i => m.ram[L['pSc' + i]].toString(16).padStart(2, '0')).join(''), gifts: m.ram[L.gifts].toString(16), ncoarse: m.ram[L.ncoarse], firstDrops: worst.slice(0, 8) });
}
