// A cut (the replay begins, a new ride): whoever holds something (Laird holds nothing) stands there with it at once. His hand does not come flying from where the last picture was.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Figure, BI } from '../src/play/body.js'; import { RIG } from '../src/play/doug.js';
const who = R => { const f = Object.create(Figure.prototype); Object.assign(f, { gl: null, rig: { ...(R.way.small || RIG), way: R.way }, moods: { calm: R.moods.calm }, stance: 1, eye: [0.06, 1.67, 0.03], m: new Float32Array(BI.heldL * 12 + 12), ca: new Float32Array(400), cb: new Float32Array(300), mood: { ...R.moods.calm }, last: null }); f.keep = R.keep ? R.keep(null) : null; return f; };
const at = (x, t) => ({ q: [0, 0, 0, 1], hips: [x, 0.8, 0], feet: [[x + 0.3, 0, 0], [x - 0.32, 0, 0]], crouch: 0.2, mode: 'stand', beat: 1 / 60, t });
for (const n of ['ryan', 'ella', 'fabriel', 'thomas']) test(n, async () => {
  const f = who(await import(`../src/play/${n}.js`)); for (let t = 0; t < 2; t += 1 / 60) f.place(at(0, t));
  for (const back of [90, -90]) { const a = f.place(at(back, 50 + back)), A = { R: [...a.joints.R.grip], L: [...a.joints.L.grip] }, b = f.place(at(back, 50 + back + 1 / 60)); for (const S of ['R', 'L']) { const d = Math.hypot(...A[S].map((v, i) => v - b.joints[S].grip[i])); assert.ok(d < 0.15, `${S}: ${d.toFixed(2)} m`); } }
});
