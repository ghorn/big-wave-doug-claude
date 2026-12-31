// A card never shows what one will not get: every spot, craft and person, from every spot one may come from
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, statSync } from 'node:fs';
import { kindAt, placePicture, pictureOf, alone, water, PEOPLE, PEOPLED, PAINTED } from '../src/play/shows.js'; import { places } from '../src/play/places.js'; import { BOATS } from '../src/play/boats.js'; import { listed } from '../src/breaks.js'; import { OPEN } from '../src/places.js'; import { VEHICLES, CRAFTS } from '../src/play/words.js'; import { RIDERS } from '../src/play/riders.js';
const PICS = new URL('../src/play/pics/', import.meta.url), there = n => existsSync(new URL(n + '.webp', PICS)), KINDS = Object.keys(VEHICLES), shown = Object.fromEntries(Object.entries(OPEN).map(([k, p]) => [k, { ...p, hidden: false }])), SPOTS = places(listed(), shown);

test('a spot with somebody in the picture names his craft and him, and the picture is there', () => {
  let n = 0; assert.ok(SPOTS.some(p => p.open) && SPOTS.some(p => !p.open));
  for (const at of SPOTS) for (const kind of KINDS) for (const rider of Object.keys(RIDERS)) for (const p of SPOTS) for (const crafts of [{}, { open: 'surffoil', waves: 'surffoil' }, { [p.key]: 'surf' }]) {
    const kinds = p.wake ? ['surf'] : KINDS, got = kindAt(p, { at, kind, crafts, kinds }), name = placePicture(p, got, rider); n++;
    assert.ok(kinds.includes(got)); assert.ok(there(name), name + ' is missing');
    if (alone(name)) { assert.equal(name, `place-${p.key}-${got}-${rider}`); assert.ok(there(alone(name))); } else { assert.equal(name, 'place-' + p.key); if (p.open) assert.ok(!PEOPLE.includes(rider), `${name} shows nobody, though ${rider} can ride there`); }
  }
  assert.ok(n > 1000);
});
test('a break is shown without anybody', () => { for (const p of SPOTS.filter(p => !p.open)) for (const k of KINDS) for (const r of PEOPLE) assert.equal(placePicture(p, k, r), 'place-' + p.key); });
test('open water means the wing, and the waves give the board back', () => {
  const wave = SPOTS.find(p => !p.open), ocean = SPOTS.find(p => p.key === 'open'), lagoon = SPOTS.find(p => p.key === 'practice'), boat = SPOTS.find(p => p.wake);
  assert.equal(kindAt(ocean, { at: wave, kind: 'surf' }), 'wing'); assert.equal(kindAt(lagoon, { at: wave, kind: 'surf' }), 'wing');
  assert.equal(kindAt(wave, { at: ocean, kind: 'wing', crafts: { waves: 'surf' } }), 'surf'); assert.equal(kindAt(wave, { at: ocean, kind: 'wing' }), 'surf');
  assert.equal(kindAt(ocean, { at: wave, kind: 'surf', crafts: { open: 'wing', [ocean.key]: 'surf' } }), 'surf', 'what he chose there by hand stays');
  assert.equal(kindAt(ocean, { at: ocean, kind: 'surf' }), 'surf'); assert.equal(kindAt(lagoon, { at: ocean, kind: 'surffoil' }), 'surffoil');
  if (boat) { assert.equal(kindAt(boat, { at: ocean, kind: 'wing', kinds: ['surf'] }), 'surf'); assert.equal(kindAt(ocean, { at: boat, kind: 'surf' }), 'wing'); assert.equal(water(boat), 'wake'); }
});
test('every craft and start has the picture of the one who rides', () => {
  for (const r of PEOPLE) for (const k of KINDS) { const g = pictureOf('gear-' + k, r); assert.ok(there(g), g); assert.equal(g, r === 'doug' ? 'gear-' + k : `gear-${k}-${r}`); for (const s of [...VEHICLES[k].starts, ...(k === 'wing' ? ['wave'] : [])]) { const n = pictureOf('start-' + s, r); assert.ok(there(n), n); } }
  for (const r of Object.keys(RIDERS)) assert.ok(there('rider-' + r), r); for (const c of Object.keys(CRAFTS)) assert.ok(there('gear-' + c), c);
  for (const s of ['tow', 'prone']) assert.deepEqual(KINDS.filter(k => VEHICLES[k].starts.length > 1 && VEHICLES[k].starts.includes(s)), ['surf'], 'its picture shows a surfboard, so no other craft may offer it as a choice');
});
test('every boat is on its card in the paint of the one who rides, small and large; without one it is Doug\'s', () => { for (const k of Object.keys(BOATS)) { for (const r of PAINTED) { const n = pictureOf('craft-' + k, r); assert.equal(n, r === 'doug' ? 'craft-' + k : `craft-${k}-${r}`); assert.ok(there(n) && there('large/' + n), n); } assert.equal(pictureOf('craft-' + k, 'eleanor'), 'craft-' + k); } });
test('the pictures with somebody in them stay small', () => { for (const [k, kinds] of Object.entries(PEOPLED)) for (const c of kinds) for (const r of PEOPLE) assert.ok(statSync(new URL(`place-${k}-${c}-${r}.webp`, PICS)).size < 26000); });
test('the game takes the craft from the same place as the cards', () => { const m = readFileSync(new URL('../src/play/main.js', import.meta.url), 'utf8'); assert.equal(m.split('craftAt(to)').length, 2); assert.equal(m.split('kindAt(p,').length, 2); assert.ok(!/picture\('place-' \+ p\.key\)[^<]*<img/.test(m)); });
