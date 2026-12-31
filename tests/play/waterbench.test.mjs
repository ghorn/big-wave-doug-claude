// The water taken apart (src/play/waterbench.js) cuts pieces out of the text of the water's shader. When that text changes, a cut may miss without a word: this tells.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../../src/shaders.js'; import { PARTS, settled, FIXED } from '../../src/play/waterbench.js';
const MAIN = 'void main(){', args = (s, i) => { let d = 0, n = 1; for (; i < s.length; i++) { const c = s[i]; if (c === '(') d++; else if (c === ')') { if (!--d) return n; } else if (c === ',' && d === 1) n++; } return -1; };
for (const lean of [0, 1, 2]) test(`every part can be taken out, light ${lean}`, () => {
  const fs = S.lean(S.SEA_BODY_FS, lean), i = fs.lastIndexOf(MAIN), head = fs.slice(0, i), main = fs.slice(i);
  for (const [key, , how] of PARTS) { if (typeof how !== 'function' || key === 'control') continue; const cut = how(fs); assert.notEqual(cut, fs, key); assert.ok(cut.startsWith('#version 300 es\n'), key); assert.equal(cut.split(MAIN).length, fs.split(MAIN).length, key);
    for (const [, name, list] of cut.matchAll(/^#define (\w+)\(([\w,]*)\) /gm)) { if (fs.includes(`#define ${name}(`) || /^NO_/.test(name)) continue; const of = key === 'reads' ? fs : main, at = [...of.matchAll(new RegExp(`\\b${name}\\(`, 'g'))]; assert.ok(at.length, `${key}: ${name} is not used any more`); for (const m of at) assert.equal(args(of, m.index + name.length), list.split(',').length, `${key}: ${name} takes other things now`); }
    for (const [, name] of cut.matchAll(/^#define (NO_\w+)$/gm)) assert.ok(fs.includes(`#ifdef ${name}\n`), `${key}: ${name} is no switch any more`); }
  const v = Object.fromEntries(Object.entries(FIXED).map(([k, n]) => [k, n === 1 ? 0.5 : [1, -2, 0, 0.25]])), done = settled({ ...v, uT: [9, 9, 0, 1] })(fs).slice(i); for (const k of Object.keys(FIXED)) assert.ok(!new RegExp(`\\b${k}\\b(?!\\.(rgb|xy))`).test(done), k); assert.ok(/\buT\.x\b/.test(done) && !/\buT\.[zw]\b/.test(done)); assert.ok(head.length);
});
