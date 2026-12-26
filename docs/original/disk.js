/* A fresh 1541 disk with the game's two files on it, bytes and names as on the magazine's disk. Runs in the page and in Node. */
(function (root) {
'use strict';
const SPT = t => t < 18 ? 21 : t < 25 ? 19 : t < 31 ? 18 : 17;          // sectors per track
function offset(t, s) { let o = 0; for (let i = 1; i < t; i++) o += SPT(i); return (o + s) * 256; }
const pet = (s, pad) => { const b = new Uint8Array(16).fill(pad); for (let i = 0; i < s.length && i < 16; i++) b[i] = s.charCodeAt(i); return b; };
function build(files, title) {                                           // files: [[16 name bytes, contents], ...]
  const d = new Uint8Array(174848), used = {}; for (let t = 1; t <= 35; t++) used[t] = new Uint8Array(SPT(t));
  const order = []; for (let i = 17; i >= 1; i--) order.push(i); for (let i = 19; i <= 35; i++) order.push(i);
  let at = 0, s = 0; const next = () => { while (used[order[at]].every(Boolean)) { at++; s = 0; } const t = order[at], n = SPT(t); while (used[t][s]) s = (s + 1) % n; used[t][s] = 1; const r = [t, s]; s = (s + 10) % n; return r; };
  const dir = new Uint8Array(256); dir[1] = 255;
  files.forEach(([name, data], k) => {
    const chain = Array.from({ length: Math.ceil(data.length / 254) }, next);
    chain.forEach(([t, c], i) => { const b = new Uint8Array(256), part = data.subarray(i * 254, i * 254 + 254); if (i + 1 < chain.length) { b[0] = chain[i + 1][0]; b[1] = chain[i + 1][1]; } else b[1] = part.length + 1; b.set(part, 2); d.set(b, offset(t, c)); });
    const o = k * 32; dir[o + 2] = 0x82; dir[o + 3] = chain[0][0]; dir[o + 4] = chain[0][1]; dir.set(name, o + 5); dir[o + 30] = chain.length & 255; dir[o + 31] = chain.length >> 8;
  });
  used[18][0] = used[18][1] = 1; d.set(dir, offset(18, 1));
  const bam = new Uint8Array(256); bam[0] = 18; bam[1] = 1; bam[2] = 0x41;
  for (let t = 1; t <= 35; t++) { let free = 0, bits = 0; for (let c = 0; c < SPT(t); c++) if (!used[t][c]) { free++; bits |= 1 << c; } const o = t * 4; bam[o] = free; bam[o + 1] = bits & 255; bam[o + 2] = (bits >> 8) & 255; bam[o + 3] = (bits >> 16) & 255; }
  bam.fill(0xa0, 0x90, 0xab); bam.set(pet(title, 0xa0), 0x90); bam[0xa2] = 0x39; bam[0xa3] = 0x30; bam[0xa5] = 0x32; bam[0xa6] = 0x41; d.set(bam, offset(18, 0));
  return d;
}
const NAMES = [pet('GUNFIGHTERS', 0xa0), pet('GUNFIGHTERS', 0x20)];      // the loader asks for the second one, spaces and all
const api = { build: (loader, game) => build([[NAMES[0], loader], [NAMES[1], game]], 'GUNFIGHTERS'), offset }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DISK = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
