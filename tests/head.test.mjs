// Heads and hair: whatever he looks at, a head turns no faster than a neck does, and a tail of hair swings without a jump and keeps its length.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aim, solve, Figure, qrot, qaxis } from '../src/play/body.js';
import { RIG as rig } from '../src/play/doug.js';
import { way } from '../src/play/ella.js';
const sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), deg = 180 / Math.PI, turn = (p, q) => 2 * Math.acos(Math.min(1, Math.abs(dot(p, q)))) * deg;

test('something that passes behind his neck turns his head round, and does not snap it over', () => {
  const run = nods => { let was = null, worst = 0, last = null; for (let i = 0; i < 180; i++) { const a = i / 180 * 6.28318, pose = { mode: 'stand', q: [0, 0, 0, 1], hips: [0, 0.8, 0], feet: [[0.3, 0, 0], [-0.3, 0, 0]], t: i / 60, head: [12 * Math.cos(a), 1.4, 12 * Math.sin(a)] }, s = solve(rig, { ...aim(rig, pose, 1), was, most: 0.2, nods }), h = s.nods; if (last) worst = Math.max(worst, turn(h, last)); last = h; was = { R: s.joints.R.side, L: s.joints.L.side, head: h }; } return worst; };
  const free = run(9), held = run(0.01 + 10 / 60); console.log(`# the head turns at most ${held.toFixed(0)} degrees a frame, ${free.toFixed(0)} without`); assert.ok(free > 60); assert.ok(held < 11);
});
test('her hair under water: no jump while she tumbles, and always its own length', () => {
  const F = Object.create(Figure.prototype), tail = way.tail, L = len(sub(tail.end, tail.at)), up = [0, 0, 0]; let q = [0, 0, 0, 1], worst = 0, last = null; F.ca = new Float32Array(64); F.cb = new Float32Array(64).fill(1e-3); F.wind = [0, 0, 0]; for (let i = 0; i < 16; i++) F.ca[4 * i + 1] = F.cb[3 * i + 1] = 50; F.at = (b, p) => qrot(q, p).map((v, i) => v + up[i]);
  for (let i = 0; i < 900; i++) { q = qaxis([0.6, 0, 0.8], 3.0 * i / 60); F.swing(tail, { t: i / 60, deep: true, wet: 1 }); const T = F.tail; assert.ok(Math.abs(len(T.p) - L) < 1e-6 * 1e3); assert.ok(len(T.turn) < 2.5, `${len(T.turn)}`); if (last) worst = Math.max(worst, len(sub(T.p, last)) / L * deg); last = [...T.p]; }
  console.log(`# the hair swings at most ${worst.toFixed(1)} degrees a frame, ${F.tail.open.toFixed(2)} open`); assert.ok(worst < 12); assert.ok(F.tail.open > 0.95);
});
