// The first page: he and his wave stand in the part of the picture that is free of the name and the cards, and the start that is tried out while the page loads is kept for it. node --test tests/play/title.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { lookAt, FREE, keeper, createShow } from '../../src/play/show.js';
const rider = { rider: { com: [0, 0, 0] } }, at = (cam, p) => { const f = cam.target.map((v, i) => v - cam.eye[i]), l = Math.hypot(...f), flat = Math.hypot(f[0], f[2]), up = [-f[0] * f[1] / flat / l, flat / l, -f[2] * f[1] / flat / l], d = p.map((v, i) => v - cam.eye[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return dot(d, up) / (dot(d, f) / l) / Math.tan(cam.fov * Math.PI / 360); };
for (const [shape, aspect, free] of [['upright', 390 / 844, FREE.tall], ['across', 844 / 390, FREE.wide]]) for (const high of [1.2, 4, 7, 12]) test(`${shape}, a wave ${high} m over him: board, head and crest in the free part`, () => {
  for (let n = 0; n < 3; n++) { const crest = { x: -high, y: high }, cam = lookAt(n, 0.2, rider, { dir: 1, keep: {}, crest: () => crest }, aspect), feet = at(cam, [0, -0.95, 0]), head = at(cam, [0, 0.85, 0]), top = at(cam, [crest.x, crest.y, 0]);
    assert.ok(feet > free[0] - 0.12 && head < free[1] + 0.02, `look ${n}: he is from ${feet} to ${head}`); if (n === 0 || high < 5) assert.ok(top < free[1] + 0.12 && top > 0, `look ${n}: the crest is at ${top}`); }
});
test('what is tried out while loading is kept, goes on until the wave has broken, and no longer than it may', () => {
  const pose = { board: { p: [0, 0, 0], q: [0, 0, 0, 1] }, rider: { com: [0, 0, 0] }, mode: 'stand' }, P = { breaks: 5, start: {} }; let left = 100; const K = keeper(ms => ms ? left-- > 0 : left > 0)(); let t = 2; for (; t < 4; t += 1 / 60) K.push(t, pose); let n = 0; while (K.on(P, t)) { t += 1 / 60; K.push(t, pose); K.did(); n++; }
  assert.ok(n === 100 || t >= 6.5); const f = K.done(P, 2, t, false); assert.ok(f.to <= t && f.from >= 2 && f.to - f.from >= 1.5, JSON.stringify([f.from, f.to]));
  const show = createShow({ field: { wave() {}, def: { scale: 1 }, s: { size: 1 } }, air() {} }), plan = { ...P, film: f }; show.seed(plan); assert.equal(show.tape, f.tape); assert.equal(plan.film, null, 'the player does not carry it about');
});
