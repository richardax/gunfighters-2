/* ---------------------------------------------------------------------------
 * c64.js - a small Commodore 64, written from scratch for GUNFIGHTERS II.
 * It runs the 1990 original as well.
 *
 * 6510 CPU (every documented opcode and the useful others, bus-cycle by bus-cycle), VIC-II
 * (6569 PAL / 6567R8 NTSC: bad lines, sprite DMA and collisions, border
 * flip-flops, raster interrupts), SID (three voices, ADSR, ring/sync, filter) and
 * the parts of the two CIAs a game needs (joysticks, keyboard, timers).
 *
 * There are no Commodore ROMs in here and none are needed: both games bring
 * their own character sets and never call the KERNAL.
 *
 * Every CPU bus access advances the machine by one clock, so cycle stealing
 * and raster timing fall out of the design instead of being bolted on.
 * ------------------------------------------------------------------------- */
(function (root) {
'use strict';

/* ======================================================================== */
/*  SID                                                                      */
/* ======================================================================== */
function SID(clockHz, sampleRate) {
  const OS = 4;                                  // sub-steps per output sample
  const RATE = [9, 32, 63, 95, 149, 220, 267, 313, 392, 977, 1954, 3126, 3907, 11720, 19532, 31251];
  const reg = new Uint8Array(32);
  const acc = [0, 0, 0], freq = [0, 0, 0], pw = [0, 0, 0], ctrl = [0, 0, 0];
  const atk = [0, 0, 0], dcy = [0, 0, 0], sus = [0, 0, 0], rel = [0, 0, 0];
  const lfsr = [0x7ffff8, 0x7ffff8, 0x7ffff8];
  const env = [0, 0, 0], est = [2, 2, 2], rcnt = [0, 0, 0], ecnt = [0, 0, 0], eper = [1, 1, 1], hold = [true, true, true];
  const wave = [0, 0, 0], vout = [0, 0, 0];
  let fcReg = 0, res = 0, route = 0, mode = 0, vol = 0, v3off = false;
  let lp = 0, bp = 0, w0 = 0.01, q1 = 1.0;
  let cps, frac = 0, last = 0, fsub;
  let dcIn = 0, dcOut = 0, lpOut = 0;
  let out = new Float32Array(16384), n = 0;
  let scope = null, scopePos = 0;

  function setRate(sr) { sampleRate = sr; cps = clockHz / (sr * OS); fsub = sr * OS; setFilter(); }
  function setFilter() {
    // 8580-ish: close to linear, about 30 Hz .. 12 kHz
    const fc = 30 + fcReg * 5.8;
    w0 = 2 * Math.sin(Math.PI * Math.min(fc, fsub * 0.16) / fsub);
    q1 = 1.0 / (0.707 + res / 15 * 1.7);
  }
  function expPeriod(e) { return e > 93 ? 1 : e > 54 ? 2 : e > 26 ? 4 : e > 14 ? 8 : e > 6 ? 16 : e > 0 ? 30 : 1; }

  function stepEnv(v, cyc) {
    let s = est[v], per = RATE[s === 0 ? atk[v] : s === 1 ? dcy[v] : rel[v]], c = rcnt[v];
    while (cyc > 0) {
      let need = c < per ? per - c : 0x8000 - c + per;   // includes the real chip's ADSR delay bug
      if (need > cyc) { c += cyc; if (c >= 0x8000) c -= 0x8000; break; }
      cyc -= need; c = 0;
      if (s === 0) {
        env[v] = (env[v] + 1) & 255; ecnt[v] = 0;
        if (env[v] === 255) { est[v] = s = 1; per = RATE[dcy[v]]; }
        eper[v] = expPeriod(env[v]);
      } else if (++ecnt[v] >= eper[v]) {
        ecnt[v] = 0;
        if (!hold[v]) {
          if (s === 1) { if (env[v] !== sus[v] * 17) env[v] = (env[v] - 1) & 255; }
          else env[v] = (env[v] - 1) & 255;
          eper[v] = expPeriod(env[v]);
          if (env[v] === 0) hold[v] = true;
        }
      }
    }
    rcnt[v] = c;
  }

  function sub(cyc) {
    let msbRise = 0;
    for (let v = 0; v < 3; v++) {
      const c = ctrl[v];
      if (c & 8) { acc[v] = 0; lfsr[v] = 0x7ffff8; }
      else {
        const a0 = acc[v], a1 = a0 + freq[v] * cyc;
        let k = Math.floor((a1 + 0x80000) / 0x100000) - Math.floor((a0 + 0x80000) / 0x100000);
        if (c & 0x80) { let l = lfsr[v]; while (k-- > 0) l = ((l << 1) | (((l >> 22) ^ (l >> 17)) & 1)) & 0x7fffff; lfsr[v] = l; }
        const nx = a1 % 0x1000000;
        if (a0 < 0x800000 && a1 >= 0x800000) msbRise |= 1 << v;
        acc[v] = nx;
      }
      stepEnv(v, cyc);
    }
    for (let v = 0; v < 3; v++) if ((ctrl[v] & 2) && (msbRise & (1 << ((v + 2) % 3)))) acc[v] = 0;
    for (let v = 0; v < 3; v++) {
      const c = ctrl[v], a = acc[v]; let w = 0;
      if (c & 0xf0) {
        w = 0xfff;
        if (c & 0x10) { let m = a & 0x800000; if (c & 4) m ^= acc[(v + 2) % 3] & 0x800000; w &= ((m ? ~a : a) >> 11) & 0xfff; }
        if (c & 0x20) w &= (a >> 12) & 0xfff;
        if (c & 0x40) w &= ((c & 8) || (a >> 12) >= pw[v]) ? 0xfff : 0;
        if (c & 0x80) { const l = lfsr[v]; w &= ((l >> 11) & 0x800) | ((l >> 10) & 0x400) | ((l >> 7) & 0x200) | ((l >> 5) & 0x100) | ((l >> 4) & 0x80) | ((l >> 1) & 0x40) | ((l << 1) & 0x20) | ((l << 2) & 0x10); }
        wave[v] = w;
      } else w = wave[v] = 0x800;
      vout[v] = (w - 0x800) * env[v] * (1 / (2048 * 255));
    }
    let fin = 0, dir = 0;
    for (let v = 0; v < 3; v++) { if (route & (1 << v)) fin += vout[v]; else if (v !== 2 || !v3off) dir += vout[v]; }
    const hp = fin - q1 * bp - lp; bp += w0 * hp; lp += w0 * bp;
    if (mode & 1) dir += lp; if (mode & 2) dir += bp; if (mode & 4) dir += hp;
    return dir * 0.30 * vol * (1 / 15);
  }

  function sync(clk) {
    while (last < clk) {
      let acc4 = 0;
      for (let i = 0; i < OS; i++) { frac += cps; const c = frac | 0; frac -= c; last += c; acc4 += sub(c); }
      const x = acc4 / OS;
      dcOut = x - dcIn + 0.9985 * dcOut; dcIn = x;       // AC coupling, as on the real board
      lpOut += 0.72 * (dcOut - lpOut);
      if (n < out.length) out[n++] = lpOut;
      if (scope) { const p = scopePos * 3; scope[p] = vout[0]; scope[p + 1] = vout[1]; scope[p + 2] = vout[2]; scopePos = (scopePos + 1) % (scope.length / 3); }
    }
  }
  function write(r, x) {
    reg[r] = x;
    if (r < 21) {
      const v = (r / 7) | 0;
      switch (r - v * 7) {
        case 0: freq[v] = (freq[v] & 0xff00) | x; break;
        case 1: freq[v] = (freq[v] & 0xff) | (x << 8); break;
        case 2: pw[v] = (pw[v] & 0xf00) | x; break;
        case 3: pw[v] = (pw[v] & 0xff) | ((x & 15) << 8); break;
        case 4: if ((x ^ ctrl[v]) & 1) { if (x & 1) { est[v] = 0; hold[v] = false; } else est[v] = 2; } ctrl[v] = x; break;
        case 5: atk[v] = x >> 4; dcy[v] = x & 15; break;
        case 6: sus[v] = x >> 4; rel[v] = x & 15; break;
      }
    } else if (r === 21) { fcReg = (fcReg & 0x7f8) | (x & 7); setFilter(); }
    else if (r === 22) { fcReg = (fcReg & 7) | (x << 3); setFilter(); }
    else if (r === 23) { res = x >> 4; route = x & 7; setFilter(); }
    else if (r === 24) { vol = x & 15; mode = (x >> 4) & 7; v3off = !!(x & 0x80); }
  }
  setRate(sampleRate);
  return {
    reg, write, sync, setRate,
    read(r) { return r === 27 ? wave[2] >> 4 : r === 28 ? env[2] : 0; },
    take() { const s = out.subarray(0, n); n = 0; return s; },
    drop() { n = 0; },
    setScope(buf) { scope = buf; scopePos = 0; },
    scopePos() { return scopePos; },
    env
  };
}

/* ======================================================================== */
/*  The machine                                                              */
/* ======================================================================== */
function C64(opt) {
  opt = opt || {};
  const ntsc = !!opt.ntsc;
  const CYC = ntsc ? 65 : 63, LINES = ntsc ? 263 : 312, CLOCK = ntsc ? 1022727 : 985248;
  const LINEPX = CYC * 8;
  // visible window: 384 pixels wide, starting 32 pixels left of the 40-column area
  const VX = 92, VW = 384, VY = ntsc ? 28 : 16, VH = ntsc ? 235 : 272;
  const fb = new Uint8Array(VW * VH);

  const ram = new Uint8Array(65536), col = new Uint8Array(1024), vic = new Uint8Array(64);
  let port = 0x37, ddr = 0x2f, mapv = 7;
  const sid = SID(CLOCK, opt.sampleRate || 44100);
  let clk = 0;

  /* ---- CIA ------------------------------------------------------------- */
  function Cia() { return { r: new Uint8Array(16), latA: 0xffff, latB: 0xffff, cntA: 0xffff, cntB: 0xffff, atA: 0, atB: 0, runA: false, runB: false, icr: 0, mask: 0, line: false }; }
  const c1 = Cia(), c2 = Cia();
  let alarm = Infinity, irqCia = false, nmiEdge = false, nmiAt = 0;
  function taNow(c) { return c.runA ? (c.cntA - (clk - c.atA)) & 0xffff : c.cntA; }
  function tbNow(c) { return c.runB ? (c.cntB - (clk - c.atB)) & 0xffff : c.cntB; }
  function resched() {
    let a = Infinity;
    for (const c of [c1, c2]) { if (c.runA) a = Math.min(a, c.atA + c.cntA + 1); if (c.runB) a = Math.min(a, c.atB + c.cntB + 1); }
    alarm = a;
  }
  function ciaLine(c) {
    const l = (c.icr & c.mask & 0x1f) !== 0;
    if (c === c1) { if (l && !irqCia) irqAt = clk; irqCia = l; } else if (l && !c.line) { nmiEdge = true; nmiAt = clk; }
    c.line = l;
  }
  function runAlarm() {
    for (const c of [c1, c2]) {
      if (c.runA && clk >= c.atA + c.cntA + 1) { c.icr |= 1; if (c.r[14] & 8) { c.runA = false; c.r[14] &= 0xfe; } c.cntA = c.latA; c.atA = clk; ciaLine(c); }
      if (c.runB && clk >= c.atB + c.cntB + 1) { c.icr |= 2; if (c.r[15] & 8) { c.runB = false; c.r[15] &= 0xfe; } c.cntB = c.latB; c.atB = clk; ciaLine(c); }
    }
    resched();
  }
  let joy1 = 0, joy2 = 0;                               // bits: 1 up, 2 down, 4 left, 8 right, 16 fire (1 = pressed)
  const keys = new Uint8Array(8);                       // keyboard matrix, [column] -> row bits, 1 = pressed
  function ciaRead(c, r) {
    switch (r) {
      case 0: if (c === c1) { let v = 0xff & ~joy2; const pb = c.r[1] | ~c.r[3]; for (let i = 0; i < 8; i++) if (keys[i] & ~pb) v &= ~(1 << i); return v & (c.r[0] | ~c.r[2]) & 0xff; }
              return (c.r[0] | ~c.r[2]) & 0xff;
      case 1: if (c === c1) { let v = 0xff & ~joy1; const pa = (c.r[0] | ~c.r[2]) & ~joy2; for (let i = 0; i < 8; i++) if (!(pa & (1 << i))) v &= ~keys[i]; return v & 0xff; }
              return 0xff;
      case 4: return taNow(c) & 255; case 5: return taNow(c) >> 8;
      case 6: return tbNow(c) & 255; case 7: return tbNow(c) >> 8;
      case 13: { const v = (c.icr & 0x1f) | (c.line ? 0x80 : 0); c.icr = 0; ciaLine(c); return v; }
      default: return c.r[r];
    }
  }
  function ciaWrite(c, r, v) {
    switch (r) {
      case 4: c.latA = (c.latA & 0xff00) | v; break;
      case 5: c.latA = (c.latA & 0xff) | (v << 8); if (!c.runA) c.cntA = c.latA; break;
      case 6: c.latB = (c.latB & 0xff00) | v; break;
      case 7: c.latB = (c.latB & 0xff) | (v << 8); if (!c.runB) c.cntB = c.latB; break;
      case 13: if (v & 0x80) c.mask |= v & 0x1f; else c.mask &= ~v; ciaLine(c); return;
      case 14: { const now = taNow(c); c.cntA = (v & 0x10) ? c.latA : now; c.atA = clk + 1; c.runA = !!(v & 1); c.r[14] = v & 0xef; resched(); return; }
      case 15: { const now = tbNow(c); c.cntB = (v & 0x10) ? c.latB : now; c.atB = clk + 1; c.runB = !!(v & 1); c.r[15] = v & 0xef; resched(); return; }
    }
    c.r[r] = v;
    if (c === c2 && (r === 0 || r === 2)) { catchUp(); bank = (3 - ((c.r[0] | ~c.r[2]) & 3)) << 14; }
  }

  /* ---- VIC-II ---------------------------------------------------------- */
  let line = 0, cyc = 1, frame = 0, lx = 0;
  let bank = 0, irqFlags = 0, rasterCmp = 0, irqVic = false, irqAt = 0;
  let vcbase = 0, vc = 0, rc = 7, disp = false, bad = false, denLine = false;
  let vbord = true, mbord = true;
  const vm = new Uint8Array(40), cl = new Uint8Array(40);
  const ba = new Uint8Array(72); let baNext = 0;         // cycles in which the VIC owns the bus
  let dma = 0, sdisp = 0; const mcb = new Uint8Array(8), mc = new Uint8Array(8), expf = new Uint8Array(8).fill(1);
  const sdat = new Uint32Array(8), sx0 = new Int32Array(8), sshow = new Uint8Array(8);
  const gcol = new Uint8Array(560), gfg = new Uint8Array(560), scol = new Uint8Array(560), spri = new Uint8Array(560), who = new Uint8Array(560);
  let hitSpr = 0, hitBg = 0;                             // collisions since the registers were last read
  let anySpr = false;

  function vicLine() { const l = (irqFlags & vic[0x1a] & 15) !== 0; if (l && !irqVic) irqAt = clk; irqVic = l; }
  function vread(a) { return ram[bank + a]; }
  function isBad() { return denLine && line >= 0x30 && line <= 0xf7 && (line & 7) === (vic[0x11] & 7); }

  function setCharBA() { const b = isBad(); for (let i = 12; i <= 54; i++) ba[i] = (ba[i] & 2) | (b ? 1 : 0); }

  function touch(q, bit) { const w = who[q]; if (w) hitSpr |= w | bit; who[q] = w | bit; if (gfg[q]) hitBg |= bit; }

  // the sprites between two pixels of this line, and who touches whom there
  function sprites(a, b) {
    let used = false;
    for (let n = 7; n >= 0; n--) {
      if (!(sdisp & (1 << n))) continue;
      const wide = (vic[0x1d] >> n) & 1, w = wide ? 48 : 24;
      if (!sshow[n]) {
        let x = vic[n * 2] | (((vic[0x10] >> n) & 1) << 8); x += 100; if (x >= LINEPX) x -= LINEPX;
        if (x >= b || x < a) continue;                    // starts only when the beam passes its x position
        sshow[n] = 1; sx0[n] = x;
      }
      const d = sdat[n], x = sx0[n]; if (!d) continue;
      const q0 = Math.max(a, x), q1 = Math.min(b, x + w); if (q1 <= q0) continue;
      if (!used) { used = true; scol.fill(255, a, b); who.fill(0, a, b); }
      const pr = (vic[0x1b] >> n) & 1, c = vic[0x27 + n];
      if ((vic[0x1c] >> n) & 1) {
        const m0 = vic[0x25], m1 = vic[0x26];
        for (let q = q0; q < q1; q++) { const i = (q - x) >> wide, s = (d >> (22 - (i & 30))) & 3; if (s) { scol[q] = s === 1 ? m0 : s === 2 ? c : m1; spri[q] = pr; touch(q, 1 << n); } }
      } else for (let q = q0; q < q1; q++) { const i = (q - x) >> wide; if ((d >> (23 - i)) & 1) { scol[q] = c; spri[q] = pr; touch(q, 1 << n); } }
    }
    return used;
  }

  // render the current raster line up to (not including) pixel p1, with the registers as they are now
  function renderTo(p1) {
    if (p1 > LINEPX) p1 = LINEPX;
    const a0 = lx; if (p1 <= a0) return; lx = p1;
    const y = line - VY, a = a0 < VX ? VX : a0, b = p1 > VX + VW ? VX + VW : p1;
    if (y < 0 || y >= VH || b <= a) { if (sdisp) { gfg.fill(0, a0, p1); sprites(a0, p1); } return; }   // out of sight, but sprites still meet
    const o = y * VW - VX;
    // border flip-flops: compare points for 40/38 columns
    const csel = vic[0x16] & 8, L = csel ? 124 : 131, R = csel ? 444 : 435;
    if (vbord && mbord) { const ec = vic[0x20]; for (let p = a; p < b; p++) fb[o + p] = ec; if (sdisp) { gfg.fill(0, a0, p1); sprites(a0, p1); } return; }
    // graphics
    const xs = vic[0x16] & 7, m = ((vic[0x11] >> 5) & 3) * 2 + ((vic[0x16] >> 4) & 1);   // ECM BMM MCM
    const bg0 = vic[0x21];
    const g0 = 124 + xs;
    let p = a;
    for (; p < b && p < g0; p++) { gcol[p] = (m === 0 || m === 1 || m === 4) ? bg0 : 0; gfg[p] = 0; }
    const d018 = vic[0x18];
    if (p < b && p < g0 + 320) {
      const end = Math.min(b, g0 + 320);
      let ci = (p - g0) >> 3, bit = (p - g0) & 7;
      const cbase = (d018 & 14) << 10, bbase = (d018 & 8) << 10;
      while (p < end) {
        let d, c, cr;
        if (disp) {
          c = vm[ci]; cr = cl[ci];
          if (m & 2) d = vread(bbase + (((vc + ci) & 1023) << 3) + rc);
          else d = vread(cbase + (((m & 4) ? c & 63 : c) << 3) + rc);
        } else { c = 0; cr = 0; d = vread((m & 4) ? 0x39ff : 0x3fff); }
        const stop = Math.min(end, p + 8 - bit);
        if (m === 0) { const f = cr & 15; for (; p < stop; p++, bit++) { const s = (d >> (7 - bit)) & 1; gcol[p] = s ? f : bg0; gfg[p] = s; } }
        else if (m === 1) {
          if (cr & 8) { const f = cr & 7, b1 = vic[0x22], b2 = vic[0x23]; for (; p < stop; p++, bit++) { const s = (d >> (6 - (bit & 6))) & 3; gcol[p] = s === 0 ? bg0 : s === 1 ? b1 : s === 2 ? b2 : f; gfg[p] = s >> 1; } }
          else { const f = cr & 7; for (; p < stop; p++, bit++) { const s = (d >> (7 - bit)) & 1; gcol[p] = s ? f : bg0; gfg[p] = s; } }
        }
        else if (m === 2) { const f = c >> 4, k = c & 15; for (; p < stop; p++, bit++) { const s = (d >> (7 - bit)) & 1; gcol[p] = s ? f : k; gfg[p] = s; } }
        else if (m === 3) { for (; p < stop; p++, bit++) { const s = (d >> (6 - (bit & 6))) & 3; gcol[p] = s === 0 ? bg0 : s === 1 ? c >> 4 : s === 2 ? c & 15 : cr & 15; gfg[p] = s >> 1; } }
        else if (m === 4) { const k = vic[0x21 + (c >> 6)], f = cr & 15; for (; p < stop; p++, bit++) { const s = (d >> (7 - bit)) & 1; gcol[p] = s ? f : k; gfg[p] = s; } }
        else { for (; p < stop; p++, bit++) { gcol[p] = 0; gfg[p] = (d >> (7 - bit)) & 1; } }       // invalid modes: black
        bit = 0; ci++;
      }
    }
    for (; p < b; p++) { gcol[p] = (m === 0 || m === 1 || m === 4) ? bg0 : 0; gfg[p] = 0; }
    if (sdisp) {
      if (a0 < a) gfg.fill(0, a0, a); if (b < p1) gfg.fill(0, b, p1);
      if (sprites(a0, p1)) for (let q = a; q < b; q++) { const s = scol[q]; if (s !== 255 && !(spri[q] && gfg[q])) gcol[q] = s; }
    }
    // border on top of everything
    const ec = vic[0x20];
    for (let q = a; q < b; q++) {
      if (q === L) { if (!vbord) mbord = false; } else if (q === R) mbord = true;
      fb[o + q] = mbord ? ec : gcol[q];
    }
  }
  function catchUp() { renderTo(cyc * 8); }

  const E = [];                                         // per-line event cycles
  const EV = [1, 2, 14, 15, 16, 55, 56, 58, CYC];
  let evi = 0, nextEv = 1;

  function startLine() {
    line++; lx = 0;
    if (line === LINES) { line = 0; vcbase = 0; frame++; denLine = false; }
    mbord = true;                                       // the right edge always closed it by now
    if (line && line === rasterCmp) { irqFlags |= 1; vicLine(); }
    if (line === 0x30 && (vic[0x11] & 16)) denLine = true;
    for (let i = 1; i <= 11; i++) ba[i] = 0;
    for (let i = 55; i < 72; i++) ba[i] = 0;
    // sprites 3..7 are fetched at the start of this line
    for (let n = 3; n < 8; n++) if (dma & (1 << n)) { const c = 1 + (n - 3) * 2; for (let i = c - 3; i <= c + 1; i++) if (i >= 1) ba[i] = 2; }
    setCharBA();
    for (let n = 0; n < 8; n++) sshow[n] = 0;
    for (let n = 3; n < 8; n++) fetchSprite(n);
  }
  function fetchSprite(n) {
    if (!(dma & (1 << n))) { return; }
    const ptr = ram[bank + ((vic[0x18] & 0xf0) << 6) + 0x3f8 + n] << 6, k = mc[n];
    sdat[n] = (ram[bank + ptr + (k & 63)] << 16) | (ram[bank + ptr + ((k + 1) & 63)] << 8) | ram[bank + ptr + ((k + 2) & 63)];
    mc[n] = (k + 3) & 63;
  }
  let sprPend = 0;
  function vicEvent() {
    switch (EV[evi]) {
      case 1: startLine(); break;
      case 2: if (!line && !rasterCmp) { irqFlags |= 1; vicLine(); } break;   // the counter returns to 0 one cycle late
      case 14: vc = vcbase; bad = isBad(); if (bad) { rc = 0; disp = true; } break;
      case 15: if (bad) { const s = bank + ((vic[0x18] & 0xf0) << 6); for (let i = 0; i < 40; i++) { const a = (vc + i) & 1023; vm[i] = ram[s + a]; cl[i] = col[a] & 15; } } break;
      case 16: for (let n = 0; n < 8; n++) if (expf[n]) { mcb[n] = (mcb[n] + 3) & 63; if (mcb[n] === 63) { dma &= ~(1 << n); } } break;
      case 55: for (let n = 0; n < 8; n++) if ((vic[0x17] >> n) & 1) expf[n] ^= 1; else expf[n] = 1;
        sprCheck(); break;
      case 56: sprCheck(); break;
      case 58: {
        catchUp();
        for (let n = 0; n < 8; n++) mc[n] = mcb[n];
        if (rc === 7) { vcbase = disp ? (vc + 40) & 1023 : vc; if (!isBad()) disp = false; }
        if (disp) rc = (rc + 1) & 7;
        break;
      }
      default: {                                        // last cycle of the line
        renderTo(LINEPX);
        // vertical border flip-flop
        const top = vic[0x11] & 8 ? 51 : 55, bot = vic[0x11] & 8 ? 251 : 247, nl = line + 1;
        if (nl === bot) vbord = true; else if (nl === top && (vic[0x11] & 16)) vbord = false;
        sdisp = dma;
        for (let n = 0; n < 3; n++) fetchSprite(n);
      }
    }
    evi = (evi + 1) % EV.length; nextEv = EV[evi];
  }
  function sprCheck() {
    for (let n = 0; n < 8; n++) {
      const b = 1 << n;
      if ((vic[0x15] & b) && !(dma & b) && vic[n * 2 + 1] === (line & 255)) { dma |= b; mcb[n] = 0; expf[n] = (vic[0x17] & b) ? 0 : 1; }
    }
    const s0 = CYC - 5;                                 // sprite 0 pointer fetch
    for (let i = 55; i < 72; i++) ba[i] = 0;
    for (let n = 0; n < 5; n++) if (dma & (1 << n)) { const c = s0 + n * 2; for (let i = c - 3; i <= c + 1; i++) ba[i] = 2; }
  }

  function tick() {
    clk++;
    if (++cyc > CYC) cyc = 1;
    if (cyc === nextEv) vicEvent();
    if (clk >= alarm) runAlarm();
  }

  function vicWrite(r, v) {
    r &= 63; if (r > 0x2e) return;
    if (r === 0x19) { irqFlags &= ~v; vicLine(); return; }
    if (r === 0x1a) { vic[0x1a] = v & 15; vicLine(); return; }
    if (r === 0x12) { setCmp((rasterCmp & 0x100) | v); vic[0x12] = v; return; }
    catchUp();
    if (r >= 0x20) v &= 15;
    const old = vic[r]; vic[r] = v;
    if (r === 0x11) {
      if (line === 0x30 && (v & 16)) denLine = true;
      if ((old ^ v) & 0x80) setCmp((rasterCmp & 0xff) | ((v & 0x80) << 1));
      if ((old ^ v) & 7) { if (cyc < 14) setCharBA(); else if (cyc < 54 && !bad) { /* late bad line: not modelled */ } }
    } else if (r === 0x17) { for (let n = 0; n < 8; n++) if (!((v >> n) & 1)) expf[n] = 1; }
  }
  function setCmp(c) { if (c !== rasterCmp) { rasterCmp = c; if (line === c) { irqFlags |= 1; vicLine(); } } }
  function beam() { return line === 0 && cyc === 1 ? LINES - 1 : line; }
  function vicRead(r) {
    r &= 63;
    switch (r) {
      case 0x11: return (vic[0x11] & 0x7f) | ((beam() & 0x100) >> 1);
      case 0x12: return beam() & 255;
      case 0x16: return vic[r] | 0xc0;
      case 0x18: return vic[r] | 1;
      case 0x19: return irqFlags | 0x70 | (irqVic ? 0x80 : 0);
      case 0x1a: return vic[r] | 0xf0;
      case 0x1e: { catchUp(); const v = hitSpr; hitSpr = 0; return v; }
      case 0x1f: { catchUp(); const v = hitBg; hitBg = 0; return v; }
      default: return r > 0x2e ? 0xff : r >= 0x20 ? vic[r] | 0xf0 : vic[r];
    }
  }

  /* ---- bus -------------------------------------------------------------- */
  let hr = null, hw = null, hx = null;                  // heat maps: read, write, execute
  const wlog = opt.log || null;
  function setMap() { mapv = (port | ~ddr) & 7; }
  function peek(a) {
    if (a >= 0xd000 && a < 0xe000 && (mapv & 4) && (mapv & 3)) {
      if (a < 0xd400) return vicRead(a);
      if (a < 0xd800) { sid.sync(clk); return sid.read(a & 31); }
      if (a < 0xdc00) return col[a & 1023] | 0xf0;
      if (a < 0xdd00) return ciaRead(c1, a & 15);
      if (a < 0xde00) return ciaRead(c2, a & 15);
      return 0xff;
    }
    if (a < 2) return a ? (port & ddr) | (~ddr & 0x17) : ddr;
    return ram[a];
  }
  function rd(a) { tick(); while (ba[cyc]) tick(); if (hr) hr[a] = 255; if (a < 0xd000 && a > 1) return ram[a]; return peek(a); }
  function wr(a, v) {
    tick(); if (hw) hw[a] = 255;
    if (a >= 0xd000 && a < 0xe000 && (mapv & 4) && (mapv & 3)) {
      if (a < 0xd400) { vicWrite(a, v); return; }
      if (a < 0xd800) { sid.sync(clk); sid.write(a & 31, v); return; }
      if (a < 0xdc00) { col[a & 1023] = v & 15; return; }
      if (a < 0xdd00) { ciaWrite(c1, a & 15, v); return; }
      if (a < 0xde00) { ciaWrite(c2, a & 15, v); return; }
      return;
    }
    if (a < 2) { if (a) port = v; else ddr = v; setMap(); return; }
    ram[a] = v;
  }

  /* ---- 6510 ------------------------------------------------------------- */
  let A = 0, X = 0, Y = 0, S = 0xff, PC = 0;
  let nr = 0, zr = 1, C = 0, V = 0, I = 1, D = 0, pollI = 1, looked = 0, jam = false;   // looked: a short taken branch looks for interrupts early, before its last cycle

  function getP(b) { return (nr & 0x80) | (V ? 0x40 : 0) | 0x20 | (b ? 0x10 : 0) | (D ? 8 : 0) | (I ? 4 : 0) | (zr === 0 ? 2 : 0) | C; }
  function setP(p) { nr = p & 0x80; V = p & 0x40 ? 1 : 0; D = p & 8 ? 1 : 0; I = p & 4 ? 1 : 0; zr = p & 2 ? 0 : 1; C = p & 1; }
  function push(v) { wr(0x100 | S, v); S = (S - 1) & 255; }
  function pull() { S = (S + 1) & 255; return rd(0x100 | S); }
  function f8() { const a = PC; tick(); while (ba[cyc]) tick(); if (hx) hx[a] = 255; PC = (a + 1) & 0xffff; return a < 0xd000 && a > 1 ? ram[a] : peek(a); }
  function interrupt(vec) { rd(PC); rd(PC); push(PC >> 8); push(PC & 255); push(getP(0)); I = 1; pollI = 1; const lo = rd(vec); PC = lo | (rd(vec + 1) << 8); }

  // effective addresses
  function zp() { return f8(); }
  function zpx() { const z = f8(); rd(z); return (z + X) & 255; }
  function zpy() { const z = f8(); rd(z); return (z + Y) & 255; }
  function abs() { const lo = f8(); return lo | (f8() << 8); }
  function abxr() { const lo = f8() + X, hi = f8() << 8; if (lo > 255) rd(hi | (lo & 255)); return (hi + lo) & 0xffff; }
  function abyr() { const lo = f8() + Y, hi = f8() << 8; if (lo > 255) rd(hi | (lo & 255)); return (hi + lo) & 0xffff; }
  function abxw() { const lo = f8() + X, hi = f8() << 8; rd(hi | (lo & 255)); return (hi + lo) & 0xffff; }
  function abyw() { const lo = f8() + Y, hi = f8() << 8; rd(hi | (lo & 255)); return (hi + lo) & 0xffff; }
  function izx() { let z = f8(); rd(z); z = (z + X) & 255; const lo = rd(z); return lo | (rd((z + 1) & 255) << 8); }
  function izyr() { const z = f8(), lo = rd(z) + Y, hi = rd((z + 1) & 255) << 8; if (lo > 255) rd(hi | (lo & 255)); return (hi + lo) & 0xffff; }
  function izyw() { const z = f8(), lo = rd(z) + Y, hi = rd((z + 1) & 255) << 8; rd(hi | (lo & 255)); return (hi + lo) & 0xffff; }

  function adc(v) {
    if (D) {
      let lo = (A & 15) + (v & 15) + C, hi = (A & 0xf0) + (v & 0xf0);
      zr = (A + v + C) & 255; if (lo > 9) lo += 6; hi += lo > 15 ? 16 : 0; nr = hi & 0x80;
      V = (~(A ^ v) & (A ^ hi) & 0x80) ? 1 : 0; if (hi > 0x9f) hi += 0x60; C = hi > 255 ? 1 : 0; A = (hi & 0xf0) | (lo & 15); return;
    }
    const t = A + v + C; V = (~(A ^ v) & (A ^ t) & 0x80) ? 1 : 0; C = t > 255 ? 1 : 0; A = nr = zr = t & 255;
  }
  function sbc(v) {
    if (D) {
      const t = A - v - (1 - C); let lo = (A & 15) - (v & 15) - (1 - C), hi = (A & 0xf0) - (v & 0xf0);
      if (lo & 16) { lo -= 6; hi -= 16; } if (hi & 0x100) hi -= 0x60;
      V = ((A ^ v) & (A ^ t) & 0x80) ? 1 : 0; C = t < 0 ? 0 : 1; nr = zr = t & 255; A = (hi & 0xf0) | (lo & 15); return;
    }
    adc(v ^ 255);
  }
  function cmp(r, v) { const t = r - v; C = t >= 0 ? 1 : 0; nr = zr = t & 255; }
  function br(c) { const o = f8(), seen = clk; if (c) { rd(PC); const t = (PC + (o < 128 ? o : o - 256)) & 0xffff; if ((t ^ PC) & 0xff00) rd((PC & 0xff00) | (t & 255)); else looked = seen; PC = t; } }
  function asl(a) { let v = rd(a); wr(a, v); C = v >> 7; v = (v << 1) & 255; nr = zr = v; wr(a, v); }
  function lsr(a) { let v = rd(a); wr(a, v); C = v & 1; v >>= 1; nr = zr = v; wr(a, v); }
  function rol(a) { let v = rd(a); wr(a, v); const t = (v << 1) | C; C = v >> 7; v = t & 255; nr = zr = v; wr(a, v); }
  function ror(a) { let v = rd(a); wr(a, v); const t = (v >> 1) | (C << 7); C = v & 1; nr = zr = t; wr(a, t); }
  function inc(a) { let v = rd(a); wr(a, v); v = (v + 1) & 255; nr = zr = v; wr(a, v); }
  function dec(a) { let v = rd(a); wr(a, v); v = (v - 1) & 255; nr = zr = v; wr(a, v); }
  function bit(v) { nr = v; V = (v >> 6) & 1; zr = v & A; }

  // the undocumented opcodes with dependable results. the rest stop the machine
  const RMW = { 0x03: izx, 0x07: zp, 0x0f: abs, 0x13: izyw, 0x17: zpx, 0x1b: abyw, 0x1f: abxw };
  function undoc(op) {
    const lo = op & 0x1f, hi = op >> 5;
    if (RMW[lo] && hi !== 4 && hi !== 5) {
      const a = RMW[lo]();
      switch (hi) {
        case 0: asl(a); A = nr = zr = A | zr; break;                       // SLO
        case 1: rol(a); A = nr = zr = A & zr; break;                       // RLA
        case 2: lsr(a); A = nr = zr = A ^ zr; break;                       // SRE
        case 3: ror(a); adc(zr); break;                                    // RRA
        case 6: dec(a); cmp(A, zr); break;                                 // DCP
        default: inc(a); sbc(zr);                                          // ISC
      }
      return true;
    }
    switch (op) {
      case 0xa7: A = X = nr = zr = rd(zp()); break;                        // LAX
      case 0xb7: A = X = nr = zr = rd(zpy()); break;
      case 0xaf: A = X = nr = zr = rd(abs()); break;
      case 0xbf: A = X = nr = zr = rd(abyr()); break;
      case 0xa3: A = X = nr = zr = rd(izx()); break;
      case 0xb3: A = X = nr = zr = rd(izyr()); break;
      case 0x87: wr(zp(), A & X); break;                                   // SAX
      case 0x97: wr(zpy(), A & X); break;
      case 0x8f: wr(abs(), A & X); break;
      case 0x83: wr(izx(), A & X); break;
      case 0x0b: case 0x2b: A = nr = zr = A & f8(); C = A >> 7; break;     // ANC
      case 0x4b: { const v = A & f8(); C = v & 1; A = nr = zr = v >> 1; break; }                                      // ALR
      case 0x6b: { if (D) return false; const v = (A & f8()) >> 1 | C << 7; A = nr = zr = v; C = (v >> 6) & 1; V = ((v >> 6) ^ (v >> 5)) & 1; break; }   // ARR
      case 0xcb: { const t = (A & X) - f8(); C = t >= 0 ? 1 : 0; X = nr = zr = t & 255; break; }                      // AXS
      case 0xeb: sbc(f8()); break;
      case 0x1a: case 0x3a: case 0x5a: case 0x7a: case 0xda: case 0xfa: rd(PC); break;                                // NOPs
      case 0x80: case 0x82: case 0x89: case 0xc2: case 0xe2: f8(); break;
      case 0x04: case 0x44: case 0x64: rd(zp()); break;
      case 0x14: case 0x34: case 0x54: case 0x74: case 0xd4: case 0xf4: rd(zpx()); break;
      case 0x0c: rd(abs()); break;
      case 0x1c: case 0x3c: case 0x5c: case 0x7c: case 0xdc: case 0xfc: rd(abxr()); break;
      default: return false;
    }
    return true;
  }

  function step() {
    const seen = looked || clk; looked = 0;
    if (nmiEdge && nmiAt < seen) { nmiEdge = false; interrupt(0xfffa); return; }
    if ((irqVic || irqCia) && !pollI && irqAt < seen) { interrupt(0xfffe); return; }
    const op = f8(); pollI = I;
    switch (op) {
      case 0xa9: A = nr = zr = f8(); break;
      case 0xa5: A = nr = zr = rd(zp()); break;
      case 0xb5: A = nr = zr = rd(zpx()); break;
      case 0xad: A = nr = zr = rd(abs()); break;
      case 0xbd: A = nr = zr = rd(abxr()); break;
      case 0xb9: A = nr = zr = rd(abyr()); break;
      case 0xa1: A = nr = zr = rd(izx()); break;
      case 0xb1: A = nr = zr = rd(izyr()); break;
      case 0xa2: X = nr = zr = f8(); break;
      case 0xa6: X = nr = zr = rd(zp()); break;
      case 0xb6: X = nr = zr = rd(zpy()); break;
      case 0xae: X = nr = zr = rd(abs()); break;
      case 0xbe: X = nr = zr = rd(abyr()); break;
      case 0xa0: Y = nr = zr = f8(); break;
      case 0xa4: Y = nr = zr = rd(zp()); break;
      case 0xb4: Y = nr = zr = rd(zpx()); break;
      case 0xac: Y = nr = zr = rd(abs()); break;
      case 0xbc: Y = nr = zr = rd(abxr()); break;
      case 0x85: wr(zp(), A); break;
      case 0x95: wr(zpx(), A); break;
      case 0x8d: wr(abs(), A); break;
      case 0x9d: wr(abxw(), A); break;
      case 0x99: wr(abyw(), A); break;
      case 0x81: wr(izx(), A); break;
      case 0x91: wr(izyw(), A); break;
      case 0x86: wr(zp(), X); break;
      case 0x96: wr(zpy(), X); break;
      case 0x8e: wr(abs(), X); break;
      case 0x84: wr(zp(), Y); break;
      case 0x94: wr(zpx(), Y); break;
      case 0x8c: wr(abs(), Y); break;
      case 0xaa: rd(PC); X = nr = zr = A; break;
      case 0xa8: rd(PC); Y = nr = zr = A; break;
      case 0x8a: rd(PC); A = nr = zr = X; break;
      case 0x98: rd(PC); A = nr = zr = Y; break;
      case 0xba: rd(PC); X = nr = zr = S; break;
      case 0x9a: rd(PC); S = X; break;
      case 0x48: rd(PC); push(A); break;
      case 0x08: rd(PC); push(getP(1)); break;
      case 0x68: rd(PC); rd(0x100 | S); A = nr = zr = pull(); break;
      case 0x28: rd(PC); rd(0x100 | S); setP(pull()); break;
      case 0x69: adc(f8()); break;
      case 0x65: adc(rd(zp())); break;
      case 0x75: adc(rd(zpx())); break;
      case 0x6d: adc(rd(abs())); break;
      case 0x7d: adc(rd(abxr())); break;
      case 0x79: adc(rd(abyr())); break;
      case 0x61: adc(rd(izx())); break;
      case 0x71: adc(rd(izyr())); break;
      case 0xe9: sbc(f8()); break;
      case 0xe5: sbc(rd(zp())); break;
      case 0xf5: sbc(rd(zpx())); break;
      case 0xed: sbc(rd(abs())); break;
      case 0xfd: sbc(rd(abxr())); break;
      case 0xf9: sbc(rd(abyr())); break;
      case 0xe1: sbc(rd(izx())); break;
      case 0xf1: sbc(rd(izyr())); break;
      case 0x29: A = nr = zr = A & f8(); break;
      case 0x25: A = nr = zr = A & rd(zp()); break;
      case 0x35: A = nr = zr = A & rd(zpx()); break;
      case 0x2d: A = nr = zr = A & rd(abs()); break;
      case 0x3d: A = nr = zr = A & rd(abxr()); break;
      case 0x39: A = nr = zr = A & rd(abyr()); break;
      case 0x21: A = nr = zr = A & rd(izx()); break;
      case 0x31: A = nr = zr = A & rd(izyr()); break;
      case 0x09: A = nr = zr = A | f8(); break;
      case 0x05: A = nr = zr = A | rd(zp()); break;
      case 0x15: A = nr = zr = A | rd(zpx()); break;
      case 0x0d: A = nr = zr = A | rd(abs()); break;
      case 0x1d: A = nr = zr = A | rd(abxr()); break;
      case 0x19: A = nr = zr = A | rd(abyr()); break;
      case 0x01: A = nr = zr = A | rd(izx()); break;
      case 0x11: A = nr = zr = A | rd(izyr()); break;
      case 0x49: A = nr = zr = A ^ f8(); break;
      case 0x45: A = nr = zr = A ^ rd(zp()); break;
      case 0x55: A = nr = zr = A ^ rd(zpx()); break;
      case 0x4d: A = nr = zr = A ^ rd(abs()); break;
      case 0x5d: A = nr = zr = A ^ rd(abxr()); break;
      case 0x59: A = nr = zr = A ^ rd(abyr()); break;
      case 0x41: A = nr = zr = A ^ rd(izx()); break;
      case 0x51: A = nr = zr = A ^ rd(izyr()); break;
      case 0xc9: cmp(A, f8()); break;
      case 0xc5: cmp(A, rd(zp())); break;
      case 0xd5: cmp(A, rd(zpx())); break;
      case 0xcd: cmp(A, rd(abs())); break;
      case 0xdd: cmp(A, rd(abxr())); break;
      case 0xd9: cmp(A, rd(abyr())); break;
      case 0xc1: cmp(A, rd(izx())); break;
      case 0xd1: cmp(A, rd(izyr())); break;
      case 0xe0: cmp(X, f8()); break;
      case 0xe4: cmp(X, rd(zp())); break;
      case 0xec: cmp(X, rd(abs())); break;
      case 0xc0: cmp(Y, f8()); break;
      case 0xc4: cmp(Y, rd(zp())); break;
      case 0xcc: cmp(Y, rd(abs())); break;
      case 0x24: bit(rd(zp())); break;
      case 0x2c: bit(rd(abs())); break;
      case 0xe6: inc(zp()); break;
      case 0xf6: inc(zpx()); break;
      case 0xee: inc(abs()); break;
      case 0xfe: inc(abxw()); break;
      case 0xc6: dec(zp()); break;
      case 0xd6: dec(zpx()); break;
      case 0xce: dec(abs()); break;
      case 0xde: dec(abxw()); break;
      case 0xe8: rd(PC); X = nr = zr = (X + 1) & 255; break;
      case 0xc8: rd(PC); Y = nr = zr = (Y + 1) & 255; break;
      case 0xca: rd(PC); X = nr = zr = (X - 1) & 255; break;
      case 0x88: rd(PC); Y = nr = zr = (Y - 1) & 255; break;
      case 0x0a: rd(PC); C = A >> 7; A = nr = zr = (A << 1) & 255; break;
      case 0x06: asl(zp()); break;
      case 0x16: asl(zpx()); break;
      case 0x0e: asl(abs()); break;
      case 0x1e: asl(abxw()); break;
      case 0x4a: rd(PC); C = A & 1; A = nr = zr = A >> 1; break;
      case 0x46: lsr(zp()); break;
      case 0x56: lsr(zpx()); break;
      case 0x4e: lsr(abs()); break;
      case 0x5e: lsr(abxw()); break;
      case 0x2a: { rd(PC); const t = (A << 1) | C; C = A >> 7; A = nr = zr = t & 255; break; }
      case 0x26: rol(zp()); break;
      case 0x36: rol(zpx()); break;
      case 0x2e: rol(abs()); break;
      case 0x3e: rol(abxw()); break;
      case 0x6a: { rd(PC); const t = (A >> 1) | (C << 7); C = A & 1; A = nr = zr = t; break; }
      case 0x66: ror(zp()); break;
      case 0x76: ror(zpx()); break;
      case 0x6e: ror(abs()); break;
      case 0x7e: ror(abxw()); break;
      case 0x4c: PC = abs(); break;
      case 0x6c: { const p = abs(), lo = rd(p); PC = lo | (rd((p & 0xff00) | ((p + 1) & 255)) << 8); break; }
      case 0x20: { const lo = f8(); rd(0x100 | S); push(PC >> 8); push(PC & 255); PC = lo | (rd(PC) << 8); break; }
      case 0x60: { rd(PC); rd(0x100 | S); const lo = pull(); PC = lo | (pull() << 8); rd(PC); PC = (PC + 1) & 0xffff; break; }
      case 0x40: { rd(PC); rd(0x100 | S); setP(pull()); pollI = I; const lo = pull(); PC = lo | (pull() << 8); break; }
      case 0x00: { f8(); push(PC >> 8); push(PC & 255); push(getP(1)); I = 1; pollI = 1; const lo = rd(0xfffe); PC = lo | (rd(0xffff) << 8); break; }
      case 0x10: br(!(nr & 0x80)); break;
      case 0x30: br(nr & 0x80); break;
      case 0x50: br(!V); break;
      case 0x70: br(V); break;
      case 0x90: br(!C); break;
      case 0xb0: br(C); break;
      case 0xd0: br(zr !== 0); break;
      case 0xf0: br(zr === 0); break;
      case 0x18: rd(PC); C = 0; break;
      case 0x38: rd(PC); C = 1; break;
      case 0x58: rd(PC); I = 0; break;
      case 0x78: rd(PC); I = 1; break;
      case 0xb8: rd(PC); V = 0; break;
      case 0xd8: rd(PC); D = 0; break;
      case 0xf8: rd(PC); D = 1; break;
      case 0xea: rd(PC); break;
      default: if (!undoc(op)) { jam = true; PC = (PC - 1) & 0xffff; if (opt.onJam) opt.onJam(op, PC); } break;
    }
  }

  /* ---- outside world ---------------------------------------------------- */
  const api = {
    ram, col, vic, fb, sid, keys, ntsc, CYC, LINES, CLOCK, VW, VH, VX, VY,
    fps: CLOCK / (CYC * LINES),
    get clk() { return clk; }, get frame() { return frame; }, get line() { return line; }, get cyc() { return cyc; }, get jam() { return jam; },
    get pc() { return PC; }, regs() { return { A, X, Y, S, PC, P: getP(0), line, cyc, clk }; },
    set joy1(v) { joy1 = v; }, set joy2(v) { joy2 = v; }, get joy1() { return joy1; }, get joy2() { return joy2; },
    heat(r, w, x) { hr = r; hw = w; hx = x; },
    loadPrg(b) { const a = b[0] | (b[1] << 8); ram.set(b.subarray(2), a); return a; },
    // the state a real machine is in right after a KERNAL LOAD
    reset(pc) {
      vic.fill(0); vic[0x11] = 0x1b; vic[0x16] = 0xc8; vic[0x18] = 0x15; vic[0x20] = 14; vic[0x21] = 6;
      c1.r[0] = 0x7f; c1.r[2] = 0xff; c1.r[3] = 0; c2.r[0] = 0x97; c2.r[2] = 0x3f; bank = 0;
      c1.latA = c1.cntA = 0x4025; c1.mask = 1; c1.runA = true; c1.r[14] = 1; c1.atA = clk; resched();
      port = 0x37; ddr = 0x2f; setMap(); S = 0xf6; I = 0; pollI = 0; D = 0; PC = pc; jam = false;
    },
    step,
    runFrame() { const f = frame; while (frame === f && !jam) step(); sid.sync(clk); },
    runTo(cond, max) { let k = 0; while (!cond() && k++ < (max || 1e9) && !jam) step(); return k; }
  };
  return api;
}

const api = { C64, SID,
  // between Pepto's measured colours and what a slightly-too-bright 1084 monitor made of them
  PALETTE: [[0,0,0],[255,255,255],[170,58,66],[118,230,214],[172,70,200],[92,202,62],[50,56,216],[247,248,82],[190,104,36],[112,74,8],[230,118,128],[90,90,90],[140,140,140],[168,255,142],[120,126,255],[194,194,194]] };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.C64JS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
