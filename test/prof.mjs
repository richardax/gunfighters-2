// where do the cycles go? max/avg cycles per routine called from the main loop
import { boot } from './lib.mjs'; import { labels, think } from './bot.mjs';
const L = labels(), m = boot('build/gf2.prg', { ntsc: process.argv[2] !== 'pal' }), N = +process.argv[3] || 900, st = {};
const names = ['commit', 'flip', 'bul_draw', 'bul_erase', 'input', 'scroll', 'events', 'pl_update', 'act_update', 'bul_update', 'collide', 'vs_build', 'mx_sort', 'hud_update', 'bb_work', 'next_row', 'sound', 'irq_top', 'irq_mux', 'irq_hud1', 'irq_hud3'];
const at = new Map(names.filter(n => L[n]).map(n => [L[n], n])), stat = {}, stack = [];
for (let f = 0; f < N; f++) { m.joy2 = think(m, L, 0, st); const fr = m.frame;
  while (m.frame === fr) { const pc = m.pc, n = at.get(pc); if (n && f > 60) stack.push([n, m.regs().S, m.clk]); m.step(); const S = m.regs().S; while (stack.length && S > stack[stack.length - 1][1]) { const [k, , t] = stack.pop(); const c = m.clk - t, s = stat[k] || (stat[k] = [0, 0, 0]); s[0]++; s[1] += c; if (c > s[2]) s[2] = c; } }
  m.sid.sync(m.clk); m.sid.drop(); }
for (const n of names) if (stat[n]) console.log(n.padEnd(11), 'calls', String(stat[n][0]).padStart(5), 'avg', String((stat[n][1] / stat[n][0]) | 0).padStart(6), 'max', stat[n][2]);
