// What a rider never puts down: a paper cone in the right hand, something hand-rolled in the left (way.keeps in his file). It only looks: nothing here weighs anything or pushes anybody.
// Standing he has both in his hands; holding a rope they are held against it. On the wing he needs that fist for the handle, and the cone stands in the front of his impact vest. Otherwise it never leaves his right hand, not when he lies and strokes either: that hand dips in only as far as the fries stay dry (keepDry). When he needs his hands, lying, kneeling and swimming, the other is between his lips; he puts it there and takes it again with the hand it belongs to.
// Under water it goes out: no glow and no smoke, a few bubbles. On the next ride it burns again.
import { add, sub, scale, dot, norm } from '../math.js'; import { BI, qrot, qmul, slerp, facing, ss, clamp, compileLater } from './body.js'; import { createDrag, DRAG } from './drag.js'; import { WATER, setAir } from './air.js';
import type { Prog } from '../draw.js';
import type { Drag } from './drag.js';
import type { Water } from './spill.js';
import type { Aim, Asked, Drawn, Figure, Packed, Rig, Seen, Side, Solved, V3 } from './body.js';
const len = (v: number[]) => Math.hypot(...v), mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k), flip = (p: number[]) => [p[0], p[1], -p[2]];
// While he draws on it: how his left hand stands and which way the roll points. The hand goes where the roll in its fingers comes to lie between his lips; it comes from the side and from below, so that his face stays free
const DRAWS = { palm: norm([-0.35, 0.10, 0.93]), elbow: norm([0.15, -0.8, -0.75]), curl: 0.34, roll: norm([0.95, 0.06, 0.24]) };
const DRY = 0.16; // m his fist goes below the line of his hips while he strokes, a hand's breadth into the water: the rim of the cone is .13 over it
const LIFT = 0.20; // m less than that at the end of the stroke, beside his hips: there he lifts it out first
// A hand that strokes with something in it: the lowest part of the stroke is cut off softly, dry m under the line of the hips
export const keepDry = (pose: Asked, l: { hand: number[]; grip?: number[] | null }, dry: number, far: (p: number[]) => number[]) => { if (!l.hand || l.grip || !pose.hips || !pose.q) return; const B = far(pose.hips), n = qrot(pose.q, [0, 1, 0]), f = qrot(pose.q, [1, 0, 0]), h = l.hand, x = h[0] - B[0], z = h[2] - B[2], y = B[1] - (x * n[0] + z * n[2]) / Math.max(0.3, n[1]) - dry + LIFT * ss(0.55, 0.05, x * f[0] + (h[1] - B[1]) * f[1] + z * f[2]), d = h[1] - y; l.hand = [h[0], y + (d > 0.08 ? d : d < -0.08 ? 0 : (d + 0.08) ** 2 / 0.32), h[2]]; };
const TAKE = 0.26, BACK = 0.34, WAIT = 0.55; // s: to the place, from it again, and how long after he stood up
type Thing = 'cone' | 'roll';
// Which hand has a thing, and where it is. at: 1 when it is put down, 0 in the hand; k: the same, gently; g: how far the hand is on its way to the place
export interface Held { S: Side; at?: number; k?: number; g?: number }
// What the figure and the gear ask of anything a rider has of his own. out: once a picture, for what he feels and what he let go of. rim and the rest: only a cone and a roll have them. says: a sound it makes now, until the gear has taken it; slung: how many corners at the end of this level of the figure it draws with bones of its own, and those bones
export interface Keep {
  glow: number; bite: number[]; drag?: Drag; fill?: number; rim?: number[] | null; axis?: number[] | null; tip?: number[] | null; dir?: number[] | null; wide?: number; says?: string; readonly step?: string; readonly when?: number; readonly peeks?: number; heap(): number[]; slung?(fig: Figure, level: Drawn, raw: Packed | null): { n: number; m: Float32Array } | null;
  ask(fig: Figure, pose: Asked, a: Aim, dt: number, on: boolean | null, far: (p: number[]) => number[]): void; set(fig: Figure, pose: Asked, s: Solved): void; out?(t: number, now: Around): void; draw(view: Seen): void; dispose(): void;
}
// Where he is in a picture: the water, his hips, the air past him; loose: he is off his board; dry: the eye is out of the water
export interface Around { field: Water; hips: number[]; wind?: number[]; loose?: boolean; eye: number[]; dry?: boolean; view: Seen }
export interface Cone extends Keep {
  T: Record<Thing, Held>; fill: number; rim: number[] | null; axis: number[] | null; tip: number[] | null; dir: number[] | null; wide: number; drag: Drag;
}
// Where they are put, in the resting body: [bone, place, which way it stands, which way its front looks]
const PUT: Record<Thing | 'vest', [bone: string, place: number[], up: number[], ahead: number[]]> = { cone: ['chest', [-0.135, 1.497, 0.072], norm([-0.62, 1, 0.42]), [1, 0.4, 0.5]], vest: ['chest', [0.152, 1.340, 0.075], norm([0.24, 1, 0.26]), [1, -0.4, 0]], roll: ['head', null!, norm([0.82, -0.16, -0.46]), [0, 1, 0]] };
// For anything a rider has of his own (theirs.js too). free: may his hands hold it, in this pose?   place: a place of the resting body, in the world now
export const free = (pose: Asked) => { const m = pose.mode || 'stand'; return m === 'stand' || m === 'tow' || m === 'fallen' || !!pose.bar; };
export const place = (fig: Figure, s: Solved, b: string, p: number[]) => { const i = BI[b], by = fig.rig.by ? fig.rig.by[i] : 1; return add(s.o[i], qrot(s.q[i], scale(sub(p, fig.rig.org[i]), by))); };
// Putting it away and taking it again. o.at: 1 it is put away, 0 he has it; o.g: how far the hand is on its way there; o.k: the change from one to the other. want: where it should be; held: the hand holds a bar and cannot go; since: s in this pose
export const moves = (o: Held, want: number, held: boolean, on: boolean | null, dt: number, since: number) => { if (!on || o.at === undefined) { o.at = o.k = want; o.g = 0; } const goes = want !== o.at && (want || held || since > WAIT); if (goes && held) o.at = want; o.g = clamp(o.g! + (goes && !held ? dt / TAKE : -dt / BACK), 0, 1); if (goes && o.g >= 1) o.at = want; o.k = clamp(o.k! + (o.at ? dt : -dt) / 0.10, 0, 1); return o; };
export function createKeep(gl: WebGL2RenderingContext, { mouth, point = [0, 0, 0] }: { mouth: number[]; point?: number[] }): Cone {
  PUT.roll[1] = add(mouth, scale(PUT.roll[2], 0.030));
  const T: Record<Thing, Held> = { cone: { S: 'R' }, roll: { S: 'L' } }; let was = -1, mode0 = '', since = 9, lit = 1, deep = false, D = null as Prog | null, vao = null as WebGLVertexArrayObject | null, tip = null as number[] | null, t = 0, q0 = null as number[] | null, fromWrist = [0, 0, 0] /* from his left wrist to what its fingers hold */; const drag = createDrag();
  const keep: Cone = {
    glow: 1, bite: [0, 0], drag, T, fill: 1, rim: null, axis: null, tip: null, dir: null, wide: 0.054, // rim, axis: the middle of the cone's rim and the way it opens, wide: its radius; tip, dir: the end that burns and the way it points; all in the world. fill: how much is left in the cone, 1 to 0
    heap() { return keep.fill >= 1 ? [0, 0, 0, 0] : [...point, keep.fill > 0 ? 0.55 + 0.45 * keep.fill : 0.001]; },
    // Before the limbs are worked out: which hand goes where. a: what aim() asks for, far(p): a place in the world as aim() knows it
    ask(fig, pose, a, dt, on, far) {
      const m = pose.mode || 'stand', may = free(pose); since = on ? m === mode0 ? since + dt : 0 : 9; mode0 = m; deep = !!pose.deep; if (deep) lit = 0; else if (m !== 'fallen' && m !== 'swim' && !(pose.wet! > 0.95)) lit = Math.min(1, on ? lit + dt / 0.5 : 1);
      { const b = dt > 0 ? pose.beat ?? dt : 0, q = pose.q || [0, 0, 0, 1]; let d = 1; if (q0) d = Math.abs(q[0] * q0[0] + q[1] * q0[1] + q[2] * q0[2] + q[3] * q0[3]); q0 = [...q]; if (!on) drag.stop(); drag.step(b, { rest: pose.bar ? 0 : pose.rest || 0, turn: b > 0 ? 2 * Math.acos(Math.min(1, d)) / b : 0, ready: lit > 0.9 && (m === 'stand' || m === 'tow') /* not while he strokes: he needs his breath */ && (T.roll.k === 0 || T.roll.k === 1), lips: T.roll.at === 1 }); }
      if (m === 'prone') keepDry(pose, a.R, DRY, far);
      for (const k in T) { const o = T[k as Thing], want = k === 'cone' ? +!!pose.bar : may ? 0 : 1, l = a[o.S], held = !!l.grip; moves(o, want, held, on, dt, since);
        const h = k === 'roll' && !o.at ? ss(0, 1, drag.arm) : 0, g = Math.max(ss(0, 1, o.g!), h); if (g > 0 && fig.solved && l.hand && (!held || h > 0)) { const [b, p] = PUT[k === 'cone' ? 'vest' : k as Thing], to = far(place(fig, fig.solved, b, p)), sh = far(fig.solved.joints[o.S].shoulder), d = sub(to, sh); l.hand = mix(l.hand, h > 0 ? far(sub(place(fig, fig.solved, 'head', add(mouth, scale(DRAWS.roll, 0.026))), fromWrist)) : add(sh, scale(d, Math.max(0.2, len(d) - 0.085) / len(d))), g); if (held) l.hold = 1 - g; if (h > 0) { const Q = fig.solved.q[BI.head]; l.palm = norm(mix(l.palm, qrot(Q, DRAWS.palm), h)); l.elbow = norm(mix(l.elbow, qrot(a.chest, DRAWS.elbow), h)); l.curl += (DRAWS.curl - l.curl) * h; } }
        if (!o.at && !held && !(h > 0)) { const z = o.S === 'R' ? 1 : -1, w = 1 - g; l.palm = norm(add(scale(l.palm, 0.25), qrot(a.chest, k === 'cone' ? [0.25, 0.10, -z] : [0.05, -0.55, -0.8 * z]))); if (k === 'roll') l.curl = Math.max(l.curl, 0.34); else a.keeps = w; } }
    },
    // After it: where both are now, as two bones more
    set(fig, pose, s) {
      const J = fig.rig.J, size = (fig.rig.by || [])[BI.handR] || 1, now = {} as Record<Thing, { q: number[]; p: number[] }>, bar = !!pose.bar || (pose.mode === 'tow' && !!pose.hands), apart = sub(s.joints.R.grip, s.joints.L.grip), away = scale(apart, (1 - ss(0, 1, drag.arm)) / Math.max(0.05, len(apart))); // away: from the left hand to the right; against a bar the two lean away from each other, and his face stays free
      { const q = s.q[BI.handR], F = qrot(q, fig.rig.stem), H = qrot(q, fig.rig.dir), g = s.joints.R.grip, up = [0, 1, 0]; let U = bar ? norm(add(scale(up, 1.6), away)) : norm(add(F, scale(up, 0.8))); if (dot(U, up) < -0.2 && pose.mode !== 'fallen') U = norm(add(U, scale(up, 0.6)));
        now.cone = { q: facing(H, U), p: bar ? add(g, add(scale(away, 0.030 * size), scale(U, 0.098 * size))) : g }; }
      { const q = s.q[BI['fingL']], d = flip(fig.rig.dir), n = flip(palm(fig.rig)), f = flip(fig.rig.stem), kn = flip(J.knuckle); const p = add(kn, add(scale(d, 0.020), scale(f, 0.011))), i = BI['fingL'], by = fig.rig.by ? fig.rig.by[i] : 1, U = norm(add(qrot(q, add(add(scale(n, -1), scale(f, 0.35)), scale(d, 0.30))), bar ? add([0, 1.6, 0], scale(away, -1.1)) : [0, 0, 0])); /* against a bar it stands up from the fist */ now.roll = { q: facing(qrot(q, f), U), p: add(s.o[i], qrot(q, scale(sub(p, kn), by))) }; fromWrist = sub(now.roll.p, s.joints.L.wrist); }
      for (const k in T) { const o = T[k as Thing], [b, p, up, ahead] = k === 'roll' && !o.at && drag.arm > 0 ? ['head', add(mouth, scale(DRAWS.roll, 0.026)), DRAWS.roll, [0, 1, 0]] : PUT[k === 'cone' ? 'vest' : k as Thing], w = Math.max(ss(0, 1, o.k ?? 0), k === 'roll' ? ss(0.72, 1, drag.arm) : 0), i = BI['held' + o.S]; let { q, p: at } = now[k as Thing]; if (w > 0) { const Q = s.q[BI[b]]; q = slerp(q, qmul(Q, facing(ahead, up)), w); at = mix(at, place(fig, s, b, p), w); } s.q[i] = q; s.o[i] = at; }
      { const w = Math.max(ss(0, 1, T.roll.k ?? 0), ss(0.72, 1, drag.arm)), o = ss(0, 0.2, drag.breath) * ss(DRAG.blow, DRAG.blow - 0.3, drag.breath); keep.bite = w >= o ? [-0.035, w] : [-0.028, o]; } // his jaw, and how much it is kept there: shut on what is between his lips, a little open when he breathes out
      t = pose.t || 0; const v = len(fig.wind || [0, 0, 0]); keep.glow = lit * (0.30 + 0.70 * ss(2, 15, v)) * (0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)) + 0.9 * lit * drag.pull; { const q = s.q[BI.heldR]; keep.axis = qrot(q, [0, 1, 0]); keep.rim = add(s.o[BI.heldR], scale(keep.axis, 0.135 * size)); } tip = add(s.o[BI.heldL], qrot(s.q[BI.heldL], [0, 0.082 * size, 0])); keep.tip = tip; keep.dir = qrot(s.q[BI.heldL], [0, 1, 0]); keep.wide = 0.054 * size;
    },
    draw(view) {
      if (!gl || !tip || !deep) return; /* above the water nothing: smoke was tried twice and never looked like any */ if (!vao) { vao = gl.createVertexArray(); compileLater(gl, VS, FS).then(P => { D = P; }, () => {}); } if (!D || len(sub(view.eye, tip)) > 26) return;
      const { p, u } = D; gl.useProgram(p); setAir(gl, u, view); /* drawn as near as he is himself, or his face would cover what is before it */ gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform1f(u.uExp, view.exposure ?? 0.92);
      gl.uniform3fv(u.uTip, tip); gl.uniform1f(u.uT, t % 1000);
      gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 42); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    },
    dispose() { if (vao) gl.deleteVertexArray(vao); if (D) gl.deleteProgram(D.p); D = vao = null; }
  };
  return keep;
}
const palm = (rig: Rig) => norm(sub(sub(rig.thumb.grip, rig.J.wrist), scale(rig.dir, dot(sub(rig.thumb.grip, rig.J.wrist), rig.dir))));
// Under water: a few bubbles from the end that went out. No corners are stored: the vertex number says which.
const VS = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uEye,uTip;uniform float uT;out float vA;out vec2 vC;
${WATER}
void main(){int k=gl_VertexID/6,c=gl_VertexID%6;vec2 e=vec2(c==1||c==2||c==4?1.:-1.,c==2||c==4||c==5?1.:-1.);float f=float(k),a=fract(uT*(.55+.07*f)+f*.37),r=.0035+.0045*fract(f*.618);vec3 p=uTip+vec3(.03*sin(uT*5.+f*2.),.42*a,.03*cos(uT*4.3+f*3.))*vec3(a+.2,1.,a+.2),V=normalize(uEye-p),R=normalize(cross(vec3(0,1,0),V)+1e-5);p+=(R*e.x+cross(V,R)*e.y)*r;vC=e;vA=.55*sin(3.1416*a);gl_Position=seen(uVP,p,uEye,0.);}`;
const FS = `#version 300 es
precision highp float;in float vA;in vec2 vC;uniform vec3 uSky,uSunCol;uniform float uExp;out vec4 o;void main(){float r=length(vC);if(r>1.)discard;float a=vA*(.25+.75*smoothstep(.55,.95,r));vec3 c=(uSky*.55+uSunCol*.30)*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`;
export const bubbles = [VS, FS];
