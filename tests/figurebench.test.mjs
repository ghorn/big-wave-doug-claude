// What a rider costs (src/play/figurebench.js): its cuts still fit the shader, and its lines can be read.
import { test } from 'node:test'; import assert from 'node:assert'; import { readFileSync } from 'node:fs';
import { CUTS, figureTable } from '../src/play/figurebench.js'; import { sculpted } from '../src/play/sculpt.js'; import { figureCode } from '../src/play/body.js';
test('every part that is left out of the new Doug is found in his shader, and left out once', () => {
  const doug = readFileSync(new URL('../src/play/doug.js', import.meta.url), 'utf8'); assert.match(doug, /change\(sculpted\(/); const paint = 'void look(int m,vec3 r,vec3 n,inout Surf s){}', code = sculpted(figureCode(paint), { eye: [0, 0, 0], size: 0.01, iris: [[0, 0, 0], [0, 0, 0]], hung: { at: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0] } });
  for (const [name, change] of CUTS) { const [v, f] = change(code); assert.equal(v, code[0], name); assert.notEqual(f, code[1], name); } assert.throws(() => CUTS[0][1](['', '']), /has changed/);
});
test('a line for each, also for one that did not load', () => {
  const t = figureTable([{ who: 'Doug', look: 'today', at: 'ride', tris: 4891, ms: 0.123, sure: 0.01 }, { who: 'Ella', look: 'new', at: 'ride', tris: 0, ms: null, sure: null, bad: 'HTTP 404' }]); assert.match(t, /Doug, today +4891 +0\.12 +0\.01 +ride/); assert.match(t, /Ella, new +ride: did not load \(HTTP 404\)/);
});
