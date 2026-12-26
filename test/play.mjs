// Plays the whole thing, title to ending. node test/play.mjs [ntsc|pal] [seconds] [cheat] [react frames]
import { boot, png } from './lib.mjs'; import { labels, think } from './bot.mjs';
const mode = process.argv[2] || 'ntsc', secs = +process.argv[3] || 900, cheat = process.argv[4] === 'cheat', react = +process.argv[5] || 16;
const L = labels(), m = boot('build/gf2.prg', { ntsc: mode !== 'pal' }), st = {}; if (cheat) m.ram[1990] = 36;
const R = (n, i = 0) => m.ram[L[n] + i], sc = ['title', 'telegram', 'street', 'duel', 'ending']; let last = -1, ps = 1, deaths = 0, drawAt = 0, seenEnding = false, t0 = 0, mx = 0;
const fps = m.fps; const log = (...a) => console.log((m.frame / fps).toFixed(1).padStart(6) + 's', ...a);
for (let f = 0; f < secs * fps && !m.jam; f++) {
  const s = R('scene'); let j = 0;
  if (s !== last) { log(sc[s], 'level', R('level') + 1, 'lives', R('pLives'), 'score', [2, 1, 0].map(i => R('pSc' + i).toString(16).padStart(2, '0')).join(''), 'gifts', R('gifts').toString(16), deaths ? 'deaths so far ' + deaths : ''); if (seenEnding && s === 0) break; last = s; t0 = f; ps = 1; }
  if (s === 0 || s === 1) j = (f - t0) > 100 && (f % 60) < 5 ? 16 : 0;
  else if (s === 2) { j = think(m, L, 0, st); const p = R('pS'); if (p === 2 && ps === 1) deaths++; ps = p; }
  else if (s === 3) { if (R('dst') === 3) { if (++drawAt > react) j = 16; } else drawAt = 0; }
  else seenEnding = true;
  m.joy2 = j; m.runFrame(); m.sid.drop();
}
log(m.jam ? 'JAM at ' + m.pc.toString(16) : seenEnding ? 'finished' : 'time is up', 'deaths', deaths, 'ncoarse', R('ncoarse'));
