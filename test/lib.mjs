// headless helpers: run a PRG in our C64, write PNGs, talk to VICE for a second opinion
import { createRequire } from 'node:module';
import fs from 'node:fs';
import zlib from 'node:zlib';
const require = createRequire(import.meta.url);
export const { C64, PALETTE } = require('../web/c64.js');

export function png(path, w, h, idx, scale = 1, pal = PALETTE) {
  const W = w * scale, H = h * scale, raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { let o = y * (W * 3 + 1); raw[o++] = 0; const sy = (y / scale) | 0;
    for (let x = 0; x < W; x++) { const c = pal[idx[sy * w + ((x / scale) | 0)]]; raw[o++] = c[0]; raw[o++] = c[1]; raw[o++] = c[2]; } }
  const crcT = png.t || (png.t = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }));
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
export function boot(prgPath, opt = {}) {
  const m = C64(opt); const b = fs.readFileSync(prgPath);
  const org = m.loadPrg(b); m.reset(opt.start || sysAddr(b)); return m;
}
export function sysAddr(b) {              // read the SYS number out of the BASIC stub
  let i = 2; while (i < 40 && b[i] !== 0x9e) i++; i++; let s = '';
  while (b[i] === 0x20) i++; while (b[i] >= 48 && b[i] < 58) s += String.fromCharCode(b[i++]); return +s;
}
