// The hand-over at the ski: the driver turns round and reaches back, the man takes his hand, is swung toward the sled, gets his chest on to it, holds on and slaps it: go. Pictures only: fetch.js decides whether and when.
// Everything here lies in the ski's own space: x to the bow, y up, z to starboard. side: on which side of the ski the man is, 1 starboard, -1 port. u: seconds since their hands met (F.at while F.phase is 'grab').
//   reachOf(hand, give, side): how the driver's back and arm must turn for his hand to be there, for ski.js. createLift(o): the man, step by step, like createClimb of falls.js, for gear.js; createSlip(o) and slipAt(u, side): the same two when their hands slip.
import { add, sub, scale, cross, norm, mixv } from '../math.js';
import { clamp, ss, qrot, qmul, qconj, qaxis } from './body.js';
import { createClimb } from './falls.js';
import { SLED } from './fetch.js';
// The driver as ski.js models him: waist, shoulder, elbow, wrist (z for starboard), and how much farther than the wrist his palm is, m
export const DRIVER = { waist: [-0.12, 0.85, 0], shoulder: [0.055, 1.265, 0.185], elbow: [0.150, 1.035, 0.365], wrist: [0.340, 1.062, 0.338], palm: 0.07 };
const THIGH = [0.06, 0.80, 0.23]; // where he props himself up with the other hand
// How far he turns round, leans back and to the side for it, rad. When they let go; when the man lies there and when he slaps the sled, s
const TURNS = [1.3, 0.85, 0.55]; export const LIFT = { meet: 0.35, lets: 1.05, on: 1.95, slap: 2.2, over: 2.45 };
const from = (a: number[], b: number[]) => { a = norm(a); b = norm(b); const c = cross(a, b), w = 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (w < 1e-5) return [0, 0, 1, 0]; const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
const part = (q: number[], k: number) => { const p = [q[0] * k, q[1] * k, q[2] * k, 1 - k + q[3] * k], l = Math.hypot(...p); return p.map(v => v / l); };
// Where the two hands are: held out open before they meet, then together, back and up with him as he is swung toward the sled
export function handAt(u: number, side: number) { const out = [-0.74, 0.76, 0.74 * side], met = [-0.80, 0.62, 0.74 * side], swung = [-0.98, 0.64, 0.58 * side]; return u < LIFT.meet ? mixv(out, met, ss(0, LIFT.meet, u)) : mixv(met, swung, ss(LIFT.meet, LIFT.lets, u)); }
// Their hands slip: they meet, both pull, the grip slides off, the driver tips back with his arm in the air and holds it out again. When the grip goes, when the man is deepest, and the end, s
export const SLIP = { meet: 0.25, goes: 0.45, deep: 0.78, over: 1.15 };
export function slipAt(u: number, side: number) { const out = [-0.74, 0.76, 0.74 * side], met = [-0.80, 0.62, 0.74 * side], pull = [-0.74, 0.74, 0.66 * side], up = [-0.50, 1.36, 0.42 * side]; return u < SLIP.meet ? mixv(out, met, ss(0, SLIP.meet, u)) : u < SLIP.goes ? mixv(met, pull, ss(SLIP.meet, SLIP.goes, u)) : mixv(mixv(pull, up, ss(SLIP.goes, SLIP.goes + 0.16, u)), out, ss(SLIP.goes + 0.28, SLIP.over, u)); }
export function reachOf(hand: number[], give: number, side: number) {
  const s = side < 0 ? -1 : 1, D = DRIVER, k = clamp(give, 0, 1), [turn, back, lean] = TURNS;
  // from the hips: round toward the man, then back and over to his side
  const whole = qmul(qaxis([0, 0, 1], back), qmul(qaxis([1, 0, 0], lean * s), qaxis([0, 1, 0], -turn * s))), trunk = part(whole, k), A = arm(hand, s, trunk, k, [0, -1, 0.3 * s]), B = arm([THIGH[0], THIGH[1], -s * THIGH[2]], -s, trunk, k, [-0.6, -0.4, -s]);
  return { trunk, upper: A.upper, fore: A.fore, upper2: B.upper, fore2: B.fore, side: s, k, turn: turn * s * k, palm: A.palm, rest: B.palm }; // palm, rest: where his two hands really come to when k is 1
}
// One arm, as it hangs on the turned trunk, bent so that its palm is at hand: the turns of its upper and its lower half, each before the turn of the trunk; down: where the elbow points
function arm(hand: number[], s: number, trunk: number[], k: number, down: number[]) { const D = DRIVER, m = (p: number[]) => [p[0], p[1], p[2] * s], S = m(D.shoulder), E = m(D.elbow), W = m(D.wrist), h = add(D.waist, qrot(qconj(trunk), sub(hand, D.waist)));
  const a = Math.hypot(...sub(E, S)), b = Math.hypot(...sub(W, E)) + D.palm, to = sub(h, S), d = clamp(Math.hypot(...to), 0.25, 0.985 * (a + b)), n = norm(to), x = (a * a - b * b + d * d) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x)), q = down[0] * n[0] + down[1] * n[1] + down[2] * n[2], bend = norm(sub(down, scale(n, q)));
  const elbow = add(S, add(scale(n, x), scale(bend, y))), palm = add(S, scale(n, d)), upper = part(from(sub(E, S), sub(elbow, S)), k), fore = from(qrot(qconj(upper), sub(W, E)), qrot(qconj(upper), sub(palm, elbow)));
  return { upper, fore: part(fore, k), palm: add(D.waist, qrot(trunk, sub(palm, D.waist))) }; }
