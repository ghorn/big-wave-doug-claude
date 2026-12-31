// What Ella and Fabriel have with them: a cup with a lid, and an orange peeled in one long spiral. Held in one hand, put away when both are needed, taken up again after it. They only look: nothing here weighs anything or pushes anybody.
//   export const keep = gl => createCup(gl, { hues, mouth, belt })   export const keep = gl => createOrange(gl, { mouth, teeth })   in a rider's file; what the figure and the gear ask of it: theirs.js
// mouth: the middle of the lips, belt, teeth: where it is put away, { b, p, up }, all in the resting figure
import { add, sub, scale, cross, dot, norm } from '../math.js'; import { Mesh } from '../life/figures.js'; import { BI, qrot, qmul, qaxis, slerp, facing, ss, clamp, compileLater } from './body.js'; import { free, moves, place, keepDry } from './keep.js'; import { WATER, setAir } from './air.js'; import { things, swims, hangs, plain, ring } from './theirs.js';
import type { Prog } from '../draw.js';
import type { Asked, Rig, Seen, Side } from './body.js';
import type { Held, Keep } from './keep.js';
import type { Adrift, Thing } from './theirs.js';
// Where a thing is put away, in the resting figure: the bone, the place, which way it stands and which way its front looks
export interface Stow { b: string; p: number[]; up: number[]; x: number[] }
interface Quiet { t: number; k: number; at?: number; step(pose: Asked, on: boolean | null, b: number, may: boolean): Quiet }
// at, q: where it is and how turned; arm, when: how much of the performance is done, and since when; checks: she looks whether the lid has held; steams; away: 1 when it is put away; left: pieces of the orange
export interface Cup extends Keep { readonly arm: number; readonly when: number; readonly at?: number[]; readonly q?: number[]; readonly checks: boolean; readonly steams: boolean; readonly away?: number }
export interface Orange extends Keep { peel: Adrift; dir: number[]; readonly arm: number; readonly when: number; readonly at?: number[]; readonly left: number; readonly away?: number }
const len = (v: number[]) => Math.hypot(...v), mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k), UP = [0, 1, 0], flip = (p: number[]) => [p[0], p[1], -p[2]], rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const level = (v: number[]) => { const l = Math.hypot(v[0], v[2]); return l > 1e-3 ? [v[0] / l, 0, v[2] / l] : [1, 0, 0]; };
const out = (rig: Rig, S: Side) => { const n = norm(cross(rig.stem, rig.dir)); return S === 'R' ? n : flip(n); }; // out of the palm
// When he has nothing to do: a performance of so many seconds, now and then. Broken off at once when he is wanted or turns hard
export const QUIET = { first: 2.7, least: 45, most: 90, calm: 0.35, wild: 0.9 };
export const quiet = (secs: number, seed: number) => { let left = QUIET.first, turns = 0, q0 = null as number[] | null; const o: Quiet = { t: -1, k: 0, step(pose, on, b, may) {
  const q = pose.q || [0, 0, 0, 1], rest = pose.rest || 0; if (!on) { o.t = -1; o.k = 0; turns = 0; } else if (b > 0 && q0) { const d = Math.min(1, Math.abs(q.reduce((s, x, i) => s + x * q0![i], 0))); turns += (2 * Math.acos(d) / b - turns) * (1 - Math.exp(-b / 0.2)); } q0 = [...q]; left -= b;
  if (o.t < 0 && o.k === 0 && left <= 0 && may && rest > secs + 0.4 && turns < QUIET.calm) { o.t = 0; seed = seed * 16807 % 2147483647; left = QUIET.least + (QUIET.most - QUIET.least) * seed / 2147483647; } else if (o.t >= 0) { o.t += b; if (o.t > secs || !may || !(rest > 0) || turns > QUIET.wild) o.t = -1; }
  o.k = clamp(o.k + (o.t >= 0 ? b / 0.3 : -b / 0.35), 0, 1); if (o.t >= 0) o.at = o.t; return o; } }; return o; }; // at: how far the performance is, or was; k: how much of it he does
