// The driver of the ski who has given up: he drives off to the channel, waits there, and comes back when he sees the man afloat again. On flat water made up here, so that only the rule is tested.
import test from 'node:test'; import assert from 'node:assert/strict'; import { CONTACT, FLOW } from '../src/field.js'; import { createFetch } from '../src/play/fetch.js'; import { rescued } from '../src/play/words.js';
const sea = { contactMany(p, t, o, n, r, f) { for (let i = 0; i < n; i++) { const a = i * CONTACT.stride; o.fill(0, a, a + CONTACT.stride); o[a + CONTACT.depth] = 10; o[a + CONTACT.ny] = 1; o[a + CONTACT.roof] = 1e9; f?.fill(0, i * FLOW.stride, (i + 1) * FLOW.stride); } } };
for (const dir of [1, -1]) test(`he goes to the channel, waits there and comes back (${dir})`, () => {
  const F = createFetch(sea, dir), him = { p: [0, -5, 0], floats: false, eye: null }; let i = 0, near = 99, far = () => Math.hypot(F.p[0], F.p[2]); const run = secs => { for (const end = i + secs * 120; i < end; i++) { F.step(1 / 120, i / 120, him); if (F.phase === 'off') near = Math.min(near, far()); } };
  run(75); assert.equal(F.gives, 'lost'); assert.equal(F.phase, 'post'); F.off(); const from = far(); run(40);
  assert.equal(F.phase, 'off'); assert.ok(far() > 85 && far() < 150, `waits ${far()} m off`); assert.ok(F.p[2] * dir > 80, 'toward the channel'); assert.ok(near > Math.min(from, 6) - 2, `not over him: ${near}`); assert.equal(F.again, false); assert.match(rescued(F, 100), /lost sight/);
  him.p[1] = -0.3; him.floats = true; run(3); assert.equal(F.again, true); F.back(); assert.equal(F.gives, ''); run(30); assert.ok(F.took > 0, 'fetched after all');
});
