// On the wing no hand, forearm or upper arm is in anybody's head: the wing held in every way the ride allows, either foot in front, and through gybes. Measured on the figure as it is drawn, from its own joints to an egg that is his head.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as B from '../src/play/body.js'; import { Gear } from '../src/play/gear.js'; import { createRide, neutral } from '../src/ride/index.js'; import { flat, steady } from '../src/ride/synthetic.js';
import { figureFor } from './figure.mjs';
const { qrot, qconj, BI } = B, STEP = 1 / 60, sub = (a, b) => a.map((v, i) => v - b[i]), len = v => Math.hypot(...v);
const HEAD = { c: [0.014, 0.093, 0], half: [0.105, 0.115, 0.078] }, PARTS = [['hand', 'wrist', 'grip', 0, 0.040], ['forearm', 'elbow', 'wrist', 0, 0.038], ['upper arm', 'shoulder', 'elbow', 0.35, 0.045]]; // middle and half axes seen from the joint of the head, how thick an arm is
export function room(s, size = 1) { let least = [9, '']; const q = qconj(s.q[BI.head]), H = s.head; for (const S of ['R', 'L']) for (const [name, a, b, from, r] of PARTS) for (let i = 0; i <= 12; i++) { const f = from + (1 - from) * i / 12, A = s.joints[S][a], C = s.joints[S][b], p = A.map((v, k) => v + (C[k] - v) * f), e = qrot(q, sub(p, H)).map((v, k) => v / size - HEAD.c[k]), n = Math.hypot(...e.map((v, k) => v / HEAD.half[k])), d = (n < 1e-3 ? -0.08 : len(e) * (1 - 1 / n) - r); if (d < least[0]) least = [d, name + ' ' + S]; } return least; }
const WAYS = []; for (const stance of [1, -1]) for (const tilt of [-1, 0, 1]) for (const yaw of [-1, 1]) for (const sheet of [0, 1]) for (const gybe of [false, true]) WAYS.push({ stance, tilt, yaw, sheet, gybe });
const rides = WAYS.map(w => { const r = createRide({ kind: 'wing', ocean: flat(), air: steady(9, 0, 0), stance: w.stance }), I = neutral(), h = 1.35 * w.stance, film = []; I.look = h; I.sheet = 0.6; I.assist = { G: 1, B: 1, H: 1, S: 0.6 }; r.reset({ x: 0, y: 0.4, z: 0, heading: h, speed: 7, start: 'stand', t: 0 }); let fell = Infinity;
  for (let t = 0; t < (w.gybe ? 13 : 7); t += STEP) { if (t > 2) { I.sheet = w.sheet; I.wingTilt = w.tilt; I.wingYaw = w.yaw; } if (w.gybe) I.look = w.stance * Math.max(-1.5, 1.35 - Math.max(0, t - 4) * 0.9); r.step(t, STEP, I); const pose = structuredClone(r.pose()); if (pose.mode !== 'stand') { fell = t; break; } film.push([t, pose]); }
  return { w, film: film.filter(([t]) => t < fell - 2) }; }); // what comes in the last two seconds before he falls belongs to the fall
const RIDERS = ['thomas', 'ryan', 'laird', 'fabriel', 'ella', 'doug'];
for (const rider of RIDERS) test(`${rider}: no arm in the head on the wing, held in every way and through gybes`, async () => {
  const f = await figureFor(rider); let least = 9, where = '', inside = 0, all = 0, off = 0, n = 0;
  for (const { w, film } of rides) { const g = new Gear({ kind: 'wing', stance: w.stance }); g.man = { rider, rig: f.rig, place() {}, solved: null }; f.last = null; let k = 0;
    for (const [t, pose] of film) { const front = pose.rider.front ?? w.stance; g.stand(front); g.update(pose, { dt: STEP, t, wind: [2, 0, 0], rest: 0 }); f.stance = front; const o = g.to; f.solved = f.pose({ ...o }); if (!o.bar) continue; const [d, what] = room(f.solved); all++; if (d < 0) inside++; if (d < least) { least = d; where = `${what} at ${t.toFixed(2)} s, ${JSON.stringify(w)}`; } if (!w.gybe && t > 2.5 /* he has put his feet right by then */) { n++; for (const i of [0, 1]) if (len(sub(f.solved.joints[(front > 0) === (i === 0) ? 'L' : 'R'].grip, o.hands[i])) > 0.06) off++; } } }
  assert.ok(least > -0.035, `${rider}: ${(least * 100).toFixed(1)} cm, ${where}`); // a gybe may brush him for a frame or two
  assert.ok(inside <= all * 0.001, `${rider}: in the head in ${inside} of ${all} pictures`);
  assert.ok(off < 2 * n * 0.02, `${rider}: a hand is off its handle in ${off} of ${2 * n}`);
});
