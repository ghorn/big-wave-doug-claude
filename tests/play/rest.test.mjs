// A line on a surfboard on a wave that is tapped away. Without a browser: a page of a few pretend elements.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHints } from '../../src/play/hints.js';
const el = () => { const on = new Set(), e = { dataset: {}, kids: [], append: (...k) => e.kids.push(...k), replaceChildren: (...k) => { e.kids = k; }, setAttribute() {}, classList: { toggle: (c, v) => v ? on.add(c) : on.delete(c), contains: c => on.has(c) } }; return e; };
function stage(o = {}) {
  globalThis.document = { createElement: el }; const page = el(), h = createHints(page, { store: { getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); } } }), box = page.kids[0]; let t = 0;
  const s = { hints: h, shown: () => box.kids[1].kids[0], ride: (more = {}) => { h.end(); h.ride('surf', 'one', { dir: 1, now: true, ...more }); }, line: () => box.classList.contains('on') && !box.classList.contains('done') ? box.kids[1].kids[0] : '', shut: () => box.kids[2].onclick(),
    play(secs, { roll = 0, lip = 30, heading = 0.6, speed = 10 } = {}) { const all = new Set(); for (let i = 0; i < secs * 60; i++) { h.frame(t += 1 / 60, { roll, fore: 0, crouch: 0.35, twist: 0, look: null, sheet: 0 }, { mode: 'stand', heading, height: 0, lip, speed, asked: { roll, fore: 0, look: null } }); all.add(s.line()); } all.delete(''); return [...all]; } }; return s;
}
test('a line that is sent away stays away for the ride', () => { const s = stage(), l = 'Push right a moment, along the wave'; s.ride(); s.play(2, { heading: -0.6 }); assert.equal(s.line(), l); s.shut(); assert.equal(s.line(), ''); assert.ok(!s.play(20, { heading: -0.6 }).includes(l)); });
