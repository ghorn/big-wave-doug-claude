// A solved section moves at its own pace, and its water with it. What is shown often moves otherwise: a wave that only caps leans back, the shoulder at the end of the reef holds its shape and runs on at C,
// a surge over the shallows slows down, and old whitewater sinks. The solved velocity then no longer fits the surface. Here is what it lacks across the surface, so that water still moves with it.
// Along the surface the solved speed stays, and the inside follows only as far as the surface carries it: that part is approximate.
import { META, WIDTH, T_PRE, tauOf, rowOf as rowAt, ROWS } from './layout.js'; import { CH } from './atlas.js';
const rowOf = (te, td) => Math.min(ROWS - 1.001, Math.max(0, rowAt(te, td))), T0 = -6, next = {}; // the height of a coming wave stands still after T0, see WaveField.clock()
// Does this slice move at the solved pace? If not: x, speed of the reef's zero of the section; te, rate of its clock (0 before the first solved moment, where the shape stands still and runs in at C); a, rate of its height; all per unit of section time. j is from WaveField.clock() at time t.
export function pace(field, w, j, z, t) {
  if (j.pace !== undefined) return j.pace; if (j.tau - j.te < 1e-4 && j.life === 1 && !j.slid && !j.heave && j.tau > (field.def.ledge ? field.def.ledge[2] : T0)) return j.pace = null;
  const h = 2e-3; field.crestX(w, z, t + h * w.tu, next); return j.pace = { x: (next.xr + next.shift - j.xr - j.shift) / (h * w.L), te: (Math.max(next.te, -T_PRE) - Math.max(j.te, -T_PRE)) / h, a: (next.amp - j.amp) / h };
}
// Speed across the surface that column c lacks at this row, in sqrt(gL). (tx, ty): its tangent. u: its solved speed along x, Y: its solved height.
export function lack(field, w, j, p, row, c, tx, ty, u, Y) {
  const D = field.atlas.data, S = field.atlas.stride, r = Math.floor(row), dt = tauOf(r + 1, w.td) - tauOf(r, w.td), o = (r * WIDTH + c) * CH, h = WIDTH * CH, x = (r * WIDTH + META) * CH, A = field.ia * S, B = field.ib * S, m = j.m, rate = k => mix(D[A + k + h] - D[A + k], D[B + k + h] - D[B + k], m) / dt, vx = rate(x) + rate(o), vy = rate(o + 1);
  if (!(j.life > 1e-4)) return 0; return (j.push / j.life - p.te) * vx * ty - (p.x + j.push * u * (1 / j.life - 1)) * ty + (j.amp * (p.te - j.push / j.life) * vy + p.a * Y) * tx;
}
// The same for a column that goes part of the way by the clock without fingers (0 < FAR < 1, src/field.js): such columns make a surface that is neither section's, and the solved water would slip through it.
// u, v: solved speeds, p: pace(). The water moves at push * (u, a v), the surface at the rates of its row and of its height; lack() has dealt with a column that keeps to its own row alone, the rest is here. Returns what to add, in sqrt(gL), square to the section as it is before it is cut at the joints.
const add = { x: 0, y: 0 };
export function between(field, w, j, FAR, row, c, u, v, p) {
  add.x = add.y = 0; const F = FAR[c]; if (!(F > 0 && F < 1) || !j.lag || !(j.life > 1e-4)) return add; const D = field.atlas.data, S = field.atlas.stride, A = field.ia * S, B = field.ib * S, h = WIDTH * CH, m = j.m;
  const at = (row, c, k) => { const r = Math.floor(row), f = row - r, o = (r * WIDTH + c) * CH + k; return mix(mix(D[A + o], D[A + o + h], f), mix(D[B + o], D[B + o + h], f), m); }, rate = (row, c, k) => { const r = Math.floor(row), o = (r * WIDTH + c) * CH + k; return mix(D[A + o + h] - D[A + o], D[B + o + h] - D[B + o], m) / (tauOf(r + 1, w.td) - tauOf(r, w.td)); };
  const ra = rowOf(j.te + FAR[c - 1] * j.lag, w.td), rb = rowOf(j.te + FAR[c + 1] * j.lag, w.td), a = j.amp / j.life, dx = at(rb, c + 1, 0) - at(ra, c - 1, 0) + (FAR[c + 1] - FAR[c - 1]) * j.away / w.L, dy = j.amp * (at(rb, c + 1, 1) - at(ra, c - 1, 1)), l = Math.sqrt(dx * dx + dy * dy) || 1, tx = dx / l, ty = dy / l;
  const own = rate(row, META, 0), all = mix(rate(j.row, META, 0), rate(rowOf(j.te + j.lag, w.td), META, 0), F), k = j.push / j.life, n = j.push * a * (rate(row, c, 1) - v) * tx - (k * (own + rate(row, c, 0) - u) + (p ? p.te : 1) * (all - own)) * ty; add.x = -n * ty; add.y = n * tx; return add;
}
const mix = (a, b, f) => a + (b - a) * f;
