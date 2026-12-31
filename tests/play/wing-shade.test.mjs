// The wing as others see it: its shade on the rider, the swing to the other side, and where it lies once let go.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Gear } from '../../src/play/gear.js'; import { SAIL, VEIL, HALF, AREA } from '../../src/play/outline.js'; import { tint, COLOURS } from '../../src/play/wing.js';
const turn = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, v, i) => s + v * b[i], 0)))), side = s => [Math.sin(0.7) * s, 0, 0, Math.cos(0.7)]; // pulls to z or away from it
const pose = (q, p, mode = 'stand') => ({ mode, board: { p: [0, 0, 0], q: [0, 0, 0, 1], deck: [0, 0.1, 0] }, rider: { com: [0, 1, 0], lean: 0, crouch: 0.3, twist: 0, feet: [[0.3, 0.1, 0], [-0.3, 0.1, 0]] }, wing: { p, q, sheet: 0.5 } });
test('a wing that changes sides at once is seen to swing across, and gets there', () => {
  const g = new Gear({ kind: 'wing' }), o = { dt: 1 / 60, t: 0, wind: [0, 0, 8] }, a = side(1), b = side(-1), step = (q, p) => { o.t += o.dt; g.update(pose(q, p), o); return [[...g.sail.q], [...g.sail.p]]; };
  for (let i = 0; i < 30; i++) step(a, [0.2, 1.5, 0.7]); let [q, p] = step(a, [0.2, 1.5, 0.7]); assert.ok(turn(q, a) < 1e-3, 'where the ride has it while nothing jumps');
  const G = new Gear({ kind: 'wing' }), O = { ...o, t: 0 }; for (let i = 0; i < 30; i++) { O.t += O.dt; G.update(pose(b, [0.2, 1.5, -0.7]), O); } const rest = G.sail.p; // where it is drawn for one who had it on that side all along: within reach of his arms, which is not quite where the ride hangs it
  let n = 0; for (; n < 90; n++) { const [Q, P] = step(b, [0.2, 1.5, -0.7]); assert.ok(turn(Q, q) < 0.12, `turned ${turn(Q, q)}`); assert.ok(Math.hypot(...P.map((v, i) => v - p[i])) < 0.12, 'moved'); assert.ok([...Q, ...P].every(Number.isFinite)); q = Q; p = P; } assert.ok(turn(q, b) < 1e-3 && Math.hypot(...p.map((v, i) => v - rest[i])) < 0.02, 'there within a second and a half');
});
test('let go, it comes to lie flat on the water', () => {
  const g = new Gear({ kind: 'wing' }), o = { dt: 1 / 60, t: 0, wind: [0, 0, 8], sea: () => 0.4 }, q = [0.5, 0.5, 0.5, 0.5]; let y = 9, up = 0; for (let i = 0; i < 30; i++) { o.t += o.dt; g.update(pose(q, [0.2, 1.5, 0.7]), o); }
  for (let i = 0; i < 120; i++) { o.t += o.dt; g.update(pose(q, [0.2, 1.5, 0.7], 'swim'), o); const [a, , c] = g.sail.q; up = 1 - 2 * (a * a + c * c); y = g.sail.p[1]; } assert.ok(up > 0.99, `cloth up ${up}`); assert.ok(Math.abs(y - 0.5) < 0.05, `height ${y}`);
});
test('everything it shades uses one outline, and the shade has the colour of the cloth', () => {
  for (const f of ['marks', 'body', 'boards', 'wing']) assert.match(readFileSync(new URL(`../../src/play/${f}.js`, import.meta.url), 'utf8'), /from '\.\/outline\.js'/, f); assert.ok(VEIL.includes(SAIL) && HALF > 1.5 && AREA === 5);
  for (const k in COLOURS) for (const v of tint(k)) assert.ok(v >= 0.06 && v <= 0.4, `${k} ${v}`);
});
