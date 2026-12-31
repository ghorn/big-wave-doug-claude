import test from 'node:test'; import assert from 'node:assert/strict'; import { suggest, takes, FACE, gearOf } from '../../src/play/parts.js'; import { BREAKS } from '../../src/breaks.js';
test('Steamer Lane: at every size, start and help he gets the longboard, the same one as before he chooses; other places are not touched by it', () => {
  const { scale } = BREAKS.steamer; for (const size of [0.5, 1, 1.45]) for (const start of ['prone', 'tow']) for (const aid of ['learn', 'ride']) { const key = suggest({ kind: 'surf', place: 'steamer', height: FACE.steamer * scale * size, start, aid }); assert.equal(key, 'longboard'); assert.ok(takes('surf', key, start)); assert.equal(gearOf('surf', start, { big: scale * size, easy: true }), key); assert.notEqual(suggest({ kind: 'surf', place: 'pipeline', height: 5, start, aid }), key); }
});
test('Steamer Lane: the face where a ride begins is told as high as measured: 0.8, 1.5 and 2.2 m at 50, 100 and 145%', () => {
  for (const [size, metres] of [[0.5, 0.8], [1, 1.5], [1.45, 2.2]]) assert.ok(Math.abs(FACE.steamer * BREAKS.steamer.scale * size - metres) < 0.1);
});
