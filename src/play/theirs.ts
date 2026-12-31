// What a rider has of his own and never goes without: an iron pan with a fried egg in it, a strip of cloth round the wrist, a paper umbrella in a glass. Made here from a few triangles each. It only looks: nothing here weighs anything or pushes anybody.
//   export const keep = gl => createPan(gl);   in a rider's file; the figure then calls K.ask() before his limbs are worked out, K.set() after it and K.draw() with him (body.js), the gear K.out() once a picture (gear.js): for what he feels, and for what he let go of
import { add, sub, scale, dot, cross, norm } from '../math.js'; import { Mesh } from '../life/figures.js'; import { BI, qrot, qmul, qaxis, slerp, facing, ss, clamp, compileLater, paintCode } from './body.js'; import { AIR, WATER, setAir } from './air.js'; import { free, moves, place } from './keep.js'; import { under } from './spill.js';
import type { Prog } from '../draw.js';
import type { Seen } from './body.js';
import type { Held, Keep } from './keep.js';
import type { Water } from './spill.js';
type Kind = 'pan' | 'strap' | 'egg' | 'strip' | 'band' | 'umbrella' | 'cup' | 'orange' | 'piece' | 'pieces' | 'peel' | 'bucket' | 'crab' | 'legs';
// One thing as it is drawn: where, how turned, how large. girth: the radius of the band; dir, wave, ph: of the strip; fold: of the paper; part: share of its triangles that is drawn
export interface Thing { kind: Kind; p: number[]; q: number[]; size: number; girth?: number; dir?: number[]; wave?: number; ph?: number; fold?: number; part?: number }
interface Made { n: number; bufs: WebGLBuffer[]; vao: WebGLVertexArrayObject }
// What he may lose hold of. is: in the pan or on him, in the air, on the water, or gone; p, v, q, s: when he has lost it, its place, speed, turn and spin; wet: s on the water, under 0 before; stays: it is never lost
export interface Adrift<Has extends string = 'on'> { is: Has | 'air' | 'wet' | 'gone'; p: number[]; v: number[]; q: number[]; s: number[]; wet: number; since: number; w?: null; stays?: boolean }
// The egg. x, z, vx, vz: on the floor of the pan
interface Egg extends Adrift<'in'> { x: number; z: number; vx: number; vz: number }
export interface Pan extends Keep { egg: Egg; p: number[] | null; q: number[] | null; wide: number; straps?: boolean; egg3(): number[] }
export interface Strip extends Keep { readonly arm: number; dir: number[] }
export interface Umbrella extends Keep { readonly over: boolean }
const len = (v: number[]) => Math.hypot(...v), mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k), UP = [0, 1, 0], level = (v: number[]) => { const l = Math.hypot(v[0], v[2]); return l > 1e-3 ? [v[0] / l, 0, v[2] / l] : [1, 0, 0]; }, flip = (p: number[]) => [p[0], p[1], -p[2]];
export const plain = { glow: 0, bite: [0, 0], heap: () => [0, 0, 0, 0] }; // what the figure asks of anybody who has something (keep.js)
// ---------- the pan. Of it: x from the handle to the far rim, y up, 0 the middle of its floor.
export const PAN = { floor: 0.108, wide: 0.138, deep: 0.042, grip: -0.235, high: 0.052, egg: 0.056 }; // m: radius of the floor and of the rim, height of the rim, where he holds the handle and how high that is, radius of the egg
export const GREASE = { stick: 0.12, slide: 0.05, bowl: 36 }; // friction of an egg at rest and sliding on hot fat [A, by eye]; 1/s2: how the floor, a little hollow, brings it back to the middle
const WORN = { b: 'waist', p: [-0.225, 1.13, 0], up: [-1, 0, 0], x: [0, 1, 0] }; // where he puts it to swim: flat on his back, on top of the vest, the handle down behind his belt. Lying and kneeling he keeps it in his hand: it is a good paddle
const BACK = { b: 'chest', p: [-0.216, 1.262, 0], up: [-1, 0, 0], x: norm([0, -0.88, -0.47]) }; // and to hold a wing: higher, under a strap, the handle up over his right shoulder, where his hand finds it
const FLOATS = 14, GONE = 2; // s an egg swims; s in which it goes under
export const ring = (r: number, y: number, n = 28, f: (a: number) => number = () => 1) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, q = r * f(a); return [q * Math.cos(a), y, q * Math.sin(a)]; });
const IRON = [46, 44, 45], WHITE = [250, 247, 238], YOLK = [246, 168, 26];
const pan = () => { const m = new Mesh(), { floor: f, wide: w, deep: d } = PAN; m.loft([ring(f, -0.005), ring(f + 0.004, -0.004), ring(w, d - 0.003), ring(w + 0.001, d), ring(w - 0.005, d), ring(f + 0.001, 0.003), ring(f - 0.012, 0)], IRON); m.tube([[-w + 0.004, d - 0.010, 0], [-w - 0.030, d - 0.002, 0], [-0.205, PAN.high, 0], [-0.280, PAN.high + 0.004, 0], [-0.292, PAN.high + 0.004, 0]], [[0.006, 0.014], [0.006, 0.011], [0.008, 0.012], [0.009, 0.014], [0.006, 0.010]], IRON, 0, 0, 9); return m; };
const strap = () => { const m = new Mesh(), w = PAN.wide, d = PAN.deep, L = [[-0.186, -0.014], [-w - 0.004, d - 0.002], [-w + 0.004, d + 0.003], [0, d + 0.001], [w - 0.004, d + 0.003], [w + 0.004, d - 0.002], [0.186, -0.014]]; m.loft(L.map(([z, y]) => [[-0.019, y, z], [-0.019, y + 0.003, z], [0.019, y + 0.003, z], [0.019, y, z]]), [196, 60, 40]); return m; }; // over the pan from side to side, down to the vest
const egg = () => { const m = new Mesh(), f = (a: number) => 1 + 0.10 * Math.sin(2 * a + 0.6) + 0.07 * Math.sin(3 * a + 2) + 0.04 * Math.sin(5 * a), e = PAN.egg; m.loft([ring(e * 0.96, 0.001, 28, f), ring(e, 0.003, 28, f), ring(e * 0.93, 0.0065, 28, f), ring(e * 0.55, 0.0085, 28, f), ring(0.004, 0.010, 28, f)], WHITE); m.loft([0, 0.35, 0.7, 1, 1.3, 1.5].map(a => ring(0.0225 * Math.cos(a), 0.006 + 0.0155 * Math.sin(a), 16)).map(r => r.map(([x, y, z]) => [x + 0.006, y, z - 0.004])), YOLK); return m; };
const across = (v: number[], x: number[]) => norm(sub(v, scale(x, dot(v, x)))); // v, made square to x
export function createPan(gl: WebGL2RenderingContext): Pan {
  const O: Held = { S: 'R' }, W = things(gl, { pan, egg, strap }), E: Egg = { is: 'in', x: 0, z: 0, vx: 0, vz: 0, p: [0, 0, 0], v: [0, 0, 0], q: [0, 0, 0, 1], s: [0, 0, 0], wet: -1, since: 0 }; let mode0 = '', since = 9, U = null as number[] | null, ahead0 = null as number[] | null, Q0 = null as number[] | null, t0 = NaN, was = null as number[] | null, v = [0, 0, 0], a = [0, 0, 0], off = true, first = true, size = 1, high = 0, lies = false, lost = null as Egg | null, grown = 1;
  const K: Pan = {
    ...plain, egg: E, p: null, q: null, wide: PAN.wide, // p, q: the middle of its floor and how it is turned, in the world; for whoever must not run into it
    ask(fig, pose, A, dt, on, far) {
      const m = pose.mode || 'stand', limp = m === 'fallen' || m === 'swim', want = m === 'swim' || m === 'lounge' || pose.bar && m !== 'tow' ? 1 : 0, l = A.R, held = !!l.grip; since = on ? m === mode0 ? since + dt : 0 : 9; lies = (m === 'prone' || m === 'kneel') && !pose.bar; if (!on || m === 'stand' && mode0 !== 'stand' && E.is !== 'in') { if (!on) { U = ahead0 = Q0 = null; lost = null; } else if (E.is !== 'gone') lost = { ...E }; grown = on ? 0 : 1; E.is = limp || pose.bar ? 'gone' : 'in'; E.x = E.z = E.vx = E.vz = 0; } /* he stands: there is a new one, and nobody says a word */ if (pose.bar && E.is === 'in') E.is = 'gone'; /* on the wing the pan is on his back, and he has had his breakfast */ grown = Math.min(1, grown + dt / 0.3); mode0 = m;
      const k0 = O.k; moves(O, held && !pose.bar && m !== 'tow' && on && O.at !== undefined ? O.at : want /* his fist is only just leaving the handle */, held, on, dt, since); if (on && held && k0 !== undefined) O.k = Math.min(O.k!, k0 + dt / 0.4); /* no hand brings it there, so it takes its time */ { const h = !!pose.bar || O.at && m !== 'swim' && m !== 'lounge'; high = clamp(!on || O.k === 0 && !O.g ? +!!pose.bar : high + (pose.bar || h && high > 0 ? dt : -dt) / 0.3, 0, 1); } const g = ss(0, 1, O.g!), sh = fig.solved && l.hand && !held ? far(fig.solved.joints.R.shoulder) : null, C = (v: number[]) => qrot(A.chest, v);
      if (sh && m !== 'fallen' && !O.at) { const at = add(sh, C([0.36, -0.27, 0.10])), k = 0.62 * (1 - g) * (m === 'stand' || m === 'tow' ? 1 : 0); l.hand = mix(l.hand, at, k); l.palm = norm(mix(l.palm, C([0.1, 0.75, -0.66]), 0.85 * (1 - g))); l.elbow = norm(mix(l.elbow, C([-0.35, -0.85, 0.40]), k)); l.curl = Math.max(l.curl || 0, 0.9 * (1 - g)); }
      if (sh && lies && !O.at) { l.curl = Math.max(l.curl || 0, 0.9 * (1 - g)); if (m === 'kneel') l.hand = add(l.hand, scale(qrot(pose.q || [0, 0, 0, 1], UP), 0.060 * size)); } // his fist round the handle; getting up he leans on it
      if (sh && g > 0) { const to = far(mix(place(fig, fig.solved!, WORN.b, add(WORN.p, [0, PAN.grip, 0])), place(fig, fig.solved, BACK.b, add(BACK.p, scale(BACK.x, PAN.grip))), ss(0, 1, high))), d = sub(to, sh); l.hand = mix(l.hand, add(sh, scale(d, Math.max(0.2, len(d) - 0.06) / len(d))), g); }
      if (limp && !pose.deep && E.since < 5 && (E.is === 'air' || E.is === 'wet') && fig.solved) { const d = sub(E.p, fig.solved.head), n = len(d); if (n > 0.2 && n < 14) { A.gaze = norm(mix(A.gaze, scale(d, 1 / n), 0.85)); A.look = null; } } // not after his board
    },
    set(fig, pose, s) {
      size = (fig.rig.by || [])[BI.handR] || 1; const q = s.q[BI.handR], G = s.joints.R.grip, bar = !!pose.bar || pose.mode === 'tow' && !!pose.hands, limp = pose.mode === 'fallen', F = add(scale(qrot(q, fig.rig.dir), 0.8), scale(qrot(q, fig.rig.stem), 0.6)), body = qrot(pose.q || [0, 0, 0, 1], UP);
      const ahead = level(qrot(pose.q || [0, 0, 0, 1], [1, 0, 0])), up = pose.mode === 'kneel', deep = lies && !up ? ss(0.03, -0.12, dot(sub(G, s.hips), body) + 0.13) : 0; /* how far the hand is below the deck */ let X = bar ? level(sub(G, s.joints.L.grip)) : lies ? norm(add(up ? across(F, body) : mix(level(F), norm(F), deep), add(scale(UP, 0.16 * (1 - deep)), scale(cross(ahead, UP), (up ? 0.6 : 0.30) + 3.4 * deep * (1 - deep)))) /* and outward, round the rail */) : limp ? norm(F) : level(F), u = lies ? across(mix(body, add(scale(ahead, 0.9), scale(UP, 0.25)), deep), X) /* over the water its inside looks up, in it ahead, so that its bottom pushes */ : limp ? norm(add(cross(cross(X, UP), X), scale(X, 0.01))) : norm(add(UP, scale(body, 0.18))); U = U && !limp ? norm(mix(U, u, lies ? 0.3 : 0.5)) : u; // held level, whatever the board under him does
      if (ahead0 && !limp && !lies && !bar) X = across(mix(ahead0, X, 0.3), U); ahead0 = limp || lies ? null : X; let Q = facing(X, U); if (Q0 && since < 0.35) Q = slerp(Q0, Q, ss(0, 0.35, since)); Q0 = Q; /* a new way of holding it is not there at once */ let p = add(G, qrot(Q, [-PAN.grip * size, (bar ? 0.030 : 0) - PAN.high * size, 0])); const w = ss(0, 1, O.k!); if (w > 0) { const B = s.q[BI[WORN.b]]; const h = ss(0, 1, high); Q = slerp(Q, slerp(qmul(B, facing(WORN.x, WORN.up)), qmul(s.q[BI[BACK.b]], facing(BACK.x, BACK.up)), h), w); p = mix(p, mix(place(fig, s, WORN.b, WORN.p), place(fig, s, BACK.b, BACK.p), h), w); } K.straps = w * high > 0.99; K.p = p; K.q = Q;
    },
    // Once a picture: what the egg feels, and where it is when it is out
    out(t, { field, hips, wind = [0, 0, 0], loose, eye, dry, view }) {
      const dt = t - t0; if (dt !== 0) { const cut = !(dt > 0 && dt < 0.25); t0 = t; if (cut) { was = null; lost = null; if (E.is === 'air' || E.is === 'wet') E.is = 'gone'; }
        if (was && !cut) { const u = scale(sub(hips, was), 1 / dt); if (first) { v = u; first = false; } if (len(sub(u, v)) > 14) { was = null; a = [0, 0, 0]; } else { const k = 1 - Math.exp(-dt / 0.07), n = mix(v, u, k); a = mix(a, scale(sub(n, v), 1 / dt), k); v = n; } } else { a = [0, 0, 0]; first = true; }
        if (E.is === 'in' && K.q && was) { if (loose && !off) { E.is = 'air'; E.wet = -1; E.since = 0; E.w = null; E.p = K.egg3(); E.v = add(v, add(scale(level(qrot(K.q, [1, 0, 0])), 1.3), [0, 2.4, 0])); /* away from him */ E.q = [...K.q]; E.s = [4.2, 1.1, -3.4]; } else { slide(E, K.q, a, dt); if (lies) { const w = under(field, K.p!, t), u = qrot(K.q, UP); if (w && K.p![1] < w.y + 0.02 || u[1] < 0.45) { E.is = 'air'; E.wet = -1; E.since = 0; E.w = null; E.p = K.egg3(); E.v = add(v, scale(u, 0.4)); E.q = [...K.q]; E.s = [0.6, 0.4, -0.5]; } } } } // off it slides, at the first stroke
        off = !!loose || !was; was = [...hips]; if (E.is === 'air' || E.is === 'wet') swims(E, field, t, dt, wind); if (lost) { swims(lost, field, t, dt, wind); if (lost.is === 'gone') lost = null; } }
      for (const e of lost ? [E, lost] : [E]) if ((e.is === 'air' || e.is === 'wet') && dry && len(sub(eye, e.p)) < 90) W.draw(view, [{ kind: 'egg', p: e.p, q: e.q, size }]);
    },
    egg3: () => add(K.p!, qrot(K.q!, [E.x * size, 0.001, E.z * size])),
    draw(view) { if (!K.p || len(sub(view.eye, K.p)) > 90) return; const L: Thing[] = [{ kind: 'pan', p: K.p, q: K.q!, size }]; if (K.straps) L.push({ kind: 'strap', p: K.p, q: K.q!, size }); if (E.is === 'in') L.push({ kind: 'egg', p: K.egg3(), q: K.q!, size: size * (0.05 + 0.95 * ss(0, 1, grown)) }); W.draw(view, L); },
    dispose() { W.dispose(); }
  };
  return K;
}
// The egg on the floor of the pan: it stays where it is until what it feels is more than the fat holds, then slides, to the wall at most, and comes back
export function slide(E: Pick<Egg, 'x' | 'z' | 'vx' | 'vz'>, q: number[], a: number[], dt: number) {
  const f = add(a, [0, 9.81, 0]).map(x => -x), X = qrot(q, [1, 0, 0]), Z = qrot(q, [0, 0, 1]), N = Math.max(0, -dot(f, qrot(q, UP))), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, most = PAN.floor - PAN.egg * 1.02;
  for (let i = 0; i < n; i++) { let x = dot(f, X) - GREASE.bowl * E.x, z = dot(f, Z) - GREASE.bowl * E.z; const s = Math.hypot(E.vx, E.vz), g = Math.hypot(x, z); if (s < 0.01 && g < GREASE.stick * N) { E.vx = E.vz = 0; continue; } const r = Math.min(GREASE.slide * N, s > 0.01 ? s / h : g); const [dx, dz] = s > 0.01 ? [E.vx / s, E.vz / s] : [x / g, z / g]; x -= dx * r + 3 * E.vx; z -= dz * r + 3 * E.vz; E.vx += x * h; E.vz += z * h; E.x += E.vx * h; E.z += E.vz * h; const d = Math.hypot(E.x, E.z); if (d > most) { const nx = E.x / d, nz = E.z / d, out = E.vx * nx + E.vz * nz; E.x = nx * most; E.z = nz * most; if (out > 0) { E.vx -= 1.1 * out * nx; E.vz -= 1.1 * out * nz; } } }
  return E;
}
// Out of the pan: it flies, falls, and swims with the water it lies on until it goes under
export function swims(E: Adrift<string>, field: Water, t: number, dt: number, wind: number[]) {
  E.since += dt; if (E.wet < 0) { const f = Math.exp(-0.25 * dt); E.v = [E.v[0] * f, E.v[1] * f - 9.81 * dt, E.v[2] * f]; E.p = add(E.p, scale(E.v, dt)); } const w = under(field, E.p, t); if (!w) { if (E.since > 3 && !E.stays) E.is = 'gone'; return; }
  if (E.wet < 0) { if (E.p[1] < w.y) { E.wet = 0; E.is = 'wet'; } } else { E.wet += dt; if (!E.stays /* never lost: bucket.js */ && (E.wet > FLOATS + GONE || Math.abs(w.y - E.p[1]) > 1.5)) { E.is = 'gone'; return; } const k = 1 - Math.exp(-4 * dt); E.v = [E.v[0] + (w.u - E.v[0]) * k, 0, E.v[2] + (w.w - E.v[2]) * k]; E.p = [E.p[0] + E.v[0] * dt, w.y + 0.004 - (E.stays ? 0 : 0.25 * ss(FLOATS, FLOATS + GONE, E.wet)), E.p[2] + E.v[2] * dt]; const N = norm([w.nx, w.ny, w.nz]); E.q = slerp(E.q, facing(qrot(E.q, [1, 0, 0]), N), 1 - Math.exp(-7 * dt)); return; }
  const n = len(E.s); E.q = qmul(qaxis(scale(E.s, 1 / n), n * dt), E.q);
}
// ---------- the strip of cloth: it stands in the air that he feels, his own wind and the wind together, and hangs when there is none
export const CLOTH = { heavy: 1.35, wet: 2.4, pull: 0.10 }; // N/m2 it weighs dry, how many times that wet; how much of the wind's pressure (0.6 v2) pulls at a strip that flutters [A]
export const hangs = (wind: number[], wet = 0) => { const v = len(wind), f = CLOTH.pull * 0.6 * v * v / Math.max(v, 1e-6); return norm(add(scale(wind, f), [0, -CLOTH.heavy * (1 + (CLOTH.wet - 1) * wet), 0])); }; // which way
const TAILS = [[0.40, 0], [0.30, 1]], BAND = [240, 88, 34];
const strip = () => { const m = new Mesh(), n = 22; for (const [L, s] of TAILS) { const P: number[][] = [], T: number[][] = []; for (let i = 0; i <= n; i++) for (const e of [-1, 1]) P.push([i / n * L, e * (0.013 + 0.004 * i / n), s]); for (let i = 0; i < n; i++) { const o = 2 * i; T.push([o, o + 1, o + 2], [o + 1, o + 3, o + 2]); } m.skin(P, T, BAND, 2); } return m; };
const band = () => { const m = new Mesh(); m.loft([ring(1, -0.013, 18), ring(1.07, -0.011, 18), ring(1.09, 0, 18), ring(1.07, 0.011, 18), ring(1, 0.013, 18)], BAND, 0, 0, { caps: false }); m.ball([1.12, 0, 0], [0.22, 0.012, 0.24], BAND, 0, 0, 8); return m; };
const LOOKS = { reach: 0.55, holds: 2.3, back: 0.6, first: 4, least: 40, most: 75, needs: 3.6 }; // s: he holds his wrist up into the wind, looks at the strip, and nods
export function createStrip(gl: WebGL2RenderingContext): Strip {
  const W = things(gl, { strip, band }); let u = 0, up = 0, left = LOOKS.first, seed = 57, B = null as Thing | null, L = null as number[] | null, D = [0, -1, 0], ph = 0, wetness = 0;
  const K: Strip = {
    ...plain, get arm() { return up; }, dir: D,
    ask(fig, pose, A, dt, on, far) {
      const m = pose.mode || 'stand', l = A.R, b = dt > 0 ? pose.beat ?? dt : 0, may = m === 'stand' && !l.grip && !pose.bar, rest = pose.rest || 0; if (!on) { up = u = 0; } left -= b;
      if (!u && left <= 0 && may && rest > LOOKS.needs) { u = 1e-3; seed = seed * 16807 % 2147483647; left = LOOKS.least + (LOOKS.most - LOOKS.least) * seed / 2147483647; } if (u) { u += b; if (!may || !(rest > 0) || u > LOOKS.reach + LOOKS.holds) u = 0; } up = clamp(up + (u ? b / LOOKS.reach : -b / LOOKS.back), 0, 1);
      if (up > 0 && fig.solved && l.hand) { const h = ss(0, 1, up), C = (v: number[]) => qrot(A.chest, v), sh = far(fig.solved.joints.R.shoulder); l.hand = mix(l.hand, add(sh, C([0.34, 0.12, 0.27])), h); l.palm = norm(mix(l.palm, C([0.7, 0.1, -0.5]), h)); l.elbow = norm(mix(l.elbow, C([0.1, -0.9, 0.4]), h)); if (L) { const d = norm(sub(add(L, scale(D, 0.15)), fig.solved.head)), nod = u > 1.25 && u < 2.45 ? 0.34 * Math.sin((u - 1.25) / 0.6 * 2 * Math.PI) : 0; A.gaze = norm(add(mix(A.gaze, d, 0.75 * h), [0, -nod, 0])); A.look = null; } } // whatever the wind is
    },
    set(fig, pose, s) {
      const j = s.joints.R, by = (fig.rig.by || [])[BI['foreR']] || 1, ax = norm(sub(j.elbow, j.wrist)), o = add(j.wrist, scale(ax, 0.052 * by)), w = fig.wind || [0, 0, 0], on = L && len(sub(o, L)) < 2; wetness = clamp(pose.wet || 0, 0, 1); const d = pose.deep ? norm(add(w, [0, -0.3, 0])) : hangs(w, wetness); D = on ? norm(add(mix(D, d, 0.35), [0, -1e-4, 0])) : d; K.dir = D; let r = sub(D, scale(ax, dot(D, ax))); r = len(r) > 0.05 ? norm(r) : norm(cross(ax, [0.3, 0.2, 1])); // the knot is on the side to which it blows
      const wide = 0.0375 * by; B = { kind: 'band', p: o, q: facing(r, ax), size: 1, girth: wide }; L = add(o, scale(r, wide * 1.12)); ph = fig.flap || 0;
    },
    draw(view) { if (!B || len(sub(view.eye, B.p)) > 70) return; const v = Math.min(1, len(hangs([1, 0, 0])) && Math.max(0, D[1] + 1)); W.draw(view, [B, { kind: 'strip', p: L!, q: [0, 0, 0, 1], size: 1, dir: D, wave: 0.15 + 0.85 * v, ph }]); },
    dispose() { W.dispose(); }
  };
  return K;
}
// ---------- the paper umbrella in her glass. It leans from the wind, turns in it, and above a certain wind folds over; she looks at it and does nothing
export const PAPER = { high: 0.128, wide: 0.062, folds: 15, after: 1.2, quick: 0.16, looks: 1.7 }; // m: height of its top and its radius; m/s of wind that turns it inside out, after so many s, and in how many s [A]; s she looks at it
const CORAL = [236, 78, 62], CREAM = [252, 240, 208], WOOD = [214, 176, 116];
const umbrella = () => { const m = new Mesh(), n = 48, H = PAPER.high; m.tube([[0, 0, 0], [0, H - 0.004, 0], [0, H + 0.008, 0]], [0.0016, 0.0016, 0.0022], WOOD, 0, 0, 6); for (let g = 0; g < 8; g++) { const P: number[][] = [], T: number[][] = [], k = n / 8, R = 5; for (let i = 0; i <= R; i++) for (let j = 0; j <= k; j++) { const a = (g + j / k) / 8 * 2 * Math.PI, e = Math.sin(j / k * Math.PI), r = PAPER.wide * i / R * (1 - 0.06 * e * i / R); P.push([r * Math.cos(a), H - 0.026 * (r / PAPER.wide) ** 1.6 - 0.0022 * (1 - e) * i / R, r * Math.sin(a)]); } for (let i = 0; i < R; i++) for (let j = 0; j < k; j++) { const o = i * (k + 1) + j; T.push([o, o + 1, o + k + 1], [o + 1, o + k + 2, o + k + 1]); } m.skin(P, T, g % 2 ? CREAM : CORAL, 1); } return m; };
export function createUmbrella(gl: WebGL2RenderingContext, { at, up }: { at: number[]; up: number[] }): Umbrella { // at, up: where it stands in the glass and which way, in the resting left hand
  const W = things(gl, { umbrella }), upright = norm(up); let much = 0, fold = 0, over = false, look = 9, turn = 0, T = null as Thing | null;
  const K: Umbrella = {
    ...plain, get over() { return over; },
    ask(fig, pose, A, dt, on) {
      if (!on) { over = false; much = fold = 0; look = 9; } const v = pose.deep ? 0 : len(fig.wind || [0, 0, 0]); much = v > PAPER.folds ? much + dt : Math.max(0, much - 2 * dt); if (!over && much > PAPER.after) { over = true; look = 0; } fold = clamp(fold + (over ? dt : -dt) / PAPER.quick, 0, 1); look += dt; turn += dt * Math.min(7, 0.55 * v) * (over ? 0.4 : 1);
      const h = pose.hers, busy = !h || h[0] > 0.1 || h[4] > 0.1 || h[5] > 0.1; if (look < PAPER.looks && !busy && T && fig.solved && pose.mode === 'lounge') { const w = ss(0, 0.3, look) * ss(PAPER.looks, PAPER.looks - 0.4, look); A.gaze = norm(mix(A.gaze, norm(sub(T.p, fig.solved.head)), w)); A.look = null; }
    },
    set(fig, pose, s) {
      const by = (fig.rig.by || [])[BI.handL] || 1, q = s.q[BI.handL], mine = !!pose.cup || pose.mode !== 'lounge' && !pose.hers, w = pose.deep ? [0, 0, 0] : fig.wind || [0, 0, 0], v = len(w), lean = scale(w, 0.34 * Math.min(1, v / 14) / Math.max(v, 1e-6)); // mine: the glass is gone, she has the stick itself
      const U = norm(add(mine ? qrot(q, flip(fig.rig.stem)) : qrot(q, upright), lean)); T = { kind: 'umbrella', p: mine ? add(s.joints.L.grip, scale(U, -0.03 * by)) : place(fig, s, 'handL', at), q: qmul(facing([1, 0, 0], U), qaxis(UP, turn % (2 * Math.PI))), size: by, fold: 1 - 1.9 * ss(0, 1, fold) };
    },
    draw(view) { if (T && len(sub(view.eye, T.p)) < 45) W.draw(view, [T]); },
    dispose() { W.dispose(); }
  };
  return K;
}
// ---------- one small program for all of them, made while he is already there
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform vec3 uAt,uDir,uEye;uniform vec4 uQ,uHow;out vec3 vN,vP,vC;
${WATER}
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
// uHow: size, and of the band its radius; how far the paper is folded, 1 to -.9; how much the strip waves; where its waves are
vec3 way(float u,float L,float s,vec3 W){float a=uHow.z*smoothstep(0.,.16,u)*.055,k=uHow.w*(1.+.13*s)-u*24.;return uAt+uDir*u*(1.-.10*uHow.z)+W*a*(sin(k)+.45*sin(2.*k+1.+s))+vec3(0.,-.05*(1.-uHow.z*.7)*u*u*4.*step(uDir.y,.2),0.);}
void main(){int part=int(aC.a*255.+.5)/16;vec3 p=aP,n=aN;vC=pow(aC.rgb,vec3(2.2));
 if(part==2){vec3 W=normalize(cross(uDir,vec3(0,1,0))+vec3(1e-3,0,2e-3)),S=normalize(cross(W,uDir));vec3 c=way(p.x,.4,p.z,W),d=normalize(way(p.x+.004,.4,p.z,W)-c);float w=.25*sin(uHow.w*.7-p.x*9.+p.z*2.);vec3 E=normalize(S+W*w);vP=c+E*p.y;vN=normalize(cross(d,E));}
 else if(part==3){float a=p.x*uHow.y*6.2832+uHow.w;vec3 d=normalize(uDir),W=normalize(cross(d,vec3(0,1,0))+vec3(1e-3,0,2e-3)),S=cross(W,d),r=W*cos(a)+S*sin(a);float sw=.022*uHow.z*p.x*sin(uHow.w*.6-p.x*7.);vP=uAt+uHow.x*(d*(p.x*length(uDir)+p.y)+r*p.z*(1.-.35*p.x)+W*sw);vN=r*n.z+d*.25*n.y;} // a spiral of peel: x how far along it, y across it, z from the middle; uDir: which way it hangs and how long it is; uHow.y: how often it goes round
 else{if(part==1){float H=${PAPER.high};p.y=H+(p.y-H)*uHow.y;n=normalize(vec3(n.x*uHow.y,n.y,n.z*uHow.y));}if(uHow.w<-.5){p.xz*=uHow.x;}else p*=uHow.x;vP=turn(uQ,p)+uAt;vN=turn(uQ,n);}
 gl_Position=seen(uVP,vP,uEye,0.);}`; // as he and his board are drawn, else he hides what is close before him
const FS = `#version 300 es
precision highp float;in vec3 vN,vP,vC;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp;uniform vec2 uSkin;
${AIR}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);if(dot(N,V)<0.)N=-N;vec3 SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);float a=dot(N,uSun),nl=max(a,0.)+uSkin.y*max(-a,0.),nh=max(dot(N,normalize(uSun+V)),0.),f=pow(1.-max(dot(N,V),0.),5.);
 vec3 c=vC*(SC*nl+mix(GR,SK,.5+.5*N.y))+uSkin.x*(SC*max(a,0.)*pow(nh,70.)*.5+mix(GR,SK,.5+.5*reflect(-V,N).y)*(.04+.5*f));c=far(c,vP,uEye)*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
