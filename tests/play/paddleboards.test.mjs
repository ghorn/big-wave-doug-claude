// The board suggested for paddling in has waves of its own, at every size of the slider (src/play/paddles.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { suggest, FACE, takes } from '../../src/ride/quiver.js'; import { LIST, WAYS } from '../../src/play/paddles.js'; import { BREAKS } from '../../src/breaks.js';
test('the board suggested for paddling in has listed waves', () => {
  for (const place of ['rincon', 'steamer']) for (const [key, L] of Object.entries(LIST[place])) { assert.ok(takes('surf', key, 'prone'), key); for (const [size, list] of Object.entries(L)) { assert.ok(list.length >= 5, `${place} ${key} ${size}`); for (const [w, way] of list) assert.ok(w > 0 && WAYS[way]); assert.deepEqual(list.map(([w]) => w), list.map(([w]) => w).sort((a, b) => a - b));
    for (const aid of ['learn', 'own']) { const on = suggest({ kind: 'surf', place, height: BREAKS[place].scale * size / 100 * (FACE[place] || 0.4), start: 'prone', aid }); assert.equal(on, 'longboard', `${place} ${size} ${aid}`); assert.ok(L && LIST[place][on][size]); } } }
});
