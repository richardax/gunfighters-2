/* Draws the pictures around the game out of the game's own memory: the road, the gang, the lettering. */
(function (root) {
'use strict';
function Museum(ram, palette, people) {
  const INK = new Uint32Array(palette.map(([r, g, b]) => (0xff000000 | b << 16 | g << 8 | r) >>> 0));
  const MAP = 0x0900, TINT = 0x1900, TILE = 0x1a00, CHR = 0xf800, SPR = 0xc000, FONT = 0xf000, ROWS = 219;
  const bg = ram[0x4085] & 15, b1 = ram[0x4086] & 15, b2 = ram[0x4087] & 15, tiles = new Map();
  // one map tile: 5 x 5 characters, 40 x 40 pixels
  function tile(n) {
    let t = tiles.get(n); if (t) return t; t = new Uint32Array(1600); const c = ram[TINT + n] & 15, set = [INK[bg], INK[b1], INK[b2], INK[c & 7]];
    for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) { const ch = ram[TILE + n * 25 + r * 5 + q]; for (let y = 0; y < 8; y++) { const d = ram[CHR + ch * 8 + y]; for (let x = 0; x < 8; x++) t[(r * 8 + y) * 40 + q * 8 + x] = c & 8 ? set[(d >> (6 - (x & 6))) & 3] : (d >> (7 - x)) & 1 ? INK[c & 7] : INK[bg]; } }
    tiles.set(n, t); return t;
  }
  function put(px, W, H, src, w, h, x, y) { for (let j = 0; j < h; j++) { const o = (y + j) * W + x; if (y + j < 0 || y + j >= H) continue; for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < W) px[o + i] = src[j * w + i]; } }
  // a sprite: its own colour, black and yellow
  function sprite(px, W, H, n, c, x, y, x0 = 0, x1 = W, z = 1, y0 = 0) { const set = [0, INK[0], INK[c], INK[7]]; for (let b = 0; b < 21 * z; b++) for (let a = 0; a < 24 * z; a++) { const j = b / z | 0, i = a / z | 0, v = (ram[SPR + n * 64 + j * 3 + (i >> 3)] >> (6 - (i & 6))) & 3; if (v && x + a >= x0 && x + a < x1 && y + b >= y0 && y + b < H) px[(y + b) * W + x + a] = set[v]; } }
  // rows lo..hi of the road (row 0 is where the game starts, at the bottom) with everyone on it
  function road(px, W, H, lo, hi, x0, y0, alone) {
    for (let r = lo; r < hi; r++) for (let q = 0; q < 8; q++) put(px, W, H, tile(ram[MAP + r * 8 + q]), 40, 40, x0 + q * 40, y0 + (hi - 1 - r) * 40);
    if (alone) return; const top = hi * 40, view = new Uint32Array(px.buffer, px.byteOffset, W * Math.min(H, y0 + (hi - lo) * 40));
    for (const [n, c, x, up] of people) if (up - 21 < top && up > lo * 40) sprite(view, W, y0 + (hi - lo) * 40, n, c, x0 + x, y0 + top - up, x0, x0 + 320, 1, y0);
  }
  // his letters: A to Y, and a full stop where the Z should be. digits come from the score, two characters wide
  function width(s) { let w = 0; for (const ch of s) w += ch >= '0' && ch <= '9' ? 16 : 8; return w; }
  function text(px, W, H, s, x, y, paint, z = 1) {
    for (const ch of s) { const k = ch.charCodeAt(0), dig = k >= 48 && k <= 57, codes = dig ? [0xa1 + (k - 48) * 2, 0xa2 + (k - 48) * 2] : ch === '.' ? [0x9a] : k >= 65 && k <= 89 ? [0x80 + k - 64] : [];
      codes.forEach((c, n) => { for (let j = 0; j < 8 * z; j++) for (let i = 0; i < 8 * z; i++) if ((ram[FONT + c * 8 + (j / z | 0)] >> (7 - (i / z | 0))) & 1) { const X = x + n * 8 * z + i, Y = y + j; if (X >= 0 && X < W && Y >= 0 && Y < H) px[Y * W + X] = paint(j / z | 0); } }); x += (dig ? 16 : 8) * z; }
  }
  // a piece of the text screen that was in memory when the file was made
  function cells(px, W, r0, r1, q0, q1, ink) { for (let r = r0; r < r1; r++) for (let q = q0; q < q1; q++) { const ch = ram[0xe800 + r * 40 + q]; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((ram[FONT + ch * 8 + j] >> (7 - i)) & 1) px[((r - r0) * 8 + j) * W + (q - q0) * 8 + i] = ink; } }
  function frame(px, W, H, x, y, w, h, t, ink) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((j < t || j >= h - t || i < t || i >= w - t) && y + j >= 0 && y + j < H) px[(y + j) * W + x + i] = ink; }
  // where the last game in the file ended: the piece of road that was in view (raster 57 to 248), and its score
  const row = ram[0x408f] | ram[0x4090] << 8, ended = { up: row * 40 + ram[0x4091] * 8 + (ram[0x4092] >> 1) + 191, tall: 192, score: [...ram.subarray(0x5ea3, 0x5ea9)].reduce((a, d) => a * 10 + (d & 15), 0) };
  const drawn = []; for (let n = 0; n < 0x63; n++) if (ram.subarray(SPR + n * 64, SPR + n * 64 + 63).some(Boolean)) drawn.push([n, ram[SPR + n * 64 + 63] & 15]);
  return { INK, ROWS, tile, sprite, road, text, width, cells, frame, ended, drawn, bars: [0, 1, 2, 3, 4, 5, 6, 7].map(i => INK[ram[0x41c9 + i] & 15]) };
}
root.Museum = Museum; if (typeof module !== 'undefined' && module.exports) module.exports = { Museum };
})(typeof globalThis !== 'undefined' ? globalThis : this);
