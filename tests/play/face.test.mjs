// The face made from measures: the same on both sides, closed when calm, and within what a phone can carry.
import test from 'node:test'; import assert from 'node:assert/strict';
import { faceFrom } from '../../src/play/face.js'; import { FACE } from '../../src/play/ella.js'; import { HC } from '../../src/play/person.js';
for (const [name, F] of [['plain', faceFrom({})], ['ella', FACE]]) for (const coarse of [false, true]) test(`face ${name}${coarse ? ', far' : ''}: mirrored, whole, muscles even`, () => {
  const { mesh, normals, shares } = F.mask(coarse), n = mesh.pos.length / 3, at = new Map(), key = (x, y, z) => [x, y, z].map(v => Math.round(v * 1e5)).join(); assert.equal(normals.length, n); assert.equal(shares.length, n); assert.ok(mesh.tri.length / 3 < (coarse ? 1500 : 5200));
  for (const v of mesh.pos) assert.ok(Number.isFinite(v)); for (const m of normals) assert.ok(Math.abs(Math.hypot(...m) - 1) < 1e-3);
  for (let i = 0; i < n; i++) { const k = key(...mesh.pos.slice(3 * i, 3 * i + 3)); at.set(k, [...(at.get(k) || []), i]); }
  for (let i = 0; i < n; i++) { const [x, y, z] = mesh.pos.slice(3 * i, 3 * i + 3), other = at.get(key(x, y, -z)); assert.ok(other, `no twin for ${x} ${y} ${z}`); assert.ok(other.some(j => Math.abs(shares[i].jaw - shares[j].jaw) < 1e-6 && shares[i].w.every((w, c) => Math.abs(w - shares[j].w[c]) < 1e-6)), `uneven muscles at ${x} ${y} ${z}`); }
});
test('face: eyes open, lips meet, chin under the mouth', () => { const { F, UL, LL, YU, YL, ST } = FACE, z = 0.031; assert.ok(UL(z) - LL(z) > 0.009 && UL(z) - LL(z) < 0.018); assert.ok(YU(0.006) > ST(0.006) && YL(0.006) < ST(0.006)); assert.ok((ST(0) - YL(0)) > (YU(0) - ST(0))); assert.ok(FACE.HEAD.d(HC[0], HC[1] - 0.12, 0.06) > 0); assert.ok(F.mouth.half < 0.03); });
