/* Build a 1541 disk image around one program. Runs in the page and in Node. */
(function (root) {
'use strict';
const SPT = t => t < 18 ? 21 : t < 25 ? 19 : t < 31 ? 18 : 17;          // sectors per track
function offset(t, s) { let o = 0; for (let i = 1; i < t; i++) o += SPT(i); return (o + s) * 256; }
// A Christmas tree out of directory entries. LIST it with LOAD"$",8
const T = { '/': 0xce, '\\': 0xcd, 'o': 0xd1, 'O': 0xd7, 'v': 0xd3, '-': 0xc0, '|': 0xdd, '*': 0x2a, ' ': 0x20, '_': 0xa4 };
const TREE = ['       *        ', '      /\\        ', '     /o \\       ', '    /  O \\      ', '   / v  o \\     ', '  /o   O  v\\    ', '  ----------    ', '      ||        '];
const pet = s => { const b = new Uint8Array(16).fill(0xa0); for (let i = 0; i < s.length && i < 16; i++) b[i] = s.charCodeAt(i); return b; };
function build(prg, name) {
  const d = new Uint8Array(174848), used = {}; for (let t = 1; t <= 35; t++) used[t] = new Uint8Array(SPT(t));
  const put = (t, s, b) => { d.set(b, offset(t, s)); used[t][s] = 1; };
  // the file, from track 17 outwards, interleave 10
  const order = []; for (let i = 17; i >= 1; i--) order.push(i); for (let i = 19; i <= 35; i++) order.push(i);
  const chain = []; let left = Math.ceil(prg.length / 254);
  for (const t of order) { let s = 0; const n = SPT(t); for (let k = 0; k < n && left; k++, left--) { while (used[t][s]) s = (s + 1) % n; used[t][s] = 1; chain.push([t, s]); s = (s + 10) % n; } if (!left) break; }
  chain.forEach(([t, s], i) => { const b = new Uint8Array(256), part = prg.subarray(i * 254, i * 254 + 254); if (i + 1 < chain.length) { b[0] = chain[i + 1][0]; b[1] = chain[i + 1][1]; } else { b[0] = 0; b[1] = part.length + 1; } b.set(part, 2); put(t, s, b); });
  // directory
  const ent = [[0x82, chain[0], pet(name), chain.length]]; const del = s => ent.push([0x80, [18, 0], s, 0]);
  del(pet('----------------').map(() => 0xc0)); for (const l of TREE) del(Uint8Array.from(l, c => T[c]));
  del(pet('   MERRY XMAS   ')); del(pet('    RICHARD!    ')); del(pet('SYS 16972  STILL')); del(pet('     WORKS.     '));
  const secs = [1, 4, 7, 10, 13]; for (let i = 0; i * 8 < ent.length; i++) { const b = new Uint8Array(256); if ((i + 1) * 8 < ent.length) { b[0] = 18; b[1] = secs[i + 1]; } else { b[0] = 0; b[1] = 255; }
    ent.slice(i * 8, i * 8 + 8).forEach(([ty, [t, s], n, bl], k) => { const o = k * 32; b[o + 2] = ty; b[o + 3] = t; b[o + 4] = s; b.set(n, o + 5); b[o + 30] = bl & 255; b[o + 31] = bl >> 8; }); put(18, secs[i], b); }
  // block availability map
  const bam = new Uint8Array(256); bam[0] = 18; bam[1] = 1; bam[2] = 0x41; used[18][0] = 1;
  for (let t = 1; t <= 35; t++) { let free = 0, bits = 0; for (let s = 0; s < SPT(t); s++) if (!used[t][s]) { free++; bits |= 1 << s; } const o = t * 4; bam[o] = free; bam[o + 1] = bits & 255; bam[o + 2] = (bits >> 8) & 255; bam[o + 3] = (bits >> 16) & 255; }
  bam.fill(0xa0, 0x90, 0xab); bam.set(pet('TWIN PEAK CITY'), 0x90); bam[0xa2] = 0x33; bam[0xa3] = 0x36; bam[0xa5] = 0x32; bam[0xa6] = 0x41; put(18, 0, bam);
  return d;
}
const api = { build }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.D64 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
