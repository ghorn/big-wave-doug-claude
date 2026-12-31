// The picture of the clouds and the map of their shadows, without a chip: what is drawn when, and that no cloud jumps. How they look is tests/browser/clouds.mjs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { SkyMap } from '../src/skymap.js';
const SPAN = 600; // m that one unit of the layer is, as in src/skymap.js
function stand({ cloud = 0.4, wind = 9, windDir = 180, name = 'high' } = {}) {
  const log = { parts: [], maps: 0, made: 0, gone: 0 }; let n = 0; const none = () => {};
  const gl = new Proxy({ createTexture: () => ({ id: ++n }), deleteTexture: () => { log.gone++; }, scissor: (x, y, w, h) => log.parts.push([y, y + h]), texSubImage2D: () => { log.maps++; }, uniform4f: (u, ...v) => { u.v = v; }, uniform1f: (u, v) => { u.v = v; } }, { get: (o, k) => o[k] ?? (/^[A-Z]/.test(k) ? k : none) });
  const e = { gl, q: { name }, L: { sun: [0.5, 0.6, 0.62], p: [0, cloud] }, field: { s: { wind, windDir } }, programs: { clouds: { p: {}, u: {} } }, sky: none, pass: none, under: false, target: (w, h) => { log.made++; return { w, h, t: { id: ++n }, f: {} }; } };
  return { m: new SkyMap(e), e, log };
}
const EYE = [0, 2, 0], uses = m => { const u = { uShift: {}, uOld: {} }; m.use(u); return [u.uShift.v, u.uOld.v]; };
// Which point of the layer stands in a given direction in the picture that is shown: where the picture was made plus how far it is shifted.
const shown = m => { const [s, old] = uses(m); return { now: [m.now.at[0] + s[0], m.now.at[1] + s[1]], was: [m.next.at[0] + s[2], m.next.at[1] + s[3]], s, old }; };

test('drawn whole once, then a few rows a frame', () => {
  const { m, log } = stand(); m.step(100, EYE, 0, 0); assert.deepEqual(log.parts, [[0, 1536]]); assert.equal(log.maps, 1);
  let most = 0, frames = 0, rounds = 0; for (let i = 1; i < 60 * 240; i++) { log.parts.length = 0; const a = m.now; m.step(100 + i / 60, EYE, 0, 0); assert.ok(log.parts.length <= 1); for (const [from, to] of log.parts) { frames++; most = Math.max(most, to - from); } if (m.now !== a) rounds++; }
  assert.ok(rounds >= 2, 'fresh pictures: ' + rounds); assert.ok(most <= 32, 'rows in a frame: ' + most); assert.ok(frames <= (rounds + 1) * 48);
});

test('a cloud never jumps', () => {
  for (const o of [{}, { wind: 25, windDir: 40 }, { wind: -12 }, { wind: 0 }]) {
    const { m } = stand(o), dt = 1 / 60; m.step(100, EYE, 0, 0); let last = shown(m), a = [...m.at], light = m.lit, turns = 0;
    for (let i = 1; i < 60 * 200; i++) {
      const now = m.now; m.step(100 + i * dt, EYE, 0, 0); const s = shown(m), go = [m.at[0] - a[0], m.at[1] - a[1]]; a = [...m.at];
      if (m.now === now) for (const c of [0, 1]) assert.ok(Math.abs(s.now[c] - last.now[c] - go[c]) < 1e-9, 'it goes with the wind and no faster');
      else { turns++; assert.equal(s.old, 1, 'the new picture begins unseen'); for (const c of [0, 1]) { assert.ok(Math.abs(s.was[c] - last.now[c] - go[c]) < 1e-9, 'the old one goes on'); assert.ok(Math.abs(s.now[c] - s.was[c]) < 1e-9, 'each cloud is in the same place in both'); } }
      assert.ok(Math.hypot(s.s[0], s.s[1]) < 0.61, 'never looked up beside the picture'); assert.ok(s.old <= last.old + 1e-9 || s.old === 1); assert.ok(Math.abs(m.lit - light) < 0.03, 'nor does the light: ' + (m.lit - light)); light = m.lit; last = s;
    }
    if (o.wind !== 0) assert.ok(turns, 'it was changed at least once');
  }
  const { m } = stand(); m.step(500, EYE, 0, 0); const p = [...m.at], q = m.lit; m.step(900, EYE, 0, 0); m.step(500, EYE, 0, 0); assert.deepEqual([...m.at], p, 'the same moment, the same sky'); assert.ok(Math.abs(m.lit - q) < 0.02);
  m.step(500, [300, 2, 0], 0, 0); assert.ok(Math.abs(m.at[0] - p[0] - 300 / SPAN) < 1e-9, 'who moves passes them');
});

test('a new hour or place at once, a leap in time never whole, another quality gives the memory back', () => {
  const { m, e, log } = stand(); m.step(100, EYE, 0, 0); m.step(100.02, EYE, 0, 0); const whole = () => log.parts.filter(([a, b]) => b - a > 32).length; log.parts.length = 0;
  e.L = { sun: [0.7, 0.2, 0.68], p: [0, 0.3] }; m.dirty = true; m.step(100.04, EYE, 0, 0); assert.equal(whole(), 1); assert.equal(m.off[0], 0); assert.equal(m.old, 0);
  log.parts.length = 0; m.step(2500, EYE, 0, 0); for (let i = 1; i < 200; i++) m.step(2500 + i / 60, EYE, 0, 0); assert.equal(whole(), 0, 'after a leap'); assert.ok(log.parts.length >= 48, 'but a fresh one is made'); assert.ok(Math.hypot(m.at[0] - m.now.at[0], m.at[1] - m.now.at[1]) < 0.3, 'and it is the right one');
  const [a, b] = [log.made, log.gone]; e.q = { name: 'low' }; m.step(2504, EYE, 0, 0); assert.equal(log.made - a, 2); assert.equal(log.gone - b, 2); assert.equal(m.now.w, 768); assert.deepEqual(log.parts.at(-1), [0, 768]);
});

test('a change of light while the eye is under water: the shadows once, the sky when he comes up', () => {
  const { m, e, log } = stand(); m.step(100, EYE, 0, 0); e.under = true; e.L = { sun: [0.7, 0.3, 0.64], p: [0, 0.3] }; m.dirty = true; log.parts.length = 0; log.maps = 0;
  for (let i = 1; i <= 120; i++) m.step(100 + i / 60, EYE, 0, 0); assert.equal(log.maps, 1, 'maps made in 120 frames'); assert.equal(log.parts.length, 0);
  e.under = false; m.step(102.1, EYE, 0, 0); assert.deepEqual(log.parts, [[0, 1536]]); assert.equal(log.maps, 1); m.step(102.2, EYE, 0, 0); assert.equal(log.parts.length, 1);
});