// The man. step(dt, { p, q, water }): the ski itself, not the sled. size: his, as in createClimb. It returns what createClimb returns; hands [front, back] of his, either may be null.
export function createLift({ hips, q: facing, stance = 1, size = 1, ...rest }: Lifted = {}) {
  let climb = null as ReturnType<typeof createClimb> | null, side = 0, start = null as number[] | null, u = 0; const L = { u: 0, side: 0, done: false, step(dt: number, { p = [0, 0, 0], q = [0, 0, 0, 1], water = p[1] }: { p?: number[]; q?: number[]; water?: number } = {}): Climbing {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1); u = L.u += dt; const at = (v: number[]) => add(p, qrot(q, v)), own = (v: number[]) => qrot(qconj(q), sub(v, p)); if (!side) { start = own(hips!); side = L.side = start[2] < 0 ? -1 : 1; climb = createClimb({ hips, q: facing, stance, size, ...rest, time: LIFT.on }); }
    const C = climb!.step(dt, { p: at(SLED), q, water }), h = reachOf(handAt(u, side), 1, side).palm, sea = clamp(water - p[1], -0.4, 0.3);
    // First with his chest up beside the stern, then swung back and up, half on the sled when they let go
    const near = [-1.62 + 0.10 * (1 - size), sea - 0.16, 1.02 * side], half = [-2.12, 0.02, 0.66 * side], mine = u < LIFT.meet ? mixv([start![0], Math.min(start![1], sea - 0.10), start![2]], near, ss(0, LIFT.meet, u)) : mixv(near, half, ss(LIFT.meet, LIFT.lets, u)), k = 1 - ss(LIFT.lets - 0.15, LIFT.lets + 0.45, u), w = k * ss(0, 0.15, u);
    if (w > 0) { const steep = qmul(q, qmul(qaxis([0, 1, 0], side * 0.30), qaxis([0, 0, 1], 0.75 - 0.45 * ss(LIFT.meet, LIFT.lets, u)))), d = C.q[0] * steep[0] + C.q[1] * steep[1] + C.q[2] * steep[2] + C.q[3] * steep[3], m = C.q.map((v, i) => (d < 0 ? -v : v) * (1 - w) + steep[i] * w), l = Math.hypot(...m); C.q = m.map(v => v / l); C.hips = mixv(C.hips, at(mine), k); C.feet = null; }
    // which of his two hands is the one next to the ski: he looks forward, so on port it is the right one; body.js counts front and back
    const next = (side < 0) === (stance < 0) ? 0 : 1, H = C.hands ? [...C.hands] : [null, null]; if (u < LIFT.lets) { H[next] = at(h); H[1 - next] = u > 0.75 ? H[1 - next] : null; C.hands = H; }
    if (C.mode === 'prone' || climb!.done) { const loop = (i: number) => at([SLED[0] + 0.77 * size, SLED[1] + 0.20, ((i === 0) === (stance < 0) ? 1 : -1) * 0.36 * size]), up = ss(LIFT.on, LIFT.on + 0.13, u) * (1 - ss(LIFT.slap - 0.08, LIFT.slap, u)); C.hands = [loop(0), loop(1)]; const free = C.hands[1 - next]!, r = ss(LIFT.on - 0.1, LIFT.on, u) * (1 - ss(LIFT.slap + 0.06, LIFT.over, u)); if (r > 0) C.hands[1 - next] = mixv(free, at([SLED[0] + 0.52 * size, 0.17 + 0.30 * up, -side * 0.30 * size]), r); } // the slap: he is on
    L.done = climb!.done; return C; } }; return L;
}
import type { Climbing } from './falls.js';
type Lifted = NonNullable<Parameters<typeof createClimb>[0]>;
// The man when their hands slip. step(u, { p, q, hips, water }): u: s since they met, p and q: the ski, hips: where the ride has him. He is pulled half out of the water, falls back to his chin with the hand still up, and shakes himself.
export function createSlip({ hips, q: facing, stance = 1, side = 1 }: Lifted & { side?: number } = {}) { const start = [...hips!], q0 = [...facing!]; let off = null as number[] | null; const S = { u: 0, step(u: number, { p = [0, 0, 0], q = [0, 0, 0, 1], hips: ride = start, water = p[1] }: { p?: number[]; q?: number[]; hips?: number[]; water?: number } = {}): Climbing {
  S.u = u; off ||= sub(start, ride); const c = add(ride, off); /* as he was drawn before, so that nothing jumps at the end */ const at = (v: number[]) => add(p, qrot(q, v)), held = 1 - ss(SLIP.goes, SLIP.deep, u), rise = ss(0, SLIP.goes, u), home = ss(SLIP.deep, SLIP.over, u), base = mixv(start, c, ss(0, SLIP.over, u)), sea = clamp(water - p[1], -0.4, 0.3), near = at([-1.62, sea - 0.06, 1.02 * side]);
  const back = add([base[0], 0, base[2]], scale(qrot(q, [-0.15, 0, 0.30 * side]), 1)), deep = [back[0], water - 0.62, back[2]], up = mixv(start, near, rise), P = u < SLIP.goes ? up : mixv(mixv(near, deep, 1 - held), c, home);
  const steep = qmul(q, qmul(qaxis([0, 1, 0], side * 0.30), qaxis([0, 0, 1], 0.75 + 0.55 * (1 - held)))), w = ss(0, 0.2, u) * (1 - home), d = q0[0] * steep[0] + q0[1] * steep[1] + q0[2] * steep[2] + q0[3] * steep[3], m = q0.map((v, i) => (d < 0 ? -v : v) * (1 - w) + steep[i] * w), l = Math.hypot(...m), next = (side < 0) === (stance < 0) ? 0 : 1, hands: (number[] | null)[] = [null, null];
  // to his hand and with it; when it has gone his own goes on up, open, and down after him
  if (u < SLIP.goes) hands[next] = at(reachOf(slipAt(u, side), 1, side).palm); else if (home < 0.6) hands[next] = add(P, [0, 0.95 - 0.5 * home, 0]);
  return { mode: 'swim', hips: P, q: m.map(v => v / l), hands: hands[next] ? hands : null, effort: 0.8 * w } as Climbing; } }; return S; }
