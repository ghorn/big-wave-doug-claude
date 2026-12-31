// The craft of craft.html in the menu: the address a card leads to, and that every craft has its picture and the lines a card needs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, statSync } from 'node:fs'; import { wayTo } from '../../src/play/others.js'; import { CRAFTS } from '../../src/craft/crafts.js';
test('a card takes along what is chosen, and size and wind only where he set them', () => {
  const o = { place: 'steamer', rider: 'ella', stance: -1, size: NaN, wind: NaN }, q = s => Object.fromEntries(new URL(s, 'https://x/').searchParams);
  assert.deepEqual(q(wayTo('ski', o)), { craft: 'ski', place: 'steamer', rider: 'ella', stance: '-1' }); assert.deepEqual(q(wayTo('kayak', { ...o, size: 1.2, wind: 0 })), { craft: 'kayak', place: 'steamer', rider: 'ella', stance: '-1', size: '1.2', wind: '0' }); assert.ok(wayTo('ski', o).startsWith('craft.html?'));
});
test('every craft has a name, a short line and a picture', () => { for (const [k, c] of Object.entries(CRAFTS)) { assert.ok(c.name && c.line && c.line.length < 75, k); const f = new URL(`../../src/play/pics/craft-${k}.webp`, import.meta.url); assert.ok(existsSync(f), `${k}: node tools/craft-cards.mjs ${k}`); assert.ok(statSync(f).size < 20000, k); } });
