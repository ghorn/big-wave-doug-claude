// When the first line of all comes on a surfboard, without a browser: a page of a few pretend elements
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHints } from '../../src/play/hints.js';
const el = () => { const set = new Set(), e = { dataset: {}, kids: [], append: (...k) => e.kids.push(...k), replaceChildren: (...k) => { e.kids = k; }, setAttribute() {}, classList: { toggle: (c, on) => on ? set.add(c) : set.delete(c), contains: c => set.has(c) } }; return e; };
function stage() {
  globalThis.document = { createElement: el }; const o = {}, page = el(), h = createHints(page, { store: { getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); } } }), box = page.kids[0]; let t = 0; h.ride('surf', 'one', { dir: 1 });
  return (secs, roll) => { const all = new Set(); for (let i = 0; i < secs * 60; i++) { h.frame(t += 1 / 60, { roll, fore: 0, crouch: 0.35, twist: 0, look: null, sheet: 0 }, { mode: 'stand', heading: 0.6, height: 0, lip: 30 }); if (box.classList.contains('on')) all.add(box.kids[1].kids[0]); } return [...all]; };
}
test('he is asked for a turn when he has come round from the rope, not before', () => { const play = stage(); assert.deepEqual(play(1.3, 0), []); assert.ok(play(1, 0).includes('To turn: tap right, then let go')); });
test('who pushes already is told at once to let go', () => { const play = stage(); play(0.5, 0); assert.ok(play(0.6, 0.9).includes('Good. Now let go')); });
