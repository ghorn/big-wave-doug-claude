// The beams of the sun in the water: when there are any, and how far off they are seen.
import test from 'node:test'; import assert from 'node:assert/strict'; import { rays } from '../src/under.js'; import { BREAKS } from '../src/breaks.js';
const light = el => ({ sun: [Math.cos(el * Math.PI / 180), Math.sin(el * Math.PI / 180), 0], sunCol: [1.6, 1.4, 1.1], zen: [0.05, 0.15, 0.4], hor: [0.2, 0.35, 0.55] }), clear = BREAKS.teahupoo.water, murky = BREAKS.nazare.water, of = (o = {}) => rays(light(o.el ?? 44), o.w || clear, o.deep ?? 3.5, o.seen ?? 1, o.pass ?? 1, o.air || 0);
test('beams: strong in full sun, faint behind thin cloud, none under a closed sky, under thick foam or among bubbles', () => {
  const k = of()[0]; assert.ok(k > 1, `${k}`); const thin = of({ seen: 0.35 })[0]; assert.ok(thin > 0.1 * k && thin < 0.7 * k, `${thin} of ${k}`);
  assert.equal(of({ seen: 0.04 })[0], 0); assert.ok(of({ seen: 0.14 })[0] < 0.05 * k); assert.equal(of({ pass: 0.2 })[0], 0); assert.equal(of({ air: 0.3 })[0], 0); });
test('beams: the lower the sun the weaker, and gone when it is down', () => { const s = [60, 30, 15, 9, 3, 0].map(el => of({ el })[0]); for (let i = 1; i < s.length; i++) assert.ok(s[i] < s[i - 1], s.join(' ')); assert.ok(s[3] < 0.6 * s[0]); assert.ok(s[5] < 1e-6, `${s[5]}`); });
test('beams: near and soft in murky water, far and fine in clear, and nearer just under the surface', () => { const a = of(), b = of({ w: murky }); assert.ok(b[1] < 0.6 * a[1] && b[2] < 0.5 * a[2], `${a} ${b}`); assert.ok(of({ deep: 0.5 })[1] < a[1]); });
