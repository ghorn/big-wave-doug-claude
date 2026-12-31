// Uncle Doug's ukulele. It hangs on his back; now and then, when nothing is asked of him, he slides it round under his left arm along its strap, plays one chord, always the same one, lets it ring, and puts it back. It only looks and sounds, and is no part of the ride.
//   keep: gl => createChord(gl, { UKE, strap })   in his file (doug.js); UKE: { at, x, y, z } where it hangs at rest, strap: { c, d } the middle of the strap's ring and the way up in it
// Nothing of his figure is changed: its triangles are found by where they are, and only while it is on its way are they drawn by themselves, with bones of their own (Figure.draw).
import { add, sub, scale, dot, cross, norm } from '../math.js'; import { BI, qrot, qmul, qconj, qaxis, slerp, facing, ss, clamp, glassOf } from './body.js'; import { place } from './keep.js';
import type { Drawn, Packed } from './body.js';
import type { Keep } from './keep.js';
// at: the middle of its back, x along the neck, y out of its front, z across
interface Uke { at: number[]; x: number[]; y: number[]; z: number[] }
interface Strap { c: number[]; d: number[] }
// A level of the figure; its bytes may also be a view into a larger buffer
type Stored = Pick<Packed, 'idx' | 'nt'> & { buf: ArrayBuffer & { buffer?: ArrayBuffer; byteOffset?: number } };
export interface Chord extends Keep { says: string; readonly round: number; readonly step: string }
const len = (v: number[]) => Math.hypot(...v), mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k), MATS = { wood: 5, leather: 6, metal: 7, string: 8 }; // as in doug.js, MAT
export const CHORD = { bring: 1.0, set: 0.25, strum: 0.16, ring: 1.9, back: 0.9, drop: 0.35, first: 3, least: 60, most: 100, needs: 4.6, calm: 0.35, wild: 0.9 }; // s: round to the front, the hand over the strings, over them, he lets it ring, round again; back at once when he is wanted; the first time and between two; rad/s: as in drag.js
const FRONT = { at: [0.212, 1.150, 0.035], x: norm([0.02, 0.34, -0.94]), y: norm([0.97, 0.20, 0.06]) }; // where he plays it: before his belly, the neck to his left and up
const RIM = [[-1, 0.197], [-0.5, 0.215], [0, 0.262], [0.5, 0.225], [1, 0.205]]; // how far from the middle of the strap it passes: behind him, under the arm, in front
const rim = (v: number) => { for (let i = 1; i < RIM.length; i++) if (v <= RIM[i][0]) { const [a, p] = RIM[i - 1], [b, q] = RIM[i]; return p + (q - p) * ss(a, b, v); } return RIM.at(-1)![1]; };
// Is this corner of the resting figure part of the ukulele? The strap runs under it and stays on him.
export const partOf = (U: Uke, p: number[], mat: number) => { if (mat === MATS.wood || mat === MATS.string) return true; if (mat !== MATS.leather && mat !== MATS.metal) return false; const d = sub(p, U.at), a = dot(d, U.x), b = dot(d, U.y), c = dot(d, U.z); return a > (mat === MATS.leather ? -0.07 : 0) && a < 0.42 && b > (mat === MATS.leather ? 0.02 : 0) && b < 0.08 && Math.abs(c) < (mat === MATS.leather ? 0.03 : 0.06); };
// Its triangles to the end of the list, but before the lenses of his glasses, which must stay last (body.js, glassOf); how many corners that is
export const sorted = (l: Stored, U: Uke) => { const F = new Float32Array(l.buf.buffer || l.buf, l.buf.byteOffset || 0), B = new Uint8Array(l.buf.buffer || l.buf, l.buf.byteOffset || 0), is = (v: number) => partOf(U, [F[8 * v], F[8 * v + 1], F[8 * v + 2]], B[32 * v + 28]), his: number[] = [], own: number[] = [], end = l.nt - glassOf(l); for (let i = 0; i < end; i += 3) { const t = [l.idx[i], l.idx[i + 1], l.idx[i + 2]]; (t.every(is) ? own : his).push(...t); } l.idx.set(his); l.idx.set(own, his.length); return own.length; };
// Where it is on its way, in the resting chest: u from 0, on his back, to 1, before him. { at, q }: its middle, and its turn away from how it hangs
export function way(U: Uke, S: Strap, u: number) {
  if (u <= 0) return { at: [...U.at], q: [0, 0, 0, 1] }; const n = norm(cross([1, 0, 0], S.d)), v = 2 * ss(0, 1, u) - 1, w = (v + 1) * Math.PI / 2 /* 0 behind him, PI in front */, u1 = add([-Math.cos(w), 0, 0], scale(S.d, -Math.sin(w))), rest = sub(U.at, add(S.c, [-RIM[0][1], 0, 0]));
  let q = qaxis(n, w), at = add(add(S.c, scale(u1, rim(v))), scale(rest, 1 - ss(0, 0.5, u))); if (qrot(q, [-1, 0, 0]).reduce((s, x, i) => s + x * u1[i], 0) < 0.99) q = qaxis(n, -w);
  const k = ss(0.55, 1, u), from = facing(U.x, U.y), to = facing(FRONT.x, FRONT.y); return { at: mix(at, FRONT.at, k), q: slerp(q, qmul(to, qconj(from)), k) };
}
export function createChord(gl: WebGL2RenderingContext, { UKE: U, strap: S }: { UKE: Uke; strap: Strap }): Chord {
  let step = '', s = 0, u = 0, left = CHORD.first, seed = 31, turns = 0, q0 = null as number[] | null, T = null as ReturnType<typeof way> | null, M = null as Float32Array | null; const done = new WeakMap<Drawn, number>();
  const inHand = (a: number, b: number, c: number) => { const d = add(scale(U.x, a), add(scale(U.y, b), scale(U.z, c))); return add(T!.at, qrot(T!.q, d)); }; // a place on it, in the resting chest
  const K: Chord = {
    glow: 0, bite: [0, 0], heap: () => [0, 0, 0, 0], says: '', get round() { return u; }, get step() { return step; },
    ask(fig, pose, A, dt, on, far) {
      const b = dt > 0 ? pose.beat ?? dt : 0, q = pose.q || [0, 0, 0, 1], m = pose.mode || 'stand', may = m === 'stand' && !pose.bar && !A.R.grip && !A.L.grip && !fig.vest, rest = pose.rest || 0; K.says = ''; left -= b;
      if (!on) { step = ''; u = 0; turns = 0; } else if (b > 0 && q0) { const d = Math.min(1, Math.abs(q[0] * q0[0] + q[1] * q0[1] + q[2] * q0[2] + q[3] * q0[3])); turns += (2 * Math.acos(d) / b - turns) * (1 - Math.exp(-b / 0.2)); } q0 = [...q];
      if (!step && u === 0 && left <= 0 && may && rest > CHORD.needs && turns < CHORD.calm) { step = 'bring'; seed = seed * 16807 % 2147483647; left = CHORD.least + (CHORD.most - CHORD.least) * seed / 2147483647; }
      if (step && step !== 'drop' && !(may && rest > 0 && turns < CHORD.wild)) step = 'drop'; s += b;
      const next = (n: string) => { step = n; s = 0; };
      if (step === 'bring') { u = Math.min(1, u + b / CHORD.bring); if (u >= 1) next('set'); } else if (step === 'set') { if (s >= CHORD.set) { next('strum'); K.says = 'chord'; } } else if (step === 'strum') { if (s >= CHORD.strum) next('ring'); } else if (step === 'ring') { if (s >= CHORD.ring) next('back'); }
      else { u = Math.max(0, u - b / (step === 'back' ? CHORD.back : CHORD.drop)); if (u === 0) step = ''; }
      T = way(U, S, u); const c = fig.solved; if (u > 0 && c && may) {
        const at = (p: number[]) => far(place(fig, c, 'chest', p)), C = (v: number[]) => qrot(A.chest, v), down = step === 'strum' ? ss(0, CHORD.strum, s) : step === 'ring' ? 1 - 0.75 * ss(0.5, 1.2, s) : step === 'bring' || step === 'set' ? 0 : 0.25, r = ss(0.55, 0.95, u), l = ss(0.50, 1, u), over = ss(0.05, 0.35, u) * ss(0.85, 0.55, u);
        if (A.R.hand) { A.R.hand = mix(A.R.hand, at(add(inHand(0.045, 0.070, 0.050 - 0.105 * down), [0, 0, 0.085])), r); A.R.palm = norm(mix(A.R.palm, C([-0.95, -0.1, -0.15]), r)); A.R.elbow = norm(mix(A.R.elbow, C([-0.1, -0.6, 0.8]), r)); A.R.curl = mix([A.R.curl || 0], [0.45], r)[0]; }
        if (A.L.hand) { if (over > 0) A.L.hand = add(A.L.hand, C([0.04 * over, 0.16 * over, -0.08 * over])); /* it lets it through under the arm */ if (l > 0) { A.L.grip = at(inHand(0.245, 0.022, 0.0)); A.L.hold = l; } /* the neck lies in his hand: the thumb behind it, the fingers from below on the strings */ A.L.palm = norm(mix(A.L.palm, C([-0.62, 0.78, 0.0]), l)); A.L.elbow = norm(mix(A.L.elbow, C([-0.35, -0.80, -0.5]), l)); A.L.curl = mix([A.L.curl || 0], [0.80], l)[0]; }
        const look = ss(0.3, 0.8, u) * (step === 'bring' || step === 'set' || step === 'strum' ? 1 : step === 'ring' ? ss(0.8, 0.3, s) : 0); if (look > 0) { A.gaze = norm(mix(A.gaze, norm(sub(place(fig, c, 'chest', T.at), c.head)), 0.75 * look)); if (look > 0.3) A.look = null; } // down at it, and then out to sea again
      }
    },
    set() {},
    // While it is out: how many corners at the end of this level are its own, and the bones to draw them with. Else null, and he is drawn in one go as ever
    slung(fig, level, raw) {
      if (!(u > 0) || fig.vest || !T) return null; let n = done.get(level); if (n === undefined) { n = sorted(raw!, U); const e = gl.ELEMENT_ARRAY_BUFFER; gl.bindVertexArray(null); gl.bindBuffer(e, level.ib); gl.bufferSubData(e, 0, raw!.idx); gl.bindBuffer(e, null); done.set(level, n); } if (!n) return null;
      M ||= new Float32Array(fig.m.length); M.set(fig.m); const k = BI.chest * 12, m = fig.m, X = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => qrot(T!.q, v)), o = sub(T.at, qrot(T.q, U.at)); // its own turn first, then the chest
      for (let i = 0; i < 3; i++) { const R = [m[k + 4 * i], m[k + 4 * i + 1], m[k + 4 * i + 2]]; for (let j = 0; j < 3; j++) M[k + 4 * i + j] = dot(R, X[j]); M[k + 4 * i + 3] = dot(R, o) + m[k + 4 * i + 3]; } return { n, m: M };
    },
    draw() {}, dispose() {}
  };
  return K;
}
