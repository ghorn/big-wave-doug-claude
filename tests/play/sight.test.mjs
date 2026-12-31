// The question whether he is seen (camera.js sees()) is put in two halves, one in each of two pictures: together they are the whole question, and whoever was hidden is asked for in full.
import test from 'node:test'; import assert from 'node:assert/strict'; import { field, random } from './helpers.mjs'; import { PlayCamera } from '../../src/play/camera.js';
test('two halves make the whole', () => {
  const F = field('pipeline'), C = new PlayCamera(F), r = random(3), w = F.wave(4); let asked = 0; const water = F.water; C.field = { __proto__: F, water: (...a) => { asked++; return water.apply(F, a); } }; let seen = 0, hidden = 0;
  for (let i = 0; i < 400; i++) { const t = w.T + 4 * r(), z = -20 + 40 * r(), x = F.crestX(w, z, t), p = [x + 6 * r(), 0.5 + 2 * r(), z], e = [x + 14 * r(), 0.5 + 6 * r(), z + 16 * (r() - 0.5)], all = C.sees(...e, p, t), halves = [0, 1].map(h => { asked = 0; const s = C.sees(...e, p, t, h); assert.ok(asked <= 17, `${asked} places`); return s; }); assert.equal(halves[0] && halves[1], all); all ? seen++ : hidden++; }
  assert.ok(seen > 40 && hidden > 40, `${seen} seen, ${hidden} hidden`);
});
