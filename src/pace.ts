// A solved section moves at its own pace, and its water with it. What is shown often moves otherwise: a wave that only caps leans back, the shoulder at the end of the reef holds its shape and runs on at C,
// a surge over the shallows slows down, and old whitewater sinks. The solved velocity then no longer fits the surface. Here is what it lacks across the surface, so that water still moves with it.
// Along the surface the solved speed stays, and the inside follows only as far as the surface carries it: that part is approximate.
import { META, WIDTH, T_PRE, tauOf, rowOf as rowAt, ROWS, LM } from './layout.js'; import { CH } from './atlas.js';
import type { WaveField, Wave, Joint } from './field.js';
// By how much a slice moves otherwise than the solved section, per unit of section time: x its zero, te its clock, a its height
export interface Rate { x: number; te: number; a: number }
const rowOf = (te: number, td: number) => Math.min(ROWS - 1.001, Math.max(0, rowAt(te, td))), T0 = -6, next = {} as Joint; // the height of a coming wave stands still after T0, see WaveField.clock()
// Does this slice move at the solved pace? If not: x, speed of the reef's zero of the section; te, rate of its clock (0 before the first solved moment, where the shape stands still and runs in at C); a, rate of its height; all per unit of section time. j is from WaveField.clock() at time t.
export function pace(field: WaveField, w: Wave, j: Joint, z: number, t: number): Rate | null {
  if (j.pace !== undefined) return j.pace; if (!j.ahead && j.tau - j.te < 1e-4 && j.life === 1 && Math.abs(j.thin - 1) < 1e-9 && !j.slid && !j.heave && j.tau > (field.def.ledge ? field.def.ledge[2] : T0)) return j.pace = null;
  const h = 2e-3; field.stand(w, z, t + h * w.tu, next); return j.pace = { x: (next.xr + next.shift - j.xr - j.shift) / (h * w.L), te: (Math.max(next.te, -T_PRE) - Math.max(j.te, -T_PRE)) / h, a: (next.amp - j.amp) / h };
}
// Rate of change of a stored value at a row: the slope at each stored moment, from the moments on both sides of it, and evenly from one to the next. The step from one moment to the next alone would do between them,
// but it changes at each of them, by up to 6 m/s at the foot of fresh whitewater, and the water and the air on it would jump.
const Q = { r: -1, td: 0, a: 0, d: 0, p: 0, q: 0 }; // the row and its neighbours, kept for the next question
function slope(D: Float32Array, A: number, B: number, m: number, row: number, td: number, k: number) {
  const r = Math.floor(row), f = row - r, h = WIDTH * CH; if (Q.r !== r || Q.td !== td) { const a = Math.max(0, r - 1), d = Math.min(ROWS - 1, r + 2); Q.r = r; Q.td = td; Q.a = a * h; Q.d = d * h; Q.p = 1 / (tauOf(r + 1, td) - tauOf(a, td)); Q.q = 1 / (tauOf(d, td) - tauOf(r, td)); }
  const a = Q.a + k, b = r * h + k, c = b + h, d = Q.d + k, u = (1 - f) * Q.p, v = f * Q.q; return (1 - m) * (u * (D[A + c] - D[A + a]) + v * (D[A + d] - D[A + b])) + m * (u * (D[B + c] - D[B + a]) + v * (D[B + d] - D[B + b]));
}
// Speed across the surface that column c lacks at this row, in sqrt(gL). (tx, ty): its tangent. u: its solved speed along x, Y: its solved height.
export function lack(field: WaveField, w: Wave, j: Joint, p: Rate, row: number, c: number, tx: number, ty: number, u: number, Y: number) {
  if (!(j.life > 1e-4)) return 0;
  const D = field.atlas.data, S = field.atlas.stride, A = field.ia * S, B = field.ib * S, rate = (k: number) => slope(D, A, B, j.m, row, w.td, k), vx = rate(META * CH) + rate(c * CH), vy = rate(c * CH + 1);
  const k = j.thin; return (j.push / j.life - p.te) * vx * ty - (p.x + j.push * u * (1 / j.life - k)) * ty + (j.amp * (p.te - j.push / j.life) * vy + p.a * Y) * tx;
}
// The same for a column that goes part of the way by the clock without fingers (0 < FAR < 1, src/field.js): such columns make a surface that is neither section's, and the solved water would slip through it.
// u, v: solved speeds, p: pace(). The water moves at push * (u, a v), the surface at the rates of its row and of its height; lack() has dealt with a column that keeps to its own row alone, the rest is here. Returns what to add, in sqrt(gL), square to the section as it is before it is cut at the joints.
const add = { x: 0, y: 0 };
export function between(field: WaveField, w: Wave, j: Joint, FAR: Float64Array, row: number, c: number, u: number, v: number, p: Rate | null) {
  add.x = add.y = 0; const F = FAR[c]; if (!(F > 0 && F < 1) || !j.lag || !(j.life > 1e-4)) return add; const D = field.atlas.data, S = field.atlas.stride, A = field.ia * S, B = field.ib * S, h = WIDTH * CH, m = j.m;
  const at = (row: number, c: number, k: number) => { const r = Math.floor(row), f = row - r, o = (r * WIDTH + c) * CH + k; return mix(mix(D[A + o], D[A + o + h], f), mix(D[B + o], D[B + o + h], f), m); }, rate = (row: number, c: number, k: number) => slope(D, A, B, m, row, w.td, c * CH + k);
  const ra = rowOf(j.te + FAR[c - 1] * j.lag, w.td), rb = rowOf(j.te + FAR[c + 1] * j.lag, w.td), a = j.amp / j.life, dx = at(rb, c + 1, 0) - at(ra, c - 1, 0) + (FAR[c + 1] - FAR[c - 1]) * j.away / w.L, dy = j.amp * (at(rb, c + 1, 1) - at(ra, c - 1, 1)), l = Math.sqrt(dx * dx + dy * dy) || 1, tx = dx / l, ty = dy / l;
  const own = rate(row, META, 0), all = mix(rate(j.row, META, 0), rate(rowOf(j.te + j.lag, w.td), META, 0), F), k = j.push / j.life, n = j.push * a * (rate(row, c, 1) - v) * tx - (k * (own + rate(row, c, 0) - u) + (p ? p.te : 1) * (all - own)) * ty; add.x = -n * ty; add.y = n * tx; return add;
}
// While the clock of a slice runs faster (plunge() in src/field.js) the water of its lip does all it does faster, along the surface too: lack() gives only what goes across. As seen from the crest, which keeps its own speed. Not the water that climbs the face or lies ahead: that comes in at the speed of the wave. In sqrt(gL).
const ramp = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const faster = (field: WaveField, w: Wave, j: Joint, c: number, tx: number, ty: number, u: number, v: number) => j.quick * ramp(LM.crest - 8, LM.crest + 4, c) * (1 - ramp(LM.cave - 22, LM.cave, c)) * ((u - field.C * w.tu / w.L) * tx + j.amp * v * ty);
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
