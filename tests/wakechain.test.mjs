// The rope behind the ski and the way its driver takes: src/play/ropechain.js, src/play/skiaway.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { field, atlas } from './helpers.mjs'; import { decodeAtlas } from '../src/atlas.js'; import { createChain, CHAIN, ROPES } from '../src/play/ropechain.js'; import { createAway } from '../src/play/skiaway.js'; import { CONTACT, FLOW } from '../src/field.js';
const flat = (P, n, O) => O.fill(0, 0, 3 * n), long = p => { let l = 0; for (let j = 3; j < p.length; j += 3) l += Math.hypot(p[j] - p[j - 3], p[j + 1] - p[j - 2], p[j + 2] - p[j - 1]); return l; };
// 2 s behind a ski at 17 m/s with the hands apart m from the post, then s seconds free
const run = (dt, apart, s, C = createChain(), see = () => {}) => { let x = 0; for (let n = 1; n <= Math.round((2 + s) / dt); n++) { const t = n * dt; x += 17 * dt; const free = t > 2 + 1e-6; C.step(dt, { a: [x, 1, 0], b: free ? null : [x - apart, 1.25, 0], water: flat, back: [-1, 0, 0] }); see(t, free, C, x); } return C; };
test('taut it is a line with a slight sag, and slack it hangs', () => {
  const low = apart => { const C = run(1 / 60, apart, 0); let m = 9; for (let i = 0; i < ROPES; i++) m = Math.min(m, C.points[3 * i + 1]); return 1 - m; };
  assert.ok(low(8.4) < 0.45, 'taut ' + low(8.4)); assert.ok(low(7.6) > low(8.4) + 0.15, 'slack ' + low(7.6));
});
test('its ends are where the ski and his hands are, and it is as long as it is', () => {
  run(1 / 60, 8.2, 4, undefined, (t, free, C, x) => { const p = C.points; assert.ok(p.every(Number.isFinite)); assert.equal(p[0], x); if (!free) { assert.equal(C.b[0], x - 8.2); assert.equal(C.b[1], 1.25); } if (t > 0.1) assert.ok(long(p) < CHAIN.long * 1.12, `${t}: ${long(p)}`); });
});
test('let go, the handle falls, strikes the water, and is towed away behind the ski', () => {
  let low = 9, hi = 0; const C = run(1 / 60, 8.2, 5, undefined, (t, free, c, x) => { if (t > 3.2) { low = Math.min(low, c.b[1]); hi = Math.max(hi, c.b[1]); const back = x - c.b[0]; assert.ok(back > 5 && back < 9.5, `${t}: ${back}`); } });
  assert.ok(C.free); assert.ok(C.hits >= 2, 'strikes ' + C.hits); assert.ok(low > -0.6 && low < 0.15, 'low ' + low); assert.ok(hi < 1.9, 'high ' + hi);
});
test('the same every time, and nearly the same whatever the pictures do', () => {
  const a = run(1 / 60, 8.2, 3), b = run(1 / 60, 8.2, 3); assert.deepEqual([...a.points], [...b.points]); const c = run(1 / 30, 8.2, 0.4), d = run(1 / 60, 8.2, 0.4); assert.ok(Math.hypot(c.b[0] - d.b[0], c.b[1] - d.b[1]) < 0.8);
});
test('taken in, it is as short as they have it', () => { const C = run(1 / 60, 8.2, 2), x = 17 * 4; for (let i = 0; i < 180; i++) C.step(1 / 60, { a: [x, 1, 0], share: Math.max(0.1, 1 - i / 150), water: flat }); assert.ok(long(C.points) < 2, 'm ' + long(C.points)); });
test('taken in over the sled, the handle is lifted and not thrown', () => { for (const slow of [4, 8, 14]) for (const hz of [30, 60]) { const C = createChain(), q = [0, 0, 0, 1]; let x = 0, top = 0; for (let i = 0; i < 8 * hz; i++) { const t = i / hz, go = t < 3 ? 17 : slow; x += go / hz; C.step(1 / hz, { a: [x - 1.1, 1, 0], b: t < 1 ? [x - 9.5, 1, 0] : null, share: t < 3 ? 1 : Math.max(0.1, 1 - (t - 3) * 0.4), water: flat, p: [x, 0.3, 0], q, back: [-1, 0, 0] }); if (t > 3) top = Math.max(top, C.b[1]); } assert.ok(top < 2, `to ${slow} m/s, ${hz} pictures a second: the handle ${top.toFixed(1)} m high`); } });
const raw = f => { const b = gunzipSync(readFileSync(new URL('../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, own = p => { if (atlas.info.own?.[p]) (atlas.own ||= {})[p] ||= decodeAtlas(atlas.info.own[p], raw(`sections-${p}.bin.gz`), raw(`flow-${p}.bin.gz`)); };
// A man who rides on in front of a wave, the ski 10 m ahead of him
for (const place of ['mavericks', 'sunset']) test(`${place}: the driver gets out of his way, not under the lip`, () => {
  own(place); const F = field(place, {}), out = new Float64Array(CONTACT.stride), fl = new Float64Array(FLOW.stride); let t = 700; const at = (x, z) => { F.contactMany(new Float64Array([x, 1e3, z]), t, out, 1, 0.5, fl); return out[0]; }, best = [0, -9];
  for (let x = -200; x < 200; x += 8) { const y = at(x, 100); if (y > best[1]) { best[0] = x; best[1] = y; } } const x0 = best[0] + 25, k = { x: x0 + 9, y: at(x0 + 9, 107), z: 107, h: 0.66, go: 17 }, y0 = at(x0, 100) + 1, same = [];
  for (let n = 0; n < 2; n++) { t = 700; const m = { p: [x0, y0, 100], v: [10, 0, 8], eye: null }, A = createAway(F); A.start(k, 1); let near = 99, was = 0, last = [k.x, k.y, k.z];
    for (let i = 0; i < 480; i++) { t += 1 / 60; m.p[0] += m.v[0] / 60; m.p[2] += m.v[2] / 60; A.run(1 / 60, t, m); const s = A.ski; if (i === 50) assert.ok(Math.abs(s.look) > 0.9, 'he looks back at him, ' + s.look); if (i === 150) assert.ok(Math.abs(s.look) < 1.05, 'he looks where he goes, ' + s.look); assert.ok(Math.abs(s.look - was) < 0.25, 'his head jumps'); was = s.look; const leap = Math.hypot(s.x - last[0], s.y - last[1], s.z - last[2]); near = Math.min(near, Math.hypot(s.x - m.p[0], s.z - m.p[2])); assert.ok(leap < 0.75, `${i}: a leap of ${leap} m`); last = [s.x, s.y, s.z]; at(s.x, s.z); assert.ok(!(out[CONTACT.roof] < 1e9), 'under the lip'); }
    assert.ok(near > 6, 'near ' + near); assert.ok(Math.hypot(last[0] - m.p[0], last[2] - m.p[2]) > 60, 'far'); assert.ok(last[2] > m.p[2], 'to the side where the wave is whole'); same.push(last.join()); }
  assert.equal(same[0], same[1]);
});
