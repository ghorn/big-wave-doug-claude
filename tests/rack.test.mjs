import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { RACKED } from '../src/play/rack.js'; import { RIDERS } from '../src/play/riders.js'; import { mark } from '../tools/board-pictures.mjs';
const pics = new URL('../src/play/pics/', import.meta.url), has = f => existsSync(new URL(f, pics));
test('the boards in the rack are painted as those in the water: after a change of paint run tools/board-pictures.mjs', () => { const j = JSON.parse(readFileSync(new URL('rack.json', pics))); assert.equal(j.paint, mark()); assert.deepEqual(j.riders, RACKED); });
test('whoever rides surfboards has a rack and a picture for every card of the Board page', () => {
  assert.deepEqual(RACKED, Object.keys(RIDERS).filter(k => !RIDERS[k].craft));
  for (const r of RACKED) { assert.ok(has(`rack-${r}.webp`), 'rack ' + r); if (r === 'doug') continue; for (const n of ['gear-surf', 'gear-surffoil', 'gear-wing']) for (const d of ['', 'large/']) assert.ok(has(`${d}${n}-${r}.webp`), `${d}${n}-${r}`); for (const n of ['prone', 'tow', 'stand', 'kneel', 'wave']) assert.ok(has(`start-${n}-${r}.webp`), `start-${n}-${r}`); }
});
