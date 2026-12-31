// Rincon as it was asked for: a long right he can stay ahead of, a face of 2 to 3 m, breaking where the map has the depth for it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib'; import { createHash } from 'crypto';
import { atlas, field } from './helpers.mjs'; import { places as placesOf, FIRST } from '../src/play/places.js'; import { BREAKS } from '../src/breaks.js'; import { FACE, suggest } from '../src/ride/quiver.js'; import { needAtlas } from '../src/atlas.js'; import { KINDS } from '../src/kinds.js'; import { decodeFloor, SeaFloor } from '../src/floor.js';
const file = f => readFileSync(new URL('../data/' + f, import.meta.url)), raw = f => { const b = gunzipSync(file(f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
atlas.get ||= async f => raw(f); await needAtlas(atlas, 'rincon');
const kinds = KINDS.rincon.kinds.map(k => k.key), mid = v => [...v].sort((a, b) => a - b)[v.length >> 1];
// when the lip lands at each place along the wave
const lands = (f, w, step) => { const L = [], o = {}; for (let z = 0; z <= w.reach; z += step) { let a = w.T - 60, b = w.T + 120; for (let n = 0; n < 40; n++) { const m = (a + b) / 2; f.when(w, z * w.dir, m, o); o.tau < w.td ? a = m : b = m; } L.push([z, (a + b) / 2]); } return L; };

test('rincon: the files belong to their entry', () => {
  const own = JSON.parse(file('sections.json')).own.rincon; assert.equal(createHash('sha256').update(file('sections-rincon.bin.gz')).update(file('flow-rincon.bin.gz')).digest('hex').slice(0, 12), own.id);
});
test('rincon: every wave goes right, and its face is that of a middle-sized break', () => {
  for (const kind of kinds) { const f = field('rincon', { kind }), H = []; for (let i = 2; i < 14; i++) { const w = f.wave(i); assert.equal(w.dir, 1); H.push(0.479 * w.L); } const m = mid(H); if (kind === 'small') assert.ok(m > 1.2 && m < 2.2, `${kind} ${m}`); else assert.ok(m > 2 && m < 3.3, `${kind} ${m}`); }
});
test('rincon: the lip runs along slowly enough to stay ahead of, and long', () => {
  for (const kind of kinds) { const f = field('rincon', { kind }), V = [], secs = []; for (let i = 2; i < 14; i++) { const w = f.wave(i), L = lands(f, w, 10); secs.push(f.breakSeconds(w) - w.td * w.tu); for (let j = 6; j < L.length; j++) V.push(10 / Math.abs(L[j][1] - L[j - 1][1])); }
    assert.ok(mid(V) < 9, `${kind}: ${mid(V)} m/s`); assert.ok(mid(secs) > (kind === 'section' ? 20 : 30), `${kind}: ${mid(secs)} s`); }
});
test('rincon: the usual wave breaks over 2.5 to 4.5 m of water on the map', () => {
  const D = decodeFloor(JSON.parse(file('floor-rincon.json')), raw('floor-rincon.bin.gz')), S = new SeaFloor(D, 'rincon'), f = field('rincon', { kind: 'point', sets: 0 }), w = f.wave(3); let n = 0;
  for (const [z] of lands(f, w, 20)) { let t = w.T; for (let i = 0; i < 8; i++) t -= f.clock(w, z, t).tau * w.tu; const d = -S.height(f.crestX(w, z, t), z); assert.ok(d > 2.5 && d < 4.5, `${d} m at ${z}`); n++; } assert.ok(n > 10);
});
test('rincon: its card says Intermediate, Steamer Lane stays the first place, and he is given the longboard to paddle in and the funboard behind the ski', () => {
  const list = placesOf(), r = list.find(p => p.key === 'rincon'); assert.equal(r.level, 'Intermediate'); assert.equal(FIRST(list), 'steamer');
  for (const start of ['tow', 'paddle']) for (const aid of ['', 'learn']) assert.equal(suggest({ place: 'rincon', height: BREAKS.rincon.scale * FACE.rincon, start, aid }), start === 'paddle' ? 'longboard' : 'funboard'); // paddled: why, stands at STOOD in src/ride/quiver.js
});
