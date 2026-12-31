// The gust field: one function of (x, z, t) behind the wind a wing feels, dark ripple patches, whitecaps and, later, the map. docs/SEA.md.
// It is a sum of plane waves of air carried downwind: the fast part (5 to 1500 m, src/wind.js) and slow ones here, 3 minutes to an hour long, the wind picking up and dying down.
// The water answers late. For a travelling sine a lag is a smaller height and a shifted phase, so ripples and whitecaps lag the wind and are still a pure function of place and time.
import { gustModes, seaIntensity, defaultGust } from './wind.js';
const TAU = 2 * Math.PI, hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
// Sine and cosine by folding and a short polynomial, within 6e-8. Several times quicker than Math.sin, which matters with a hundred waves to a question, and the same on every machine.
export const sin = (p: number) => { p *= 0.15915494309189535; p += 0.25; p = 0.25 - Math.abs(p - Math.floor(p) - 0.5); const y = p * p; return p * (6.283185307179586 + y * (-41.34170224039975 + y * (81.60524927607504 + y * (-76.70585975306136 + y * (42.05869394489765 + y * -15.09464257682298))))); }, cos = (p: number) => sin(p + 1.5707963267948966);
// Periods in seconds and spread over mean wind of each band, from one-minute airport records (OPENWATER.md, section 2), times 1.25. Large patches travel at 1.2 times the 10 m wind (assumed).
export const SLOW = [[180, 480, 0.045], [480, 900, 0.036], [900, 1800, 0.033], [1800, 3600, 0.030]].map(([a, b, s]) => [a, b, 1.25 * s]), CARRY = 1.2, NSLOW = 12;
export const LAG = { ripple: 2, most: 30, drift: 0.8 }; // s; longest lag of breaking, s; m/s at which breaking waves carry their history along. Assumed, and rather short than long: docs/SEA.md, How fast should breaking answer a gust?
export const lagOf = (U: number) => Math.min(LAG.most, 30 * (9 / Math.max(U, 1)) ** 2);
// Rows of 5: number along the wind, across it, spread over mean wind, how much of it is across (as in gustModes), phase; then angular frequency.
export function slowModes(seed: number, U: number) {
  const n = NSLOW / SLOW.length, v = new Float64Array(NSLOW * 6); if (!(U > 0)) return v;
  SLOW.forEach(([a, b, s], q) => { for (let i = 0; i < n; i++) { const j = q * n + i, T = a * (b / a) ** ((i + 0.15 + 0.7 * hash(j, seed + 80)) / n), k = TAU / (T * CARRY * U), r = (0.7 + 1.1 * hash(j, seed + 81)) * (hash(j, seed + 82) < 0.5 ? -1 : 1); v.set([k, k * r, s * Math.sqrt(2 / n), -0.5 / r, TAU * hash(j, seed + 83), k * CARRY * U * (1 + 0.12 * (hash(j, seed + 84) - 0.5))], j * 6); } });
  return v;
}
export const windSet = (f: { s: Asked }) => { const s = f.s, dir = (s.windDir ?? 180) + (s.wind < 0 ? 180 : 0); return { speed: Math.abs(s.wind) * 0.514444, dir, gust: s.gust ?? defaultGust(dir), slow: s.slow ?? 1, seed: s.windSeed ?? s.seed }; };
// Of a field's settings those that make its wind. wind: knots; windDir: degrees; gust, slow: times the usual
export interface Asked { wind: number; windDir?: number; gust?: number; slow?: number; windSeed?: number; seed?: number }
// The gust now, as ripples have answered it, and as breaking has; m/s
export interface Felt { g: number; r: number; b: number }
export type Gust = ReturnType<typeof seaGust>;
// The gusts as the water sees them: along the wind, m/s at 10 m, at the sea surface. at() gives g now, r what ripples have made of it, b what breaking has. Rows of 8 in m: kx kz omega phase, then sine and cosine heights.
export function seaGust({ speed: U = 0, dir = 180, gust = 1, slow = 1, seed = 1 } = {}) {
  const a = dir * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), sg = gust * seaIntensity(U) * U, { m: F } = gustModes(seed), S = slowModes(seed, U), rows: number[][] = [], tb = lagOf(U);
  if (U > 0 && gust > 0) for (let i = 0; i < F.length; i += 7) rows.push([F[i], F[i + 1], (F[i] + F[i + 5]) * U, F[i + 4], F[i + 2] * sg]);
  if (U > 0 && gust * slow > 0) for (let i = 0; i < S.length; i += 6) rows.push([S[i], S[i + 1], S[i + 5], S[i + 4], S[i + 2] * U * gust * slow]);
  const n = rows.length, m = new Float64Array(n * 5), c = new Float64Array(n * 4); rows.forEach(([k, l, w, p, A], i) => { m.set([ca * k - sa * l, sa * k + ca * l, w, p, A], i * 5); [LAG.ripple, tb].forEach((T, q) => { const o = (w - (q ? k * LAG.drift : 0)) * T, L = 1 / (1 + o * o); c[i * 4 + q * 2] = A * L; c[i * 4 + q * 2 + 1] = A * o * L; }); });
  const G = { U, dir, ca, sa, n, m, c, ripple: LAG.ripple, breaking: tb, sigma: Math.sqrt(rows.reduce((q, r) => q + r[4] * r[4] / 2, 0)),
    at(x: number, z: number, t: number, o = {} as Felt) { let g = 0, r = 0, b = 0; for (let i = 0; i < n; i++) { const q = i * 5, p = m[q] * x + m[q + 1] * z - m[q + 2] * t + m[q + 3], s = sin(p), h = cos(p), j = i * 4; g += s * m[q + 4]; r += s * c[j] + h * c[j + 1]; b += s * c[j + 2] + h * c[j + 3]; } o.g = g; o.r = r; o.b = b; return o; },
    // For the GPU: kx, kz, phase at this instant about the point (x, z), omega; and the height now beside the lagged pairs. Phases are worked out in double precision.
    pack(x: number, z: number, t: number, A: Float32Array, B: Float32Array, C: { [i: number]: number }) { for (let i = 0; i < n; i++) { const q = i * 5, j = i * 4; A[j] = m[q]; A[j + 1] = m[q + 1]; A[j + 2] = (m[q] * x + m[q + 1] * z - m[q + 2] * t + m[q + 3]) % TAU; A[j + 3] = m[q + 2]; B.set(c.subarray(j, j + 4), j); C[i] = m[q + 4]; } return n; } };
  return G;
}
const made = new WeakMap<object, Gust>(); export const gustOf = (f: { s: Asked }) => { let g = made.get(f.s); if (!g) made.set(f.s, g = seaGust(windSet(f))); return g; }; // one for each setting of a field
export const NMODE = 36; // the most rows
// Where the GPU keeps what depends on the view: a map with angle across and the logarithm of distance up, so that its grain is the same share of distance everywhere, as a picture's is.
export const VIEW_GLSL = `
uniform vec4 uPo;uniform vec4 uPv; // cos and sin of the middle direction, 1 / angle covered, nearest scale r0 | eye x z, 1 / log(1 + R / r0), R
vec2 polar(vec2 p){p-=uPv.xy;float r=length(p);return vec2(atan(uPo.x*p.y-uPo.y*p.x,uPo.x*p.x+uPo.y*p.y+1e-9)*uPo.z+.5,log(1.+r/uPo.w)*uPv.z);}`;
export const GUST_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform vec4 uGa[${NMODE}],uGb[${NMODE}];uniform float uGc[${NMODE}];uniform int uGn;uniform vec4 uPo,uPv,uGo; // uGo: origin of the phases x z, scale, offset
void main(){float a=(vP.x*.5)/uPo.z,e=(vP.y*.5+.5)/uPv.z,r=uPo.w*(exp(e)-1.);vec2 d=r*vec2(uPo.x*cos(a)-uPo.y*sin(a),uPo.y*cos(a)+uPo.x*sin(a)),p=uPv.xy+d-uGo.xy;vec3 g=vec3(0);float dr=.03*(r+uPo.w);
 for(int i=0;i<uGn;i++){vec4 m=uGa[i],c=uGb[i];float q=dot(m.xy,p)+m.z,s=sin(q),h=cos(q),k=length(m.xy)*dr,w=exp(-.1*k*k);g+=w*vec3(s*uGc[i],s*c.x+h*c.y,s*c.z+h*c.w);} // patches finer than the map far off fade out
 o=vec4(g*uGo.z+uGo.w,1);}`;
