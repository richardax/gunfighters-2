// many whole games with a mortal, continuing pilot: nothing may hang or crash. node test/soak.mjs games ntsc|pal [two]
import { boot } from './lib.mjs'; import { labels, fly, think } from './bot.mjs'; const L = labels(), N = +process.argv[2] || 5, two = process.argv.includes('two'); let ok = 0; const T = [], O = [];
for (let g = 0; g < N; g++) { const m = boot('build/gf2.prg', { ntsc: process.argv[3] !== 'pal' }), st = { hurry: 60 }, s2 = {}; let end = 0, last = -1, since = 0, overs = 0, f = 0;
  for (; f < 150000 && !m.jam; f++) { const s = m.ram[L.scene]; if (s !== last) { if (last === 1 && s === 0) overs++; last = s; since = f; } if (s === 4) { end = 1; break; } if (f - since > 9000) { console.log('STUCK in scene', s, 'level', m.ram[L.level], 'ncoarse', m.ram[L.ncoarse], 'pc', m.pc.toString(16)); break; }
    m.joy2 = fly(m, L, st); m.joy1 = two && s === 2 ? (m.ram[L.pS + 1] === 0 ? 16 : think(m, L, 1, s2)) : 0; m.runFrame(); m.sid.drop(); }
  if (m.jam) console.log('JAM', m.regs()); ok += end; T.push(Math.round(f / m.fps)); O.push(overs); }
console.log(process.argv[3] || 'ntsc', two ? 'two players' : 'one player', `${ok} of ${N} games reached the ending, seconds: ${T.join(' ')}, continues used: ${O.join(' ')}`);
