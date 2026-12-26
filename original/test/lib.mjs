// headless helpers for the 1990 game
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { png } from '../../test/lib.mjs'; const require = createRequire(import.meta.url), here = p => new URL('../' + p, import.meta.url);
export const { C64 } = require('../../web/c64.js'), DISK = require('../web/disk.js'), loader = fs.readFileSync(here('files/loader.prg')), game = fs.readFileSync(here('files/game.prg')); export { png };
// memory as the game's own loader leaves it: itself at $032c, the rest from $0900 up
export function image() { const r = new Uint8Array(65536); r.set(loader.subarray(2), 0x032c); r.set(game.subarray(2), 0x0900); return r; }
export function boot(opt = {}) { const m = C64({ ntsc: false, sampleRate: 22050, onJam: (op, pc) => console.log('JAM', op.toString(16), 'at', pc.toString(16)), ...opt }); m.ram.set(image()); m.ram.set([0x78, 0xa9, 0x35, 0x85, 0x01, 0xa9, 0x00, 0x4c, 0x48, 0x40], 0x200); m.reset(0x200); return m; }
export const poke = m => { m.ram[19211] = 16; m.ram[19994] = 16; };
export const run = (m, j2 = 0, j1 = 0) => { m.joy2 = j2; m.joy1 = j1; m.runFrame(); m.sid.drop(); };
// somebody who wanders about and shoots without looking
export function wanderer(seed) { const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let d = 1; return f => { if (f % 25 === 0) { const r = rnd(); d = r < .35 ? 1 : r < .55 ? 4 : r < .75 ? 8 : r < .85 ? 2 : r < .92 ? 5 : 9; } return d | (f % 10 < 5 ? 16 : 0); }; }
export const score = (m, p = 0) => [...m.ram.subarray(0x5ea3 + p * 6, 0x5ea9 + p * 6)].reduce((a, d) => a * 10 + (d & 15), 0);
