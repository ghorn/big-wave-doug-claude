// The cameras of the two boards that fly, the wing and the surf foil. Each view is a plain function of what the ride does now: where round him the eye would like to be, how far off and how high, through which lens, and where in the picture he stands.
// FoilViews does the rest, the same for all: it brings the eye there without a kink and never fast, out of the way of the wing, over the water and over the waves between them. The horizon is always level.
//   front: before him, on the side where the wing is not.  wide: further off, he nearer the middle: the place, the wind, the next swells.  shoulder: behind him, past the wing.
//   with, against: down the way the swell runs, from behind him and from before him. They keep that direction whatever he does, so he carves in a picture that stands still.
import { HALF, X0, X1, AREA } from './outline.js';
import { CONTACT } from '../field.js';
export const FOILED: Record<string, string> = { front: 'Front', wide: 'Wide', shoulder: 'Over the shoulder', with: 'With the swell', against: 'Against the swell' };
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, ease = (dt: number, tc: number) => 1 - Math.exp(-dt / tc), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), RAD = Math.PI / 180;
// Two numbers are for a wide and for a tall screen.  az: where the eye stands, rad from the way he goes (from the swell's way in with and against), to the side away from the wing.  off: m from him.  up: m of the eye over the water level round him.
// lens: degrees from top to bottom.  x: how far off the middle he stands, toward where he comes from, by half the width.  y: how far over the middle his hips are, by half the height.  swing: how far the eye may go round to see past the wing, rad.
export const FRAMES: Record<string, Frame> = {
  front: { az: [0.6, 0.45], off: [10, 10], up: [1.3, 1.5], lens: [33, 45], x: [0.16, 0], y: [-0.16, 0.06], swing: 1 },
  wide: { az: [1.0, 2.3] /* upright from behind and beside him, or the narrow picture would not show the next swell */, off: [17, 19], up: [4.2, 5], lens: [48, 64], x: [0.5, 1.3], y: [-0.14, 0.04], swing: 0.9 },
  shoulder: { az: [2.72, 2.8], off: [4.9, 6], up: [2.5, 3], lens: [58, 68], x: [0.26, 0.9], y: [-0.27, 0.02], swing: 0.2 },
  with: { az: [Math.PI, Math.PI], off: [10, 11], up: [5.2, 5.6], lens: [50, 62], x: [0, 1], y: [-0.3, -0.12], swing: 0.6 },
  against: { az: [0, 0], off: [15, 17], up: [2.9, 3.2], lens: [30, 40], x: [0, 0], y: [-0.22, 0], swing: 1.4 },
};
// On a breaking wave the eye keeps to the wave, not to his turns; only over his shoulder it goes with him there too. az: rad from the way he runs along the wave, out toward the beach.  off, up: m, and more for each metre of the wave's height.
export const WAVES: Record<string, Beside> = {
  front: { az: [0.75, 0.95], off: [[8, 0.5], [8.5, 0.6]], up: [[1.2, 0.45], [1.5, 0.5]], lens: [42, 56], x: 0.32, y: [-0.2, 0], swing: 0.9 },
  wide: { az: [1.0, 1.2], off: [[16, 0.6], [17, 0.65]], up: [[3.6, 0.5], [4.2, 0.55]], lens: [46, 58], x: 0.28, y: [-0.12, 0.05], swing: 1.15 },
  with: { az: [1.5 * Math.PI, 4.1] /* upright a little from behind him, or the narrow picture would not show where he goes */, off: [[8.5, 0.55], [12, 0.65]], up: [[4.2, 0.9], [4.6, 1]], lens: [50, 62], x: [0, -0.9], y: [-0.25, -0.08], swing: 0.6 },
  against: { az: [0, 0], off: [[13, 0.5], [14, 0.6]], up: [[2.4, 0.6], [2.8, 0.65]], lens: [34, 46], x: 0, y: [-0.2, 0.02], swing: 1.75 },
};
const TURN = 0.7; // rad/s at most that the eye goes round him: a quarter turn in two seconds
const PUSH = 2; // rad/s2: how softly it sets off and stops; more than the glide needs to stop, or it would swing past
const HEAD = 0.66, BAND = [0.3, 0.6]; // m from his middle up to the top of his head; the line of the horizon keeps clear of the head by so much below its top and above it
const LOOK = 6, AHEAD = 0.3, OVER = 0.25; // places between them where the water is asked for, two a frame; s that it looks ahead; m that must be free over the water there
// Which way the swell runs that he feels, rad: the trains and the wind's own sea, each by how fast it lifts him. Those that run across the strongest are left out.
export function swellOf(F: PlayCamera['field']): number {
  if (!F.open) return 0; if (F.w === swellOf.of) return swellOf.is; const all = (F.trains || []).map(q => [q.h / q.T, q.dir * RAD]); if (F.sea?.Hs > 0) all.push([F.sea.Hs / F.sea.Tp, F.head]); all.sort((a, b) => b[0] - a[0]); let x = 0, z = 0; for (const [w, d] of all) if (Math.abs(wrap(d - all[0][1])) < 0.9) { x += w * Math.cos(d); z += w * Math.sin(d); }
  swellOf.of = F.w; return swellOf.is = x || z ? Math.atan2(z, x) : F.head || 0;
}
const A = [0, 0, 0], B = [0, 0, 0];
// How much the wing g is between p and e: 0 clear of it, 1 right behind it. It is taken as the V that its outline fills, with soft edges, so that the eye gives way before it covers him.
// room: m round its edge that count as covered by half already.
export function hides(g: Sail, ex: number, ey: number, ez: number, px: number, py: number, pz: number, room = 0) {
  const q = g.q, k = Math.sqrt((g.area || 6) / AREA), local = (x: number, y: number, z: number, o: number[]) => { x -= g.p[0]; y -= g.p[1]; z -= g.p[2]; const a = -q[0], b = -q[1], c = -q[2], w = q[3], u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), r = 2 * (a * y - b * x); o[0] = x + w * u + b * r - c * v; o[1] = y + w * v + c * u - a * r; o[2] = z + w * r + a * v - b * u; return o; };
  const a = local(ex, ey, ez, A), b = local(px, py, pz, B), d = b[1] - a[1]; let H = 0.2, x = 0, z = 0, s = 0; for (let i = 0; i < 3; i++) { const f = Math.abs(d) < 0.03 ? 0.5 : (H - a[1]) / d; if (i === 2 && (f < 0 || f > 1.02)) return 0; x = (a[0] + (b[0] - a[0]) * f) / k; z = Math.abs(a[2] + (b[2] - a[2]) * f) / k; s = Math.min(1, z / HALF); H = 0.12 + 0.4 * s ** 1.7; } /* its tips lie higher */
  const out = Math.max(z - HALF, x - (X0 - 1.4 * s * s * s), X1 + 0.5 * s - x); return clamp(0.5 - (out - room) / (0.7 + room), 0, 1);
}
export class FoilViews {
  constructor(camera: PlayCamera) { this.C = camera; this.at = new Float64Array(8); this.go = new Float64Array(8); this.b = [0, 0, 0]; this.v = [0, 0, 0]; this.need = new Float64Array(LOOK); this.pt = new Float64Array(6); this.out = new Float64Array(2 * CONTACT.stride); this.g = { p: null!, q: null!, area: 0 }; this.lee = 1; this.way = 1; this.to = 0; this.over = 0; this.n = 0; this.w = { az: 0, off: 8, up: 1, lens: 40, x: 0, y: 0, like: 0, swing: 0 }; }
  // Brings number i to where it should be without a kink, critically damped. T: about how long that takes, s; fast: at most so much a second; push: the most that its speed changes in a second
  glide(i: number, to: number, dt: number, T: number, fresh: boolean, fast = 1e9, push = 1e9) { const A = this.at, G = this.go; if (fresh) { G[i] = 0; return A[i] = to; } if (!(dt > 0)) return A[i]; const w = 2 / T, d = A[i] - to, v = G[i], e = Math.exp(-w * dt), q = v + w * d, was = A[i]; A[i] = to + (d + q * dt) * e; G[i] = (v - w * q * dt) * e; if (Math.abs(G[i] - v) > push * dt) { G[i] = v + Math.sign(G[i] - v) * push * dt; A[i] = was + (v + G[i]) / 2 * dt; } if (Math.abs(A[i] - was) > fast * dt) { A[i] = was + Math.sign(A[i] - was) * fast * dt; G[i] = clamp(G[i], -fast, fast); } return A[i]; }
  // What the view would like, in the open and on a wave. side: 1 when the wing is to the left of the way the eye counts from, so that it stands to the right; between them while it changes sides.
  open(k: Frame, tall: number, base: number, side: number, w: Wish) { const m = (p: number[]) => mix(p[0], p[1], tall); const a = w.like = m(k.az); w.az = a > Math.PI / 2 ? base + Math.PI - side * (Math.PI - a) /* it changes sides behind his back */ : base + side * a; w.off = m(k.off); w.up = m(k.up); w.lens = m(k.lens); w.x = m(k.x); w.y = m(k.y); w.swing = k.swing; }
  wave(k: Beside, tall: number, H: number, s: Scene, w: Wish) { const m = (p: number[]) => mix(p[0], p[1], tall), q = (p: number[][]) => mix(p[0][0] + p[0][1] * H, p[1][0] + p[1][1] * H, tall), a = m(k.az); w.up = q(k.up); if (H > 5) H = 5 + 0.35 * (H - 5); /* a giant wave fills the picture anyway: he must not be lost in it */ w.off = q(k.off); w.lens = m(k.lens) * (k === WAVES.wide ? 1 - 0.05 * Math.max(0, H - 5) : 1); w.y = m(k.y); w.x = k.x.length ? m(k.x) : k.x as number; w.swing = k.swing; w.az = a > 3.5 ? Math.PI + this.way * (1.5 * Math.PI - a) : a === 0 ? 0 : this.way * (Math.PI / 2 - a); }
  look(name: string, dt: number, t: number, s: Scene, aspect: number, fresh: boolean): Lens | null {
    const C = this.C, c = C.cam, T = c.target, a = C.a, pv = C.pv, b = this.b, v = this.v, F = C.field, tall = clamp((1.15 - aspect) / 0.65, 0, 1), on = s.crest > 0, H = on ? clamp(s.tall || 0, 0, 16) : 0, com = s.at || s.pose.rider.com, W = s.pose.wing, g = W ? this.g : null, w = this.w; if (g) { g.p = W!.p; g.q = W!.q; g.area = s.area; } /* s.area: m2 of the wing he holds */ if (!FRAMES[name] || s.over || s.tube > 0.3 && name !== 'front' && name !== 'against') return null; // after a fall, and for one behind him in a tube, the old cameras know better
    // The way he goes, slowly: a carve swings it, chop does not. Which side of that the wing is on.
    const sp = Math.hypot(pv[0], pv[2]), way = sp > 1.5 ? Math.atan2(pv[2], pv[0]) : fresh ? s.course ?? 0 : this.to; this.to = fresh ? way : wrap(this.to + (name === 'shoulder' ? wrap(way - this.to) * ease(dt, 0.08) /* over his shoulder it looks where he goes, in a turn too */ : clamp(wrap(way - this.to) * ease(dt, 1), -1.6 * dt, 1.6 * dt))); const X = Math.cos(this.to), Z = Math.sin(this.to);
    if (g) { const u = clamp((X * (g.p[2] - com[2]) - Z * (g.p[0] - com[0])) / 0.3, -1, 1); this.lee = fresh ? u : this.lee + (u - this.lee) * ease(dt, 0.7); } else if (fresh) this.lee = 1; if (on) { const d = Math.abs(pv[2]) > 2.5 ? Math.sign(pv[2]) : s.dir; this.way = fresh ? d : clamp(this.way + clamp(d - this.way, -0.7 * dt, 0.7 * dt), -1, 1); }
    const behind = name === 'shoulder', swell = name === 'with' || name === 'against', base = swell ? swellOf(F) : this.to; if (on && !behind) this.wave(WAVES[name], tall, H, s, w); else this.open(FRAMES[name], tall, base, -this.lee, w);
    // The point it follows: his middle, his own speed fed in so that it does not trail, his small turns and the chop left out. He never gets far from it.
    const loose = swell ? 0.9 : 0.35; for (let i = 0; i < 3; i++) { if (fresh) { b[i] = a[i]; v[i] = pv[i]; continue; } v[i] += (pv[i] - v[i]) * ease(dt, i === 1 ? 0.5 : loose); b[i] += (i === 1 ? 0.6 : 1) * v[i] * dt + (a[i] - b[i]) * ease(dt, i === 1 ? 0.45 : loose); }
    const far = Math.tan(w.lens * RAD / 2) * w.off, m = 0.3 * far * Math.min(1, aspect), dx = a[0] - b[0], dz = a[2] - b[2], dl = Math.hypot(dx, dz); if (dl > m) { b[0] += dx * (1 - m / dl); b[2] += dz * (1 - m / dl); } b[1] = clamp(b[1], a[1] - 0.25 * far, a[1] + 0.25 * far);
    // Past the wing. It hangs before him and to leeward, across more or less of the view, so no rule for the side holds: of a few places round the one it likes, or from before him to either side of his way, it takes the best one, where the wing covers neither him nor, from behind, the water he goes to, and stays there while that is as good as another.
    let turn = 0; if (g) { w.swing += 0.7 * clamp(-1.5 * (X * (g.p[0] - com[0]) + Z * (g.p[2] - com[2])), 0, 1); /* it hangs behind him when it flags */ const back = Math.cos(w.az - this.to) < -0.5 && !swell || name === 'with', two = !on && (name === 'front' || name === 'wide'), like = w.like, reach = Math.max(like + w.swing, 1.9), n = two ? 8 : 5, y = fresh ? com[1] + w.up - 1.4 : this.at[3], now = this.at[0]; let best = 1e9; for (let i = -n; i <= n; i++) {
      const az = two ? base + i / n * reach : w.az + i / n * w.swing, x = b[0] + w.off * Math.cos(az), z = b[2] + w.off * Math.sin(az); let h = 0; if (back) for (const l of [8, 20]) h += 0.5 * hides(g, x, y, z, com[0] + l * X, com[1] - 1, com[2] + l * Z); for (const u of [0.55, 0, -0.6]) h += hides(g, x, y, z, com[0], com[1] + u, com[2], 0.8);
      const cost = 2.5 * h + 0.2 * Math.abs(two ? Math.abs(i / n) * reach - like : i / n * w.swing) + (name === 'against' ? 0.8 * Math.abs(wrap(az - this.to)) : 0) /* rather on the side he goes to */ + (fresh ? 0 : (name === 'against' ? 0.9 : 0.3) * Math.abs(wrap(az - now))); if (cost < best) { best = cost; turn = az - w.az; } } }
    // Round him by the shorter way
    let az = w.az + turn; if (!fresh) az = this.at[0] + wrap(az - this.at[0]); az = this.glide(0, az, dt, swell ? 1.4 : behind ? 0.3 : 1, fresh, behind ? 1.2 * TURN : TURN, behind ? 6 * PUSH : PUSH); const off = this.glide(1, w.off, dt, 1, fresh, 6), x = b[0] + off * Math.cos(az), z = b[2] + off * Math.sin(az);
    // How high: over the water level, which is slower than the waves; over what stands between them a moment from now; and never with the horizon through his head.
    const P = this.pt, O = this.out, S = CONTACT.stride, q0 = com[1] - 0.5, seen = fresh ? LOOK : 2; for (let j = 0; j < seen; j += 2) { for (let i = 0; i < 2; i++) { const f = 0.3 + 0.7 * ((this.n + i) % LOOK) / (LOOK - 1); P[3 * i] = com[0] + (x - com[0]) * f + AHEAD * v[0]; P[3 * i + 1] = 1e3; P[3 * i + 2] = com[2] + (z - com[2]) * f + AHEAD * v[2]; } if (F.tops) F.tops(P, t + AHEAD, O, 2); else F.contactMany(P, t + AHEAD, O, 2); for (let i = 0; i < 2; i++) { const f = 0.3 + 0.7 * ((this.n + i) % LOOK) / (LOOK - 1), top = O[i * S]; this.need[(this.n + i) % LOOK] = f > 0.99 ? top + 1.2 : q0 + (top + OVER - q0) / f; } this.n = (this.n + 2) % LOOK; }
    const level = this.glide(2, com[1] - 1.45, dt, on ? 0.7 : 1.5, fresh); let y = level + w.up, wet = -1e9; for (const n of this.need) wet = Math.max(wet, Math.min(n, y + 7 + H)); y = Math.max(y, wet); const head = this.glide(6, com[1] + HEAD, dt, 0.8, fresh); const under = head - BAND[0] - 0.1; if (Math.max(y, wet) > under && (wet > under || y > head)) this.over = 4; else this.over = fresh ? 0 : Math.max(0, this.over - dt); y = this.over > 0 ? Math.max(y, head + BAND[1]) : Math.min(y, under); /* over his head or under it, and once over it for some seconds, not up and down with every swell */
    y = this.glide(3, y, dt, y > this.at[3] ? 0.55 : 1.4, fresh, 5); const floor = Math.max(C.top(x, z, t) + 0.4, F.bottom(x, z) + 1); if (y < floor) { y = this.at[3] = floor; this.go[3] = Math.max(0, this.go[3]); }
    // He in his place in the picture
    const lens = this.glide(4, w.lens, dt, 1, fresh), half = Math.tan(lens * RAD / 2), ux = b[0] - x, uz = b[2] - z, d = Math.hypot(ux, uz) || 1, rx = -uz / d, rz = ux / d; let px = w.x; if (px) px *= on && !behind ? clamp(3 * this.way * rz, -1, 1) : clamp(-2 * (X * rx + Z * rz), -1, 1); /* room before him, not behind him */ px = this.glide(5, px * (1 - 0.6 * tall), dt, 1, fresh); const py = this.glide(7, w.y + 0.45 * (s.card || 0) * tall, dt, 0.6, fresh);
    const yaw = Math.atan2(uz, ux) - Math.atan(px * half * aspect), pitch = Math.atan2(b[1] - y, d) - Math.atan(py * half); T[0] = x + 10 * Math.cos(yaw); T[1] = y + 10 * Math.tan(pitch); T[2] = z + 10 * Math.sin(yaw); c.eye[0] = x; c.eye[1] = y; c.eye[2] = z; c.fov = lens; c.roll = 0; c.near = 0.12; return c;
  }
}
import type { Lens, PlayCamera } from './camera.js';
import type { Scene } from './views.js';
// What it worked out last, and for which sea
export declare namespace swellOf { let of: Float64Array, is: number }
type Frame = Record<'az' | 'off' | 'up' | 'lens' | 'x' | 'y', number[]> & { swing: number };
// One number that is not a pair has no length
interface Single { length?: undefined; toFixed(digits?: number): string }
type Beside = Record<'az' | 'lens' | 'y', number[]> & Record<'off' | 'up', number[][]> & { x: number[] | number & Single; swing: number };
type Sail = { p: ArrayLike<number>; q: ArrayLike<number>; area?: number };
// What the view would like just now
type Wish = Record<'az' | 'off' | 'up' | 'lens' | 'x' | 'y' | 'like' | 'swing', number>;
export interface FoilViews extends Record<'lee' | 'way' | 'to' | 'over' | 'n', number>, Record<'at' | 'go' | 'need' | 'pt' | 'out', Float64Array<ArrayBuffer>> { C: PlayCamera; b: number[]; v: number[]; w: Wish; g: Sail }
