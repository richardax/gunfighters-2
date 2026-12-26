// the title screen, as a picture for people who get the link in a message
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { boot } from '../test/lib.mjs'; const { PALETTE } = createRequire(import.meta.url)('../web/c64.js');
const m = boot('build/gf2.prg', { ntsc: false }), W = 300, H = 157; for (let f = 0; f < 160; f++) { m.runFrame(); m.sid.drop(); }
const out = Buffer.alloc(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out.set(PALETTE[m.fb[(51 + y - m.VY) * m.VW + 32 + 10 + x]], (y * W + x) * 3);
fs.writeFileSync('build/gen/preview.rgb', out);
