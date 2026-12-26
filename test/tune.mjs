// node test/tune.mjs song seconds out.wav   play one song on our SID, write a WAV, log the notes
import { C64 } from './lib.mjs'; import { labels } from './bot.mjs'; import fs from 'node:fs';
const L = labels(), song = +process.argv[2], secs = +process.argv[3], SR = 44100;
const m = C64({ sampleRate: SR }); m.loadPrg(fs.readFileSync('build/gf2.prg'));
// a tiny driver: init the machine by hand, call the player once per frame
const drv = [0x78, 0xa9, 0x35, 0x85, 0x01, 0xa9, song, 0x20, L.mus_play & 255, L.mus_play >> 8, /*loop*/ 0xad, 0x12, 0xd0, 0xc9, 0x40, 0xd0, 0xf9, 0x20, L.sound & 255, L.sound >> 8, 0xad, 0x12, 0xd0, 0xc9, 0x40, 0xf0, 0xf9, 0x4c, 0x0a, 0x03];
m.ram.set(drv, 0x300); m.reset(0x300);
const out = [], names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], log = [[], [], []];
for (let f = 0; f < secs * 50; f++) { m.runFrame(); out.push(Float32Array.from(m.sid.take())); for (let v = 0; v < 3; v++) { const r = m.sid.reg, fr = (r[v * 7] | r[v * 7 + 1] << 8) * 985248 / 16777216, g = r[v * 7 + 4]; const n = fr > 15 ? Math.round(12 * Math.log2(fr / 440) + 69) : 0; log[v].push((g & 1) && !(g & 0x80) ? n : 0); } }
const n = out.reduce((a, b) => a + b.length, 0), pcm = Buffer.alloc(44 + n * 2); pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 2, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(n * 2, 40);
let o = 44, pk = 0, sq = 0; for (const c of out) for (const x of c) { pk = Math.max(pk, Math.abs(x)); sq += x * x; pcm.writeInt16LE(Math.max(-32767, Math.min(32767, x * 26000)) | 0, o); o += 2; }
fs.writeFileSync(process.argv[4], pcm); console.log('song', song, 'peak', pk.toFixed(2), 'rms', Math.sqrt(sq / n).toFixed(3));
if (process.argv[5]) for (let v = 0; v < 2; v++) { let s = '', p = -1, k = 0; for (const x of [...log[v], -2]) { if (x !== p) { if (k > 2) s += (p > 0 ? names[p % 12] + (Math.floor(p / 12) - 1) : '.') + ' '; p = x; k = 0; } k++; } console.log('v' + (v + 1), s.slice(0, 900)); }