// ---------- the cup: 0 the middle of its bottom, y up, the hole in the lid on the side of -x, which is hers
export const CUP = { high: 0.112, low: 0.0285, wide: 0.0375, hold: 0.058 }; // m: height with the lid, radius below and above, how high she holds it
const cup = (H: { navy: string; ice: string }) => () => { const m = new Mesh(), { high: h, low: a, wide: w } = CUP, t = h - 0.014, at = (y: number) => a + (w - a) * y / t, W = rgb(H.navy), L = rgb(H.ice); m.loft([ring(a - 0.003, 0), ring(a, 0.002), ring(at(0.030), 0.030)], W); m.loft([ring(at(0.030) + 0.0016, 0.030), ring(at(0.031) + 0.0022, 0.032), ring(at(0.074) + 0.0022, 0.074), ring(at(0.076) + 0.0016, 0.076)], L); m.loft([ring(at(0.076), 0.076), ring(at(t), t)], W); m.loft([ring(w + 0.0018, t - 0.003), ring(w + 0.0026, t), ring(w + 0.0020, t + 0.005), ring(w - 0.003, t + 0.0062), ring(w - 0.005, h - 0.002), ring(w - 0.008, h), ring(w - 0.011, h - 0.004)], L); m.ball([-0.021, h - 0.0035, 0], [0.0035, 0.0012, 0.006], [28, 30, 44], 0, 0, 8); return m; };
export const SIP = { up: 0.9, drinks: 2.0, out: 2.7, holds: 4.0, checks: 1.7 }; // s: at her lips, she has drunk, it is held out to the sea, to when; how long she looks at it when she has come up
export function createCup(gl: WebGL2RenderingContext, { hues, mouth, belt }: { hues: { navy: string; ice: string }; mouth: number[]; belt: Stow }): Cup {
  const O: Held = { S: 'L' }, W = things(gl, { cup: cup(hues) }), S = createSteam(gl), Q = quiet(SIP.holds, 71); let mode0 = '', since = 9, looks = 9, T = null as Thing | null, hold = null as number[] | null, tilt = 0, U = null as number[] | null, clock = 0, cold = false;
  const K: Cup = {
    ...plain, get arm() { return Q.k; }, get when() { return Q.t; }, get at() { return T?.p; }, get q() { return T?.q; }, get checks() { return looks < SIP.checks; }, get steams() { return cold; }, get away() { return O.at; },
    ask(fig, pose, A, dt, on, far) {
      const m = pose.mode || 'stand', l = A.L, rope = m === 'tow' && !pose.bar && !!l.grip /* she holds it with one hand and has the cup in the other */, held = !!pose.bar || !!l.grip && !rope, limp = m === 'fallen' || m === 'swim', b = dt > 0 ? pose.beat ?? dt : 0; const came = m === 'swim' && mode0 !== 'swim'; since = on ? m === mode0 ? since + dt : 0 : 9; mode0 = m; clock = pose.t || 0;
      if (!on) looks = 9; else if (limp) { if (came) looks = 0; } else looks = 9; looks += dt;
      moves(O, held ? 1 : 0, held, on, dt, since); Q.step(pose, on, b, m === 'stand' && !held && O.at === 0 && !O.g); const c = fig.solved, g = ss(0, 1, O.g!), C = (v: number[]) => qrot(A.chest, v); tilt = 0; if (!c || !l.hand || held) return;
      const sh = far(c.joints.L.shoulder), has = O.at ? 0 : 1 - g; if (rope) l.hold = O.at ? 1 : g; if (m === 'prone' && has) keepDry(pose, l, 0.05, far); /* she paddles with it in her fist, the lid out of the water */ if (has && m !== 'fallen' && m !== 'swim' && m !== 'prone' && m !== 'kneel') { l.hand = mix(l.hand, add(sh, C([0.30, -0.24, 0.02])), 0.70 * has); l.elbow = norm(mix(l.elbow, C([-0.35, -0.9, -0.25]), 0.7 * has)); } if (has) { l.palm = norm(mix(l.palm, C([0.35, 0, 0.94]), 0.9 * has)); l.curl = Math.max(l.curl || 0, 0.52 * has); }
      if (g > 0) { const d = sub(far(place(fig, c, belt.b, add(belt.p, [0, 0.05, 0]))), sh); l.hand = mix(l.hand, add(sh, scale(d, Math.max(0.2, len(d) - 0.07) / len(d))), g); }
      if (hold && has) { const t = Q.at || 0, up = Q.k * ss(0, SIP.up, t) * ss(SIP.drinks + 0.5, SIP.drinks, t), o = Q.k * ss(SIP.drinks, SIP.out, t), by = (fig.rig.by || [])[BI.handL] || 1;
        if (up > 0) { tilt = up * (0.12 + 0.42 * ss(SIP.up - 0.1, SIP.up + 0.5, t)); const F = level(qrot(c.q[BI.head], [1, 0, 0])), q = facing(add(scale(F, Math.cos(tilt)), scale(UP, Math.sin(tilt))), add(scale(UP, Math.cos(tilt)), scale(F, -Math.sin(tilt)))), p = sub(place(fig, c, 'head', mouth), qrot(q, scale([-CUP.wide + 0.008, CUP.high, 0], by))); l.hand = mix(l.hand, far(sub(p, hold)), up); l.elbow = norm(mix(l.elbow, C([0.25, -0.85, -0.45]), up)); l.palm = norm(mix(l.palm, C([-0.1, 0, 1]), up)); A.gaze = norm(mix(A.gaze, add(F, [0, 0.10, 0]), 0.8 * up)); A.look = null; }
        if (o > 0) { l.hand = mix(l.hand, add(sh, add(scale(level(qrot(c.q[BI.head], [1, 0, 0])), 0.50), [0, -0.03, 0])), o); l.elbow = norm(mix(l.elbow, C([0, -0.95, -0.3]), o)); }
        const w = ss(0, 0.4, looks) * ss(SIP.checks, SIP.checks - 0.4, looks); if (w > 0) { l.hand = mix(l.hand, add(far(c.head), add(scale(level(sub(c.head, c.hips)), 0.34), [0, 0.10, 0])), w); l.elbow = norm(mix(l.elbow, C([0.1, -0.9, -0.3]), w)); if (T) { A.gaze = norm(mix(A.gaze, norm(sub(add(T.p, scale(qrot(T.q, UP), CUP.high)), c.head)), 0.9 * w)); A.look = null; } } } // the lid has held
    },
    set(fig, pose, s) {
      const by = (fig.rig.by || [])[BI.handL] || 1, q = s.q[BI.handL], G = s.joints.L.grip, limp = pose.mode === 'fallen', body = qrot(pose.q || [0, 0, 0, 1], UP), stem = qrot(q, flip(fig.rig.stem)), n = qrot(q, out(fig.rig, 'L')), F = level(qrot(s.q[BI.head], [1, 0, 0]));
      let u = limp ? stem : norm(add(UP, scale(body, 0.18))); u = norm(add(scale(u, Math.cos(tilt)), scale(F, -Math.sin(tilt)))); U = U && since > 0 ? norm(mix(U, u, 0.5)) : u; const X = norm(sub(F, scale(U, dot(F, U)))); let r = facing(X, U), p = add(G, add(scale(n, 0.016 * by), scale(U, -CUP.hold * by))); hold = sub(p, s.joints.L.wrist);
      const w = ss(0, 1, O.k!); if (w > 0) { r = slerp(r, qmul(s.q[BI[belt.b]], facing(belt.x, belt.up)), w); p = mix(p, place(fig, s, belt.b, belt.p), w); } T = { kind: 'cup', p, q: r, size: by }; cold = !fig.warm && !pose.deep && !limp && w < 0.5; if (cold) S.at(add(p, qrot(r, [-0.021 * by, CUP.high * by, 0])), fig.wind || [0, 0, 0], clock);
    },
    draw(view) { if (!T) return; const d = len(sub(view.eye, T.p)); if (d < 80) W.draw(view, [T]); if (cold && d < 16) S.draw(view); },
    dispose() { W.dispose(); S.dispose(); }
  };
  return K;
}
// ---------- a little steam from the hole in the lid: soft puffs, blown by the air as she feels it. No corners are stored
const PUFFS = 26, SVS = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uTip,uEye;uniform vec4 uAir;out vec2 vC;out float vA;
${WATER}
void main(){int k=gl_VertexID/6,j=gl_VertexID%6;vec2 c=vec2(j==1||j==2||j==4?1.:-1.,j==2||j==4||j==5?1.:-1.);float a=fract(uAir.w*1.1+float(k)/${PUFFS}.),h=fract(sin(float(k)*12.99)*437.5),v=length(uAir.xyz);vec3 w=uAir.xyz/max(v,1e-3)*min(v,3.5);
 vec3 p=uTip+w*a*a*.30+vec3(sin(uAir.w*2.+h*6.3)*.010*a,.13*a/(1.+.25*v),cos(uAir.w*1.7+h*9.)*.010*a),z=normalize(uEye-p),x=normalize(cross(vec3(0,1,0),z)),y=cross(z,x);float r=.009+.042*a;vC=c;vA=smoothstep(0.,.12,a)*(1.-a)*.50/(1.+.05*v);gl_Position=seen(uVP,p+(x*c.x+y*c.y)*r,uEye,0.);}`, SFS = `#version 300 es