export const theirCode = (): [string, string] => [VS, paintCode(FS)];
const SKIN: Record<Kind, number[]> = { pan: [0.45, 0], strap: [0.05, 0], egg: [0.55, 0.15], strip: [0.04, 0.35], band: [0.04, 0], umbrella: [0.10, 0.45], cup: [0.30, 0], orange: [0.30, 0.10], piece: [0.35, 0.40], pieces: [0.35, 0.40], peel: [0.22, 0.25], bucket: [0.40, 0.05], crab: [0.30, 0.05], legs: [0.30, 0.10] }; // how it shines, and how much sun comes through it
export const SHAPES = { pan, egg, strip, band, umbrella, strap };
export function things(gl: WebGL2RenderingContext, shapes: Partial<Record<Kind, () => Mesh>>) {
  let P = null as Prog | null, M = null as Partial<Record<Kind, Made>> | null; const make = () => { M = {}; compileLater(gl, ...theirCode()).then(p => { P = p; }, () => {}); for (const k in shapes) { const m = shapes[k as Kind]!(), o: Made = M[k as Kind] = { n: m.i.length, bufs: [], vao: gl.createVertexArray() }, buf = (d: Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer>, to: number) => { const b = gl.createBuffer(); gl.bindBuffer(to, b); gl.bufferData(to, d, gl.STATIC_DRAW); o.bufs.push(b); }; gl.bindVertexArray(o.vao); buf(new Float32Array(m.v), gl.ARRAY_BUFFER); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, 12 * i); } buf(new Uint8Array(m.c), gl.ARRAY_BUFFER); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 4, 0); buf(new Uint16Array(m.i), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); } };
  return {
    draw(view: Seen, list: Thing[]) {
      if (!gl) return; if (!M) make(); if (!P) return; const { p, u } = P; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, view.sun); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); setAir(gl, u, view); gl.disable(gl.CULL_FACE);
      for (const t of list) { const m = M![t.kind]!; gl.uniform3fv(u.uAt, t.p); gl.uniform4fv(u.uQ, t.q); gl.uniform3fv(u.uDir, t.dir || UP); gl.uniform2fv(u.uSkin, SKIN[t.kind]); gl.uniform4f(u.uHow, t.girth || t.size, t.fold ?? 1, t.wave || 0, t.girth ? -1 : t.ph || 0); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, Math.round(m.n * (t.part ?? 1)), gl.UNSIGNED_SHORT, 0); } gl.bindVertexArray(null);
    },
    dispose() { if (M) for (const k in M) { gl.deleteVertexArray(M[k as Kind]!.vao); M[k as Kind]!.bufs.forEach(b => gl.deleteBuffer(b)); } if (P) gl.deleteProgram(P.p); M = P = null; }
  };
}
