// While he comes up a wing foiler keeps his whole reflexes against slip; he lets the board go with the water as far as he has speed in hand and the board is clear of the water. No clock in it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from './kit.mjs'; import { steady } from '../../src/ride/synthetic.js';
const fly = assist => { const L = []; const r = ride({ kind: 'wing', gear: 'easy', air: steady(-9, 0, 0), time: 25, at: { heading: Math.PI + 1.5, speed: 1 }, intent: { sheet: 0.9, look: Math.PI + 1.5, assist: { G: 0.625, B: 0.6, H: 0.5, S: 0.3, ...assist } }, watch: (k, t) => L.push({ t, give: k.give, clear: k.clear, U: k.U }) }); return { r, L }; };
test('none afloat, all of it with speed and height, and it comes and goes without a jump', () => {
  const { r, L } = fly(); assert.equal(r.mode, 'stand', r.info.reason);
  for (const l of L) if (l.clear <= 0) assert.equal(l.give, 0, `at ${l.t} s, afloat`);
  assert.ok(L.at(-1).give > 0.95, `flying: ${L.at(-1).give}`); const jump = Math.max(...L.slice(1).map((l, i) => Math.abs(l.give - L[i].give))); assert.ok(jump < 0.1, `jumps by ${jump}`);
});
test('less help changes how much he uses, not what he has in hand', () => { assert.ok(fly({ G: 0.35, B: 0.3, H: 0.2 }).L.at(-1).give > 0.95); });
