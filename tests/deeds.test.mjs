// What he does while nothing asks for him has its cause in the ride, and stops at the first sign of trouble.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeeds, asNumber, toldBy, DEEDS, CALM, GLANCE, GOOD } from '../src/play/deeds.js';
const run = (d, secs, s) => { const out = []; for (let i = 0; i < Math.round(secs * 60); i++) out.push(d.step(1 / 60, s)); return out; }, easy = { rides: true, margin: 0.9, load: 1, behind: 12 };

test('a long calm ride: standing easy, a look back now and then, always the same', () => {
  const go = () => run(createDeeds(), 20, { ...easy }), a = go(), turns = a.filter((v, i) => v !== a[i - 1]); assert.deepEqual(turns, ['', 'trim', 'back', 'trim', 'back', 'trim']); assert.deepEqual(a, go());
  assert.ok(a.filter(v => v === 'back').length <= 2 * (GLANCE.long * 60 + 1)); assert.ok(!run(createDeeds(), 20, { ...easy, behind: NaN }).includes('back'), 'nothing breaks'); assert.ok(!run(createDeeds(), 20, { ...easy, behind: 2 }).includes('back'), 'too near to turn his head');
});
test('trouble ends it in the same frame, and it takes its time to come again', () => {
  for (const bad of [{ margin: 0.3 }, { load: 2 }, { tube: 0.5 }, { high: true }, { thumb: 1 }, { rides: false }]) { const d = createDeeds(); assert.equal(run(d, 2.5, { ...easy }).at(-1), 'trim'); assert.equal(d.step(1 / 60, { ...easy, ...bad }), '', JSON.stringify(bad)); assert.ok(run(d, CALM.easy - 0.1, { ...easy }).every(v => !v)); }
});
test('he cheers once after a good ride that he ended standing, and after no other', () => {
  const d = createDeeds(), a = run(d, 6, { ...easy, ended: 'end', secs: 12 }), n = a.filter(v => v === 'cheer').length / 60; assert.ok(Math.abs(n - GOOD.long) < 0.1); assert.equal(a.at(-1), '');
  for (const s of [{ secs: 4, ended: 'end' }, { secs: 12, ended: 'swept' }, { secs: 12, ended: 'end', rides: false }]) assert.ok(run(createDeeds(), 6, { ...easy, ...s }).every(v => !v), JSON.stringify(s));
});
test('told again from a replay, half way from one deed to another is not a third', () => {
  for (const a of DEEDS) { assert.equal(toldBy(asNumber(a), 'x'), a); for (const b of DEEDS) if (a !== b) for (const f of [0.25, 0.5, 0.75]) assert.equal(toldBy(asNumber(a) + (asNumber(b) - asNumber(a)) * f, 'x'), 'x', `${a} ${b} ${f}`); } assert.equal(toldBy(undefined), '');
});
