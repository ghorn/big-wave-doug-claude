// The game's benchmark: the page's time is charged to the part that spends it, and only to that one.
import { test } from 'node:test'; import assert from 'node:assert'; import { clockwork, report } from '../src/play/measure.js';
test('every millisecond is counted once, and everything is put back', () => {
  let t = 0; const field = { contact() { t += 3; } }, game = { advance() { t += 2; field.contact(); t += 1; } }, engine = { render() { t += 5; field.contact(); } }, was = [field.contact, game.advance, engine.render], c = clockwork(() => t);
  c.wrap(field, ['contact', 'missing'], 'ocean'); c.wrap(game, ['advance'], 'ride'); c.wrap(engine, ['render'], 'draw'); game.advance(); assert.equal(c.sum.ride, 0, 'outside a frame nothing counts'); t = 0;
  c.frame(() => { t += 1; game.advance(); engine.render(); t += 4; }); assert.deepEqual([c.sum.page, c.sum.ride, c.sum.ocean, c.sum.draw], [5, 3, 3, 8]); assert.equal(Object.values(c.sum).reduce((a, b) => a + b), t);
  assert.throws(() => c.frame(() => { throw new Error('x'); })); c.off(); assert.deepEqual([field.contact, game.advance, engine.render], was);
});
test('the table of compared options lines up, most saved first', () => {
  const row = (kind, name, a, b) => ({ kind, name, a, b, saves: a - b, sure: 0.4 }), r = { test: 'doug-compare-1', key: 'nazare', renderer: 'x', screen: [390, 844], dpr: 3, refresh: 60, version: 'v', took: 60, graphics: { name: 'low', res: 1, w: 1, h: 2 }, origin: 'low, kept on this device', on: { name: 'medium', res: 1.5 }, warm: { fps: 60, p95: 17, cost: 9 }, rows: [row('control', 'Nothing changed', 9, 9), row('switch', 'Small', 9, 8.9), row('switch', 'Large', 9, 4), row('step', 'Sharpness 2', 9, 20)] };
  const t = report(r, true).split('\n'), at = n => t.findIndex(l => l.startsWith(n)); assert.ok(at('Large') < at('Small')); const head = t.find(l => l.includes('without')), l = t[at('Large')]; for (const [h, v] of [['saves', '5.0'], ['+/-', '0.4'], [' with', '9.0'], ['without', '4.0']]) assert.equal(head.indexOf(h) + h.length, l.indexOf(v) + v.length, h); assert.deepEqual(JSON.parse(report(r).split('\n').pop()), r); assert.ok(t.some(l => l === 'measured on: medium, 1.5 pixels a point, whatever is set') && t.some(l => l.startsWith('in the game: low, kept on this device')), 'what it was measured on, and what he plays with');
});
