// program -> .prg, .d64 and the script that carries the program into the page
import fs from 'node:fs'; import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { build } = require('../web/d64.js');
const prg = fs.readFileSync('build/gf2.prg'), L = {}; for (const l of fs.readFileSync('build/gf2.lbl', 'latin1').split('\n')) { const k = l.match(/^([\w.]+)\s*=\s*\$([0-9a-f]+)$/i); if (k) L[k[1]] = parseInt(k[2], 16); }
fs.mkdirSync('dist', { recursive: true }); fs.copyFileSync('build/gf2.prg', 'dist/gunfighters2.prg'); fs.writeFileSync('dist/gunfighters2.d64', build(new Uint8Array(prg), 'GUNFIGHTERS II'));
const keep = ['scene', 'level', 'hisc', 'conlev', 'congif', 'cheat', 'gifts', 'pS', 'pLives', 'dst', 'sfxon', 'inited', 'aT', 'aG', 'aX', 'aY', 'aDXh', 'aDXl', 'aDYh', 'aDYl', 'bOn', 'bX', 'bY', 'bDXh', 'bDXl', 'bDYh', 'bDYl', 'pX', 'pY', 'pDir', 'pHeld']; const lab = Object.fromEntries(keep.map(k => { if (!(k in L)) throw k; return [k, L[k]]; }));
fs.writeFileSync('web/game.js', '/* made by tools/dist.mjs: the assembled program, and where a few of its variables live */\nconst GAME = { labels: ' + JSON.stringify(lab) + ',\n prg: "' + prg.toString('base64') + '" };\n');
console.log('prg', prg.length, 'd64', fs.statSync('dist/gunfighters2.d64').size, 'game.js', fs.statSync('web/game.js').size);
