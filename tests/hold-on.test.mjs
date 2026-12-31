// From paddling to going under with the board: his hands have the rails before the board turns, and do not jump there.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Figure, BONES, NC, MOODS } from '../src/play/body.js'; import { RIG } from '../src/play/doug.js';
test('his wrists are on the rails within 0.2 s, wherever the stroke had them', () => {
  const DT = 1 / 60, len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), rails = [[0.35, -0.03, -0.27], [0.35, -0.03, 0.27]];
  for (let n = 0; n < 8; n++) { const f = Object.assign(Object.create(Figure.prototype), { rig: { ...RIG }, moods: MOODS, stance: 1, eye: [0, 0, 0], m: new Float32Array(BONES.length * 12), ca: new Float32Array(NC * 4), cb: new Float32Array(NC * 3), mood: { ...MOODS.calm }, last: null, falls: {} }), P = { hips: [-0.19, 0.16, 0], q: [0, 0, 0, 1], effort: 0.5 }; let t = 0, s; while (t < 1.5 + n * 0.17) s = f.pose({ ...P, mode: 'prone', t: t += DT });
    let was = [s.joints.R.wrist, s.joints.L.wrist], most = 0; for (let i = 0; i < 12; i++) { s = f.pose({ ...P, mode: 'swim', hands: rails, t: t += DT }); const now = [s.joints.R.wrist, s.joints.L.wrist]; now.forEach((p, k) => { most = Math.max(most, len(p, was[k]) / DT); }); was = now; }
    for (const p of rails) assert.ok(Math.min(...was.map(w => len(w, p))) < 0.03, `stroke ${n}: ${was.map(w => w.map(v => v.toFixed(2)))}`); assert.ok(most < 14, `stroke ${n}: ${most.toFixed(1)} m/s`); }
});
