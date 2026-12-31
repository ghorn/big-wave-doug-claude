// The waterline that a wave runs to (beach in src/breaks.js) against the map of the ground.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib';
import { readFloor } from '../tools/floor.mjs'; import { SeaFloor, addFloor } from '../src/floor.js'; import { BREAKS } from '../src/breaks.js'; import { WaveField } from '../src/field.js';
const raw = f => readFileSync(new URL('../data/' + f, import.meta.url));
test('at Waimea Bay the shore break lies in the water: no lip falls behind a strip of dry sand', () => {
  const data = readFloor(), b = gunzipSync(raw('floor-waimea.bin.gz')); addFloor(data, JSON.parse(raw('floor-waimea.json')), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); const F = new SeaFloor(data, 'waimea'), line = z => WaveField.prototype.shoreX.call({ def: BREAKS.waimea }, z);
  for (let z = 120; z <= 350; z += 5) { let x = 450; while (F.height(x, z) < 0) x += 0.5; const d = x - line(z); assert.ok(d > -1 && d < 11, `z ${z}: still water ends at ${x}, the line is ${d.toFixed(1)} m seaward of it`); }
});
