/* The test pilot: plays by reading the machine's memory. It found most of the bugs, so it gets to live in the page too. */
(function (root) {
'use strict';
function think(m, L, pl, st) {
  const R = (n, i = 0) => m.ram[L[n] + i];
  if (R('pS', pl) !== 1) return 0;
  const x = R('pX', pl) + 6, y = R('pY', pl) + 11;
  // threats: bullets and deadly actors, extrapolated a little
  let best = 0, bestScore = -1e9;
  const thr = [];
  for (let i = 6; i < 16; i++) { const on = R('bOn', i); if (on && on < 128) { const s8 = v => v > 127 ? v - 256 : v; thr.push([R('bX', i), R('bY', i), s8(R('bDXh', i)) + R('bDXl', i) / 256, s8(R('bDYh', i)) + R('bDYl', i) / 256, 4.6, 9]); } }
  let tgt = null, td = 1e9; const gifts = [];
  for (let i = 0; i < 12; i++) { const t = R('aT', i); if (!t) continue; const g = R('aG', i), ax = R('aX', i) + 6, ay = R('aY', i) + 11, s8 = v => v > 127 ? v - 256 : v;
    if (g & 2) thr.push([ax, ay, s8(R('aDXh', i)) + R('aDXl', i) / 256, s8(R('aDYh', i)) + R('aDYl', i) / 256, 9.5, 15]);
    if (g & 4) gifts.push([ax, ay]);
    if ((g & 1) && t !== 11 && R('aY', i) > 40 && R('aY', i) < 214) { const d = Math.abs(ax - x) * 1.3 + Math.abs(ay - y) * .5 + (ay > y + 6 ? 90 : 0); if (d < td) { td = d; tgt = [ax, ay]; } } }
  const dirs = [[0, 0, 0], [1, 0, -1], [2, 0, 1], [4, -1, 0], [8, 1, 0], [5, -.75, -.75], [9, .75, -.75], [6, -.75, .75], [10, .75, .75]];
  for (const [j, dx, dy] of dirs) {
    let s = 0;
    for (let t = 2; t <= 34; t += 4) { const px = Math.max(20, Math.min(164, x + dx * .62 * t)), py = Math.max(70, Math.min(203, y + dy * 1.25 * t));
      for (const [bx, by, vx, vy, rx, ry] of thr) { const ex = Math.abs(bx + vx * t - px), ey = Math.abs(by + vy * t - py); if (ex < rx && ey < ry) s -= 400 / (t + 3); } }
    const px = x + dx * 10, py = y + dy * 20; 
    if (gifts.length) { let g = gifts.reduce((a, b) => Math.hypot(a[0] - x, (a[1] - y) / 2) < Math.hypot(b[0] - x, (b[1] - y) / 2) ? a : b); s += 3 - .09 * Math.hypot(g[0] - px, (g[1] - py) / 2); }
    else if (tgt) { s -= .05 * Math.abs(tgt[0] - px); }
    s -= .015 * Math.abs(py - 175) + .012 * Math.abs(px - 92);
    if (st.last === j) s += .4; s += Math.random() * .2;
    if (s > bestScore) { bestScore = s; best = j; }
  }
  st.last = best;
  // aim: release for a frame when the locked direction is wrong
  let fire = 0;
  if (tgt) { const dx = (tgt[0] - x) * 2, dy = y - tgt[1]; let want = 2; if (dy < 16 && Math.abs(dx) > 20) want = dx < 0 ? 0 : 4; else if (Math.abs(dx) > dy * .5 && Math.abs(dx) > 14) want = dx < 0 ? 1 : 3;
    const have = R('pDir', pl); if (have === want && R('pHeld', pl)) fire = 16; else { const jd = [4, 5, 0, 9, 8][want]; if (!R('pHeld', pl) ) return (jd | 16); return jd; } }
  return best | fire;
}
// the whole game, title to ending: returns the joystick for this frame
function fly(m, L, st) {
  const s = m.ram[L.scene]; if (s !== st.scene) { st.scene = s; st.t = 0; st.draw = 0; } st.t++;
  if (s === 0) return st.t > 240 && st.t % 60 < 6 ? 16 : 0;
  if (s === 1) return st.t > (st.hurry || 720) && st.t % 60 < 6 ? 16 : 0;      // reads the telegram first
  if (s === 2) return think(m, L, 0, st);
  if (s === 3) { if (m.ram[L.dst] === 3) return ++st.draw > 17 ? 16 : 0; st.draw = 0; }
  return 0;
}
const api = { think, fly }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PILOT = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
