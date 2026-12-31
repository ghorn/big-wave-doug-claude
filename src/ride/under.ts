// Under a broken wave with the board in his hands: he slides off, rolls the board over and hangs below it by both rails (turtle roll), or presses it under ahead of him (duck dive). He is a swimmer all the while (swim() in rider.js), with the same weight, lift and drag;
// only his hands are new, and they give way: more than GRIP for longer than LAST and the board is gone. Both ways: what pulls him pulls the board as hard.
//   ride.dive('turtle' | 'duck')   from lying; ride.dive('up') he turns the board back; ride.dive(null) lets go. ride.hug: { how, turn, slip } or null
import { clamp, mix, smooth, cross, toWorld, toBody } from './math.js';
import type { Ride } from './index.js';
export type Hold = 'turtle' | 'duck' | 'up';
export interface Hug { how: Hold; t: number; slip: number; pull: number; at?: Hold | 'press'; s: number; from: number[] }
// Chosen: N both hands hold (the grip of the lying rider in grip() is 350 N for his hold alone; a man hangs on a bar with 400 N a hand for a while); s; N/m and N s/m of his arms; N m with which he turns the board over, one rail pulled and the other pushed; s in which he moves from one hold to the next
export const GRIP = 700, LAST = 0.25, ARMS = { k: 2500, c: 260 }, TWIST = 110, MOVES = 0.5;
// Where his middle is from the middle of the board: m along it, m over (+) or under (-) it, seen from the world, not from the board
const HANG = { turtle: [-0.45, -0.55], up: [-0.3, -0.3], press: [-0.25, 0.45], duck: [-0.35, 0.2] };
export function hang(k: Ride, F: number[]) {
  const U = k.hug!, { T, h, R, X, Xr, V, Vr, W } = k, at = U.how === 'duck' && U.t < 0.45 ? 'press' : U.how, H = HANG[at], a = [0, 0, 0], v = [0, 0, 0], P = [0.35, k.deck, 0]; U.t += h;
  // his hands are at the rails, ahead of the middle; his middle hangs from them
  toWorld(R, P, a); cross(W, a, v); let off = 0; const n = Math.hypot(R[0], R[6]) || 1; if (U.at !== at) { U.at = at; U.s = 0; const g = [0, 1, 2].map(i => Xr[i] - X[i]); U.from = [(g[0] * R[0] + g[2] * R[6]) / n, g[1] - a[1]]; } U.s += h; const e = smooth(0, MOVES, U.s), along = mix(U.from[0], H[0], e), over = mix(U.from[1], H[1], e); /* he moves there, he does not leap */ for (let i = 0; i < 3; i++) { const to = X[i] + a[i] + (i === 1 ? over : (along - P[0]) * R[3 * i] / n), g = to - Xr[i]; T.a[i] = ARMS.k * g + ARMS.c * (V[i] + v[i] - Vr[i]); off += g * g; }
  let f = Math.hypot(T.a[0], T.a[1], T.a[2]); U.pull = f; U.slip = f > GRIP ? U.slip + h : Math.max(0, U.slip - h); if (U.slip > LAST || off > 1.2) { k.hug = null; k.reason = 'washed off'; k.since = 0; return; } if (f > GRIP) for (let i = 0; i < 3; i++) T.a[i] *= GRIP / f;
  for (let i = 0; i < 3; i++) { F[i] += T.a[i]; T.b[i] = -T.a[i]; } toBody(R, T.b, T.b); k.feetForce(P, T.b, 1);
  // over with it, or back: by the shorter way
  const to = U.how === 'turtle' ? -1 : 1, up = R[4], s = Math.sign(R[5] || 1) * (to < 0 ? -1 : 1); T.feet[3] += clamp(s * TWIST * Math.min(1, 2 * Math.abs(to - up)) - 12 * k.W[0], -TWIST, TWIST);
}
