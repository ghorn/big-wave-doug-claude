import type { Break } from './breaks.js';
import type { Settings, Wave } from './field.js';
import type { Uniforms } from './draw.js';
// Why no two metres of a breaking wave do the same thing at the same time. docs/LINEUP.md says what is sourced and what is chosen.
// lumps() is the one place that sets how a slice differs from its neighbours: how much further in it breaks (e, metres, added to the reef line, so its clock runs later and its crest stays in line),
// q: the part of e that is fingers and narrow sections. Only the lip and the face have those; the water well behind the crest and beyond the trough goes by e - q (WaveField.smooth()).
// how hollow it is (m, the blend of the break's two solved sections) and how tall (h). wall() lets broken water rise and sink in heaps. Same maths on the CPU and, as LINEUP_GLSL, on the GPU.
// A slice still is a pure function of place, wave and time. e, m and h of one wave never change in time: the breaking edge runs over them, and that is what keeps its outline changing.
const TAU = 2 * Math.PI, hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, mix = (a: number, b: number, f: number) => a + (b - a) * f, clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// The strengths of one break, named above LINEUP
type Waves = { len: number[]; a: number[] };
interface Coast { reef: Waves & { p: number[] }; swell: Waves; finger: Waves; m: number[]; mr: number; h: number[]; hr: number; first: number[]; ahead: number[][]; broad?: number[]; teeth: number; wall: number[]; hum: number }
// Everything one swell at one break shares, see makeLineup(). K: waves per metre, P and W: phase and pace of each
export interface Lineup { c: Coast; key: string; u: number; far: number; K0: Float64Array; P0: Float64Array; K1: Float64Array; K2: Float64Array; K3: Float64Array; W3: Float64Array; M: Float64Array; H: Float64Array; teeth: number; broad: number[]; data?: Float32Array }
// What a slice has of its own: e, m, h and q as told above
export interface Lump { e: number; m: number; h: number; q: number }
const LOBE = 0.18, LOBES = [2.3, 0.6737]; // a finger is a root of sin^2 + LOBE^2: round heads with narrower notches between, not points. The strength that gives it the size of a sine wave, and its mean
const TEAR = [[1.3, 5, 0.75], [2.3, 9, -1.1], [0.41, 3, 0]]; // the lip's edge: waves per metre (for a wave of L = 10 m), share of the wave's own phase, drift in 1 / clock unit
const HEAP2 = 0.25; // heaps of whitewater stay within 1 +- its root of their mean height
export const BLEND = [0, 1]; // limits of the blend: the two solved sections. Beyond them the lip would still fall well, but land beside its own splash (tests/broken.test.mjs), so more hollowness has to come from a new section
// reef: four fixed sines, lengths and heights in metres. Read off the surveys by tools/lineup.mjs, except at Nazare, whose survey is too smooth: invented.
// swell, finger: lengths and heights as shares of the wave's scale L, with new phases for every wave. finger: where the lip lets go first, blunt tongues with narrower notches between.
// m, h: how far hollowness and height follow the swell's four sines; mr, hr: and the reef, per metre (shallower: hollower and taller).
// first: the drop at the peak that starts the wave, [how early, half width] in L. ahead: up to three sections, [how early or, below 0, how late; half width], least and most.
// broad: a section reaches only the lip and the face if its half width is below the first number, in L; above the second it takes the whole wave with it, back and trough too. Not given: they all stay on the lip and the face.
// teeth: how far apart in clock units the torn edge of the lip runs. wall: heaps of whitewater, share of the height; hum: how fast they come and go, 1/s.
export const LINEUP: Record<string, Coast> = {
  teahupoo: { reef: { len: [163, 114, 80, 61], a: [2.2, 1.4, 1.2, 0.4], p: [2.19, -2.39, 0.92, -1.13] }, swell: { len: [6.1, 3.7, 2.4, 1.6], a: [0.13, 0.14, 0.09, 0.03] }, finger: { len: [1.05, 0.72, 0.5, 0.34], a: [0.02, 0.014, 0.01, 0.006] },
    m: [0.2, -0.3, 0.3, 0.2], mr: 0.06, h: [0.056, -0.042, 0.042, 0.028], hr: 0.008, first: [0.4, 0.4], ahead: [[0.15, 0.9], [0.4, 1.6]], teeth: 0.018, wall: [0.252, 0.189, 0.147, 0.105], hum: 1.8 },
  pipeline: { reef: { len: [177, 78, 101, 43], a: [2.4, 1.8, 1.4, 1.2], p: [1.20, 1.24, -2.75, 2.32] }, swell: { len: [7, 4.3, 2.8, 1.8], a: [0.23, 0.21, 0.16, 0.07] }, finger: { len: [1.25, 0.84, 0.57, 0.39], a: [0.05, 0.04, 0.026, 0.016] },
    m: [0.3, -0.4, 0.4, 0.3], mr: 0.08, h: [0.07, -0.07, 0.056, 0.042], hr: 0.012, first: [0.5, 0.65], ahead: [[0.4, 0.45], [1, 1.1]], teeth: 0.035, wall: [0.336, 0.252, 0.189, 0.126], hum: 1.92 },
  mavericks: { reef: { len: [103, 53, 151, 32], a: [5.6, 4.6, 1.8, 1.7], p: [-1.87, -0.81, -1.17, -2.24] }, swell: { len: [6, 3.6, 2.3, 1.5], a: [0.22, 0.20, 0.11, 0.04] }, finger: { len: [1.05, 0.66, 0.41, 0.27], a: [0.045, 0.03, 0.018, 0.01] },
    m: [0.4, -0.5, 0.5, 0.3], mr: 0.05, h: [0.084, -0.07, 0.07, 0.042], hr: 0.008, first: [0.42, 0.28], ahead: [[0.35, 0.5], [0.8, 1.0]], teeth: 0.03, wall: [0.336, 0.252, 0.189, 0.126], hum: 1.44 },
  jaws: { reef: { len: [118, 50, 85, 40], a: [4.8, 1.5, 1.4, 0.9], p: [-1.27, -0.88, -1.47, -0.1] }, swell: { len: [6, 3.6, 2.3, 1.5], a: [0.16, 0.15, 0.18, 0.12] }, finger: { len: [1, 0.66, 0.44, 0.29], a: [0.045, 0.03, 0.018, 0.01] }, // the reef: the 15 m line of the map without its two corners, 0.3 of its lumps; finger: heights from Mavericks, as higher ones made bumps on the green face; the rest is chosen, between Mavericks and Nazaré
    m: [0.4, -0.5, 0.5, 0.3], mr: 0.05, h: [0.09, -0.06, 0.02, 0.005], hr: 0.008, first: [0.5, 0.2], ahead: [[0.5, 0.4], [1.1, 1]], teeth: 0.07, wall: [0.336, 0.252, 0.189, 0.126], hum: 1.44 },
  waimea: { reef: { len: [97, 68, 30, 43], a: [2.8, 1.6, 0.5, 0.5], p: [-1.11, 2.73, 1.54, 2.98] }, swell: { len: [6, 3.6, 2.3, 1.5], a: [0.22, 0.20, 0.11, 0.04] }, finger: { len: [1.05, 0.66, 0.41, 0.27], a: [0.045, 0.03, 0.018, 0.01] }, // the reef: the 10 m line of the map along the ledge, a tenth of its lumps; the rest is Mavericks'
    m: [0.4, -0.5, 0.5, 0.3], mr: 0.02, h: [0.09, -0.06, 0.02, 0.005], hr: 0.004, first: [0.42, 0.28], ahead: [[0.35, 0.5], [0.8, 1.0]], teeth: 0.03, wall: [0.336, 0.252, 0.189, 0.126], hum: 1.44 },
  sunset: { reef: { len: [144, 111, 69, 45], a: [0.7, 2.1, 1.5, 0.7], p: [-0.38, -0.01, 1.21, 2.05] }, swell: { len: [6.5, 3.9, 2.5, 1.7], a: [0.14, 0.12, 0.08, 0.04] }, finger: { len: [1.2, 0.8, 0.5, 0.35], a: [0.05, 0.035, 0.02, 0.01] }, // the reef: the lumps of the 5.5 m line of the map, a third as high; the rest is chosen, between Steamer Lane and Pipeline: sections that stand up and lie back. ahead: some let go up to 3 L early, a second peak beyond a green wall: Sunset's shifting peaks. Not more, or rides get short
    m: [0.3, -0.35, 0.3, 0.2], mr: 0.05, h: [0.07, -0.06, 0.045, 0.02], hr: 0.008, first: [0.5, 0.7], ahead: [[0.4, 0.5], [3.2, 0.8]], teeth: 0.05, wall: [0.2, 0.15, 0.12, 0.08], hum: 1.5 },
  ditch: { reef: { len: [100, 80, 60, 40], a: [0, 0, 0, 0], p: [0, 0, 0, 0] }, swell: { len: [6, 4, 2, 1], a: [0, 0, 0, 0] }, finger: { len: [1, 0.7, 0.5, 0.3], a: [0, 0, 0, 0] }, m: [0, 0, 0, 0], mr: 0, h: [0, 0, 0, 0], hr: 0, first: [0, 0.4], ahead: [[0, 0.5], [0, 1]], teeth: 0, wall: [0, 0, 0, 0], hum: 1 }, // no two metres differ: the machine pulls the same wave all along
  wedge: { reef: { len: [177, 78, 101, 43], a: [1.2, 0.9, 0.5, 0.4], p: [1.20, 1.24, -2.75, 2.32] }, swell: { len: [7, 4.3, 2.8, 1.8], a: [0.23, 0.21, 0.16, 0.07] }, finger: { len: [1.25, 0.84, 0.57, 0.39], a: [0.05, 0.04, 0.026, 0.016] }, // the bottom is even sand: small lumps, chosen; the rest is Pipeline's
    m: [0.3, -0.4, 0.4, 0.3], mr: 0.08, h: [0.07, -0.07, 0.056, 0.042], hr: 0.012, first: [0.5, 0.65], ahead: [[0.4, 0.45], [1, 1.1]], teeth: 0.035, wall: [0.336, 0.252, 0.189, 0.126], hum: 1.92 },
  steamer: { reef: { len: [150, 101, 50, 37], a: [6, 2, 0.8, 0.8], p: [-0.54, 0.79, -0.11, -0.39] }, swell: { len: [7, 4.1, 2.6, 1.7], a: [0.24, 0.2, 0.12, 0.08] }, finger: { len: [1.5, 0.9, 0.55, 0.35], a: [0.06, 0.04, 0.02, 0.01] }, // the reef read off the map, the rest chosen: a soft wave that crumbles all along, so small swings of m and h, short sections, low heaps, and low fingers: they also shape the green face ahead of the break, and higher ones shook a board there more than the wind's chop does
    m: [0.1, -0.12, 0.12, 0.08], mr: 0.012, h: [0.042, -0.035, 0.035, 0.021], hr: 0.004, first: [0.3, 0.6], ahead: [[0.15, 0.6], [0.35, 1.4]], teeth: 0.07, wall: [0.06, 0.047, 0.04, 0.024], hum: 1.44 },
  rincon: { reef: { len: [150, 101, 50, 37], a: [3, 1.2, 0.5, 0.4], p: [-0.54, 0.79, -0.11, -0.39] }, swell: { len: [7, 4.1, 2.6, 1.7], a: [0.24, 0.2, 0.12, 0.08] }, finger: { len: [1.4, 0.86, 0.54, 0.35], a: [0.055, 0.037, 0.02, 0.01] },
    m: [0.16, -0.2, 0.18, 0.12], mr: 0.016, h: [0.05, -0.042, 0.035, 0.021], hr: 0.005, first: [0.35, 0.6], ahead: [[0.2, 0.55], [0.5, 1.2]], teeth: 0.06, wall: [0.1, 0.078, 0.06, 0.04], hum: 1.44 },
  nazare: { reef: { len: [173, 97, 61, 44], a: [3, 3.5, 3, 2], p: [0.7, 2.9, -1.6, 1.1] }, swell: { len: [6, 3.4, 2.1, 1.4], a: [0.26, 0.26, 0.19, 0.08] }, finger: { len: [0.9, 0.58, 0.38, 0.24], a: [0.05, 0.032, 0.015, 0.006] },
    m: [0.4, -0.5, 0.5, 0.3], mr: 0.03, h: [0.098, -0.098, 0.084, 0.056], hr: 0.006, first: [0.7, 0.85], ahead: [[0.45, 0.9], [0.9, 1.5]], broad: [0.5, 1.2], teeth: 0.04, wall: [0.378, 0.294, 0.21, 0.147], hum: 1.5 },
};
// How uneven each kind is against the main one of its break. Not listed: 1.
export const UNEVEN: Record<string, Record<string, number>> = { teahupoo: { south: 1.6, west: 0.75, closeout: 1.3, small: 2.3 }, pipeline: { straight: 1.2, small: 1.2 }, mavericks: { small: 0.7, squared: 1, slab: 0.8, wide: 0.9 }, nazare: { small: 1.2, hollow: 0.9, wall: 1, cap: 0.8 }, jaws: { small: 0.9, closeout: 1.1 }, waimea: { small: 0.8, closeout: 1.1 }, sunset: { small: 0.8, bowl: 1.1 }, wedge: { small: 1.1 }, steamer: { small: 0.8, steep: 1.1 }, rincon: { small: 0.8, section: 1.15 }, ditch: {} };
// Everything one swell at one break shares. L: the break's wave scale. uneven: a multiplier for all of it, 0 for the even waves of before.
export function makeLineup(def: Break, key: string, s: Settings, L: number): Lineup {
  const c = LINEUP[key], k = (v: Waves) => Float64Array.from(v.len, l => TAU / l), u = s.uneven ?? 1, near = Math.abs(def.reach) * 2.2 + 60;
  return { c, key, u, far: near, K0: k(c.reef), P0: Float64Array.from(c.reef.p), K1: k(c.swell).map(q => q / L), K2: k(c.finger).map(q => 0.5 * q / L), K3: Float64Array.from([2.9, 1.7, 1.15, 0.8], l => TAU / (l * L)), W3: Float64Array.from([0.55, -0.85, 1.2, -1.6], q => q * c.hum), M: Float64Array.from(c.m), H: Float64Array.from(c.h), teeth: c.teeth * u, broad: c.broad || [98, 99] };
}
// What belongs to wave i: strengths and phases. w needs L, zp, dir, reach, kind, m.
export function lumpsOf(Q: Lineup, def: Break, seed: number, w: Wave, i: number) {
  const { c, u } = Q, r = (k: number) => hash(i, seed + 80 + k), g = u * (UNEVEN[Q.key][w.kind] ?? 1) * clamp(Math.sqrt(w.L / def.scale), 0.6, 1.25), L = w.L, D = new Float32Array(36), four = (o: number, f: (n: number) => number) => { for (let n = 0; n < 4; n++) D[o + n] = f(n); };
  four(0, n => g * c.reef.a[n]); four(4, n => g * L * c.swell.a[n] * mix(0.7, 1.3, r(n))); four(8, n => TAU * r(4 + n)); four(12, n => LOBES[0] * g * L * c.finger.a[n]); four(16, n => TAU * r(8 + n));
  // the first drop, close to the peak, then sections that let go before the edge gets there, or hold on after it
  four(20, n => n ? w.zp + w.dir * w.reach * (n === 1 ? mix(0.2, 0.36, r(12)) : n === 2 ? mix(0.42, 0.62, r(13)) : mix(0.66, 0.9, r(14))) : w.zp + w.dir * L * mix(-0.1, 0.25, r(12))); const [lo, hi] = c.ahead;
  four(24, n => 1 / (L * (n ? mix(lo[1], hi[1], r(14 + n)) : c.first[1]))); four(28, n => -Math.min(1, g) * L * (n ? mix(lo[0], hi[0], r(18 + n)) * (r(22 + n) < 0.3 ? -0.6 : 1) : c.first[0])); four(32, n => TAU * r(26 + n)); return { g: Math.min(1.3, g), d: D, b: [0, 1, 2, 3].map(n => ss(Q.broad[0], Q.broad[1], 1 / (L * D[24 + n]))) /* how broad each of the four is */ };
}
// e, m and h of wave w at z. No memory of the last places: whoever asks for a slice several times keeps it (locate() in src/field.js), and in a ride and a fall not one of a hundred questions was asked twice.
export function lumps<T extends Lump>(Q: Lineup, w: Wave, z: number, o: T) {
  if (!w.lump) { o.e = o.q = 0; o.m = w.m; o.h = 1; return o; }
  const f = 1 - ss(Q.far, 2 * Q.far, Math.abs(z)); let e = 0, m = w.m, h = 1, fast = 0;
  if (f > 0) {
    const { K0, P0, K1, K2, M, H, c } = Q, { d, g, b: B } = w.lump; let er = 0, es = 0, ew = 0, x = 0, dm = 0, dh = 0, eg = 0, gust = 0;
    for (let n = 0; n < 4; n++) { const s = Math.sin(K1[n] * z + d[8 + n]), q = (z - d[20 + n]) * d[24 + n]; er += d[n] * Math.sin(K0[n] * z + P0[n]); es += d[4 + n] * s; dm += M[n] * s; dh += H[n] * s; { const r = Math.sin(K2[n] * z + d[16 + n]); x += d[12 + n] * (Math.sqrt(r * r + LOBE * LOBE) - LOBES[1]); } const p = q * q * q * q, v = p > 746 ? 0 : d[28 + n] * Math.exp(-p), b = B[n]; ew += b * v; eg += (1 - b) * v; if (n === 2) gust = s; }
    fast = f * (eg - (1 + 0.6 * gust) * x); e = f * (er + es + ew) + fast; dm = f * (g * dm - c.mr * er); dh = f * (g * dh - c.hr * er); h = 1 + dh / Math.sqrt(1 + dh * dh / 0.09);
    const room = dm > 0 ? BLEND[1] - w.m : w.m - BLEND[0]; m = room > 1e-6 ? w.m + dm / Math.sqrt(1 + dm * dm / (room * room)) : w.m;
  }
  o.e = e; o.m = m; o.h = h; o.q = fast; return o;
}
// Height factor of broken water at section time te, s seconds after the wave broke at its peak: heaps that swell, run into each other and sink, each at its own pace. 1 before the lip lands and once the foam is old.
export function wall(Q: Lineup, w: Wave, z: number, te: number, s: number) {
  if (!w.lump) return 1; const on = ss(w.td + 0.1, w.td + 1.1, te) * (1 - ss(w.td + 6.5, w.td + 9, te)); if (!on) return 1; const { d, g } = w.lump; let a = 0; for (let n = 0; n < 4; n++) a += Q.c.wall[n] * Math.sin(Q.K3[n] * z + d[32 + n] + Q.W3[n] * s); a *= g; return 1 + on * a / Math.sqrt(1 + a * a / HEAP2);
}
// How far, in clock units, the torn edge of the lip runs ahead of its slice or hangs back, before it is shared out over the columns next to it (RAG in src/field.js). Lobes a few metres apart that start from nothing
// and draw out as the lip falls, sliding slowly along it, so the edge is never twice the same. It ends soon after the landing, or the foot of the whitewater would hang over a slit of air.
export function ragged(Q: Lineup, w: Wave, z: number, te: number) {
  if (te <= 0 || te >= w.td + 0.6 || !Q.teeth) return 0; const k = z / Math.sqrt(w.L / 10), p = (n: number) => Math.sin(0.5 * (TEAR[n][0] * k + TEAR[n][1] * w.seed + TEAR[n][2] * te)), r = (n: number) => { const s = p(n); return Math.sqrt(s * s + LOBE * LOBE) - LOBES[1]; };
  return Q.teeth * Math.min(te, w.td) / w.td * (1 - ss(w.td, w.td + 0.6, te)) * (1 + 0.4 * Math.sin(TEAR[2][0] * k + TEAR[2][1] * w.seed)) * LOBES[0] * (r(0) + 0.6 * r(1));
}
// Uniforms: uLs shared by the break, uLw per wave (previous, own, next).
export function lineupUniforms(gl: WebGL2RenderingContext, u: Uniforms, Q: Lineup) {
  if (!u.uLs) return; const D = Q.data ||= Float32Array.from([...Q.K0, ...Q.P0, ...Q.K1, ...Q.K2, ...Q.K3, ...Q.W3, ...Q.M, ...Q.H, ...Q.c.wall.map((v: number) => v), Q.c.mr, Q.c.hr, Q.far, Q.teeth, ...Q.broad, 0, 0]); gl.uniform4fv(u.uLs, D);
}
export const lineupWave: { (gl: WebGL2RenderingContext, u: Uniforms, waves: Wave[]): void; data?: Float32Array } = (gl: WebGL2RenderingContext, u: Uniforms, waves: Wave[]) => { if (!u.uLw) return; const D = lineupWave.data ||= new Float32Array(120); waves.forEach((w, k) => { D.set(w.lump.d, k * 40); D[k * 40 + 36] = w.lump.g; }); gl.uniform4fv(u.uLw, D); };
export const LINEUP_GLSL = `
uniform vec4 uLs[11];                    // reef k p | swell k | finger k | wall k, 1/s | m h of the swell | wall | mr hr far teeth | broad from to
uniform vec4 uLw[30];                    // per wave, 10 each: reef a | swell a p | finger a p | sections z 1/width depth | wall p | strength
vec4 lumps(int k,float z,float m0,float L){ // e m h q: the maths of lumps() in src/lineup.js
 float f=1.-smoothstep(uLs[9].z,2.*uLs[9].z,abs(z));if(f<=0.)return vec4(0,m0,1,0);
 int i=k*10;float g=uLw[i+9].x;vec4 s=sin(uLs[2]*z+uLw[i+2]),q=(z-uLw[i+5])*uLw[i+6],r;q*=q;float er=dot(uLw[i],sin(uLs[0]*z+uLs[1]));r=sin(uLs[3]*z+uLw[i+4]);float x=dot(uLw[i+3],sqrt(r*r+${LOBE * LOBE})-${LOBES[1]});
 vec4 v=uLw[i+7]*exp(-q*q),b=smoothstep(uLs[10].x,uLs[10].y,1./(L*uLw[i+6]));float e=er+dot(uLw[i+1],s)+dot(v,b),fast=dot(v,1.-b)-(1.+.6*s.z)*x,dm=f*(g*dot(uLs[6],s)-uLs[9].x*er),dh=f*(g*dot(uLs[7],s)-uLs[9].y*er),room=dm>0.?${BLEND[1].toFixed(1)}-m0:m0-(${BLEND[0].toFixed(1)});
 return vec4(f*(e+fast),room>1e-6?m0+dm/sqrt(1.+dm*dm/(room*room)):m0,1.+dh/sqrt(1.+dh*dh/.09),f*fast);}
float ragged(float z,float te,float L,float seed,float td){if(te<=0.||te>=td+.6)return 0.;float k=z/sqrt(L/10.);vec2 r=sin(.5*(vec2(${TEAR[0][0]},${TEAR[1][0]})*k+vec2(${TEAR[0][1]}.,${TEAR[1][1]}.)*seed+vec2(${TEAR[0][2]},${TEAR[1][2]})*te));r=sqrt(r*r+${LOBE * LOBE})-${LOBES[1]};
 return uLs[9].w*min(te,td)/td*(1.-smoothstep(td,td+.6,te))*(1.+.4*sin(${TEAR[2][0]}*k+${TEAR[2][1]}.*seed))*${LOBES[0]}*(r.x+.6*r.y);}
float wall(int k,float z,float te,float td,float s){float on=smoothstep(td+.1,td+1.1,te)*(1.-smoothstep(td+6.5,td+9.,te));if(on<=0.)return 1.;float a=uLw[k*10+9].x*dot(uLs[8],sin(uLs[4]*z+uLw[k*10+8]+uLs[5]*s));return 1.+on*a/sqrt(1.+a*a/${HEAP2});}
`;
