// A property that a ride gets only while it is ridden costs a long frame at that moment (src/ride/shape.js). Whoever adds one names it in the constructor, in reset() or in shape.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRide, GEAR } from '../../src/ride/index.js'; import { slope, steady } from '../../src/ride/synthetic.js';
const seeded = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
test('a ride has all its properties from the first reset on', () => {
  const late = new Set();
  for (const kind in GEAR) for (const gear of kind === 'surf' ? ['short', 'boogie', 'body', 'lounger'] : GEAR[kind].slice(0, 1)) for (const start of ['prone', 'kneel', 'stand', 'tow', 'swim']) {
    const any = seeded(7), r = createRide({ kind, gear, ocean: slope({ angle: 0.35 }), air: steady(8, 0, 0) }), I = {}; r.reset({ heading: 0.2, speed: start === 'swim' ? 0 : 7, start }); const had = new Set(Object.keys(r));
    for (let i = 0; i < 420; i++) { if (i % 40 === 0) Object.assign(I, { look: any() * 2 - 1, lean: any() * 2 - 1, sheet: any(), asks: any() > 0.5 ? 'edge' : 'turn' }); r.step(i / 60, 1 / 60, I); if (i === 300) r.fall('rail'); }
    for (const k in r) if (!had.has(k)) late.add(`${k} (${kind} ${gear} ${start})`);
  }
  assert.deepEqual([...late], []);
});
test('taking its shape changes no value', () => {
  const r = createRide({ kind: 'surf', gear: 'short', ocean: slope({ angle: 0.35 }) }); r.reset({ speed: 7, start: 'stand' }); assert.equal(r.shaped, true); assert.equal(r.aim, null); assert.equal(r.top, 0.5); assert.equal(r.wise, undefined); assert.equal(r.info.carve, null); assert.equal(r.idle, 9);
});
