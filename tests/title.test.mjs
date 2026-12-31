// The ride behind the title goes along its wave and he still stands when the picture ends: with the thumb at rest he went straight for the beach, at Rincon 9 m along in 6 s, and fell 1.7 s later.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
import { atlasFor } from '../src/atlas.js'; import { WaveField } from '../src/field.js'; import { windFor } from '../src/wind.js'; import { createShow } from '../src/play/show.js';
globalThis.fetch = async u => new Response(await readFile(new URL(u))); // the files of the sea, from the disk
for (const [key, gear, size, start, least] of [['rincon', 'funboard' /* the one he is given there */, { size: 1, period: 15, angle: 45, hollow: 0.3, wind: 4, windDir: 180, sets: 1, swell: 0, seed: 1, lull: 180 }, 'tow' /* as the page begins there */, 30]]) test(`the title at ${key}: he rides along the wave`, async () => {
  const field = new WaveField(await atlasFor(key, true), key, size), air = windFor(field), show = createShow({ field, air }); show.use(field, air, { kind: 'surf', start, stance: 1, deep: false, side: 0, aid: 'ride', gear, parts: null }); while (!show.done) show.think(1e4);
  const b = show.best, at = t => b.tape.frame(t).rider.com[2], far = b.plan.dir * (-at(b.from) + at(b.to)); assert.ok(b.long > 8 && b.rest > 8, `shown for ${b.long.toFixed(1)} s, and stands for ${b.rest.toFixed(1)} s more`); assert.ok(far > least, `${far.toFixed(0)} m along the wave`);
});