precision highp float;in vec2 vC;in float vA;out vec4 o;uniform vec3 uSky,uSunCol;uniform float uExp;void main(){float d=dot(vC,vC);if(d>1.)discard;vec3 c=(uSky*1.0+uSunCol*.30)*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float a=vA*(1.-d)*(1.-d);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`;
export const steamCode: [string, string] = [SVS, SFS];
function createSteam(gl: WebGL2RenderingContext) {
  let P = null as Prog | null, vao = null as WebGLVertexArrayObject | null, tip = null as number[] | null, air = null as number[] | null; return {
    at(p: number[], wind: number[], t: number) { tip = p; air = [...wind, t % 1000]; },
    draw(view: Seen) { if (!gl || !tip) return; if (!vao) { vao = gl.createVertexArray(); compileLater(gl, ...steamCode).then(p => { P = p; }, () => {}); } if (!P) return; const { p, u } = P; gl.useProgram(p); setAir(gl, u, view); /* the sheet of water, for seen(); its uAir is another one and is set below */ gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uTip, tip); gl.uniform4fv(u.uAir, air!); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform1f(u.uExp, view.exposure ?? 0.92); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 6 * PUFFS); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); },
    dispose() { if (vao) gl.deleteVertexArray(vao); if (P) gl.deleteProgram(P.p); P = vao = null; } };
}
// ---------- the orange: 0 its middle, y up. Below it still has its peel, above he has freed the pieces, and the peel hangs from the edge in one spiral
export const ORANGE = { r: 0.037, pieces: 10, long: 0.30, round: 5.5, coil: 0.031, wide: 0.017 }; // m; how long the spiral hangs, how often it goes round, its radius and the width of the peel
const RIND = [240, 122, 14], PITH = [250, 226, 178], FLESH = [248, 152, 40];
const orange = () => { const m = new Mesh(), r = ORANGE.r, at = (a: number, k = 1) => ring(r * k * Math.cos(a), r * k * Math.sin(a), 24); m.loft([at(-1.5), at(-1.2), at(-0.8), at(-0.4), at(-0.05)], RIND, 0, 0, { caps: true }); m.loft([at(-0.05), at(-0.04, 0.93)], PITH, 0, 0, { caps: false }); m.ball([0, -0.004, 0], [r * 0.60, r * 0.60, r * 0.60], PITH, 0, 0, 12); return m; };
const piece = () => { const m = new Mesh(), r = ORANGE.r * 0.915, half = Math.PI / ORANGE.pieces * 0.94, rows = 7, R: number[][][] = []; for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 * 0.96 + Math.PI * 0.96 * i / rows, c = Math.cos(a), y = r * Math.sin(a), o = [[0.004 * c, y, 0]]; for (let j = 0; j <= 4; j++) { const b = half * (j / 2 - 1), k = r * c * (1 - 0.05 * Math.abs(j / 2 - 1) ** 3); o.push([k * Math.cos(b), y, k * Math.sin(b)]); } R.push(o); } m.loft(R, FLESH); return m; };
const peel = () => { const m = new Mesh(), n = 110; for (const [z, col] of [[ORANGE.coil, RIND], [ORANGE.coil - 0.0022, PITH]] as [number, number[]][]) { const P: number[][] = [], T: number[][] = [], N = m.v.length; for (let i = 0; i <= n; i++) { const w = ORANGE.wide * 0.5 * ss(0, 0.03, i / n + 0.01) * ss(1.0, 0.9, i / n - 0.004); for (const e of [-1, 1]) P.push([i / n, e * w, z]); } for (let i = 0; i < n; i++) { const o = 2 * i; T.push([o, o + 1, o + 2], [o + 1, o + 3, o + 2]); } m.skin(P, T, col, 3); for (let i = N; i < m.v.length; i += 6) { m.v[i + 3] = 0; m.v[i + 4] = 0; m.v[i + 5] = z === ORANGE.coil ? 1 : -1; } } return m; };
const pieces = () => { const o = new Mesh(), m = piece(), n = m.v.length / 6; for (let k = 0; k < ORANGE.pieces; k++) { const q = qaxis(UP, (k + 0.5) / ORANGE.pieces * 2 * Math.PI); for (let i = 0; i < m.v.length; i += 3) o.v.push(...qrot(q, m.v.slice(i, i + 3))); o.c.push(...m.c); for (const i of m.i) o.i.push(i + k * n); } return o; }; // all of them in one go: he takes the last first, so the rest is the beginning of it
export const SHAPES = { cup: cup({ navy: '#000000', ice: '#ffffff' }), orange, piece, pieces, peel };
export const EATS = { there: 0.8, takes: 1.1, mouth: 1.8, in: 2.1, down: 2.7, all: 4.2, floats: 14 }; // s: his left hand is at the orange, has a piece, is at his mouth, the piece is in it, the hand is on its way down; to when he chews
export function createOrange(gl: WebGL2RenderingContext, { mouth, teeth }: { mouth: number[]; teeth: Omit<Stow, 'x'> }): Orange {
  const O: Held = { S: 'R' }, W = things(gl, { orange, piece, pieces, peel }), Q = quiet(EATS.all, 113), E: Adrift = { is: 'on', p: [0, 0, 0], v: [0, 0, 0], q: [0, 0, 0, 1], s: [0, 0, 0], wet: -1, since: 0 }; let mode0 = '', since = 9, n = ORANGE.pieces, took = false, T = null as Thing | null, D = [0, -1, 0], pick = null as Thing | 1 | null, hold = null as number[] | null, U = null as number[] | null, t0 = NaN, was = null as number[] | null, v = [0, 0, 0], off = true, sway = 0, ph = 0, w0 = 0;
  const K: Orange = {
    ...plain, says: '', peel: E, dir: D, get arm() { return Q.k; }, get when() { return Q.t; }, get at() { return T?.p; }, get left() { return n; }, get away() { return O.at; },
    ask(fig, pose, A, dt, on, far) {
      const m = pose.mode || 'stand', r = A.R, l = A.L, held = !!r.grip || !!pose.bar, limp = m === 'fallen' || m === 'swim', b = dt > 0 ? pose.beat ?? dt : 0; since = on ? m === mode0 ? since + dt : 0 : 9; mode0 = m; if (!on) { E.is = limp ? 'gone' : 'on'; n = ORANGE.pieces; took = false; }
      moves(O, free(pose) && !held ? 0 : 1, held, on, dt, since); Q.step(pose, on, b, m === 'stand' && !held && !l.grip && O.at === 0 && !O.g); const c = fig.solved, g = ss(0, 1, O.g!), C = (v: number[]) => qrot(A.chest, v), t = Q.at || 0; pick = null; K.bite = [-0.034, ss(0, 1, O.k!)] /* what is between his teeth keeps them apart */; if (Q.k === 0) took = false; if (!c || !r.hand || held) return;
      const sh = far(c.joints.R.shoulder), has = O.at ? 0 : 1 - g, near = Q.k * ss(0, 0.6, t) * ss(EATS.down, EATS.in, t); if (has && m !== 'fallen') { r.hand = mix(r.hand, add(sh, C([0.31, -0.22, -0.02 - 0.06 * near])), has * (0.70 + 0.3 * near)); r.elbow = norm(mix(r.elbow, C([-0.35, -0.9, 0.25]), 0.7 * has)); } if (has) { r.palm = norm(mix(r.palm, C([0.25, 0.55, -0.75]), 0.9 * has)); r.curl = Math.max(r.curl || 0, 0.50 * has); }
      if (g > 0) { const d = sub(far(place(fig, c, teeth.b, teeth.p)), sh); r.hand = mix(r.hand, add(sh, scale(d, Math.max(0.2, len(d) - 0.08) / len(d))), g); r.elbow = norm(mix(r.elbow, C([0.1, -0.7, 0.7]), g)); }
      if (Q.k > 0 && has && T && l.hand && hold) { const fall = ss(EATS.down + 0.5, EATS.in, t), to = ss(EATS.takes, EATS.mouth, t), up = Q.k * ss(0, EATS.there, t) * fall, at = mix(add(T.p, [0, 0.030, 0]), place(fig, c, 'head', add(mouth, [0.012, 0, 0])), to); l.hand = mix(l.hand, far(sub(at, hold)), up); l.palm = norm(mix(l.palm, C([-0.45, -0.35, 0.8]), up)); l.elbow = norm(mix(l.elbow, C([0.1, -0.85, -0.5]), up)); l.curl = Math.max(l.curl || 0, 0.55 * up);
        if (t > EATS.takes && !took && Q.t >= 0) { took = true; K.says = 'peel'; /* the piece comes off */ n--; if (n < 4) n = 4; } pick = took && t < EATS.in ? 1 : null; const sees = Q.k * ss(0.1, 0.5, t) * ss(EATS.mouth, EATS.takes, t); if (sees > 0) { A.gaze = norm(mix(A.gaze, norm(sub(T.p, c.head)), 0.7 * sees)); if (sees > 0.3) A.look = null; }
        const open = ss(EATS.mouth - 0.3, EATS.mouth, t) * ss(EATS.in + 0.15, EATS.in, t), chew = ss(EATS.in + 0.1, EATS.in + 0.3, t) * ss(EATS.all, EATS.all - 0.4, t); K.bite = open > chew ? [-0.034, open * Q.k] : [-0.010 + 0.010 * Math.cos(9 * t), chew * Q.k]; }
    },
    set(fig, pose, s) {
      const by = (fig.rig.by || [])[BI.handR] || 1, q = s.q[BI.handR], limp = pose.mode === 'fallen', body = qrot(pose.q || [0, 0, 0, 1], UP), nR = qrot(q, out(fig.rig, 'R')); let u = limp ? qrot(q, fig.rig.stem) : norm(add(UP, scale(body, 0.3))); U = U && since > 0 ? norm(mix(U, u, 0.5)) : u; let r = facing(qrot(q, fig.rig.dir), U), p = add(s.joints.R.grip, add(scale(nR, 0.014 * by), scale(U, 0.012 * by)));
      const lift = s.joints.L; hold = sub(add(lift.grip, scale(qrot(s.q[BI.handL], flip(fig.rig.dir)), 0.028 * by)), lift.wrist); const w = ss(0, 1, O.k!); w0 = w; if (w > 0) { r = slerp(r, qmul(s.q[BI[teeth.b]], facing([0, 0, 1], teeth.up)), w); p = mix(p, place(fig, s, teeth.b, teeth.p), w); }
      const wind = pose.deep ? add(fig.wind || [0, 0, 0], [0, -0.3, 0]) : fig.wind || [0, 0, 0], d = pose.deep ? norm(wind) : hangs(scale(wind, 0.55), clamp(pose.wet || 0, 0, 1) * 0.5); D = T && since > 0 ? norm(add(mix(D, d, 0.30), [0, -1e-4, 0])) : d; K.dir = D; sway = Math.min(1, len(wind) / 12); ph = fig.flap || 0; T = { kind: 'orange', p, q: r, size: by }; if (pick) pick = { kind: 'piece', p: add(lift.wrist, hold), q: facing(qrot(s.q[BI.handL], flip(fig.rig.stem)), UP), size: by * 0.98 };
    },
    // Once a picture: where the peel is when it has come off. It stays in one piece
    out(t, { field, hips, wind = [0, 0, 0], loose, eye, dry, view }) {
      const dt = t - t0; if (dt !== 0) { const cut = !(dt > 0 && dt < 0.25); t0 = t; if (cut) { was = null; if (E.is === 'air' || E.is === 'wet') E.is = 'gone'; } if (was && !cut) { const x = scale(sub(hips, was), 1 / dt); if (len(x) < 40) v = mix(v, x, 1 - Math.exp(-dt / 0.07)); }
        if (E.is === 'on' && loose && !off && was && T) { E.is = 'air'; E.wet = -1; E.since = 0; E.w = null; E.p = [...T.p]; E.v = add(v, add(scale(level(sub(T.p, hips)), 0.9), [0, 1.6, 0])); E.q = facing(level(D), UP); E.s = [0.6, 2.2, 0.8]; } off = !!loose || !was; was = [...hips]; if (E.is === 'air' || E.is === 'wet') swims(E, field, t, dt, wind); }
      if ((E.is === 'air' || E.is === 'wet') && dry && len(sub(eye, E.p)) < 60) W.draw(view, [spiral(add(E.p, [0, 0.010, 0]), qrot(E.q, [1, 0, 0]), ORANGE.long * 0.9, T ? T.size : 1, 0.2, 0)]);
    },
    draw(view) { if (!T || len(sub(view.eye, T.p)) > 80) return; const L: Thing[] = [T], by = T.size; if (n > 0) L.push({ kind: 'pieces', p: T.p, q: T.q, size: by, part: n / ORANGE.pieces }); if (pick) L.push(pick as Thing); if (E.is === 'on') { const e = add(T.p, scale(D, ORANGE.r * 0.55 * by)); L.push(spiral(e, D, ORANGE.long * (1 - 0.74 * w0), by, sway, ph, 1 - 0.70 * w0)); } W.draw(view, L); },
    dispose() { W.dispose(); }
  };
  return K;
}
const spiral = (p: number[], d: number[], long: number, size: number, wave: number, ph: number, turns = 1): Thing => ({ kind: 'peel', p, q: [0, 0, 0, 1], dir: scale(d, long), size, fold: ORANGE.round * turns, wave, ph });
