// A solved section moves at its own pace, and its water with it. What is shown often moves otherwise: a wave that only caps leans back, the shoulder at the end of the reef holds its shape and runs on at C,
// a surge over the shallows slows down, and old whitewater sinks. The solved velocity then no longer fits the surface. Here is what it lacks across the surface, so that water still moves with it.
// Along the surface the solved speed stays, and the inside follows only as far as the surface carries it: that part is approximate.
import { META, WIDTH, tauOf } from './layout.js'; import { CH } from './atlas.js';
const T0 = -6, next = {}; // the height of a coming wave stands still after T0, see WaveField.clock()
// Does this slice move at the solved pace? If not: x, speed of the reef's zero of the section; te, rate of its clock; a, rate of its height; all per unit of section time. j is from WaveField.clock() at time t.
export function pace(field, w, j, z, t) {
  if (j.pace !== undefined) return j.pace; if (j.tau - j.te < 1e-4 && j.life === 1 && !j.slid && j.tau > T0) return j.pace = null;
  const h = 2e-3; field.crestX(w, z, t + h * w.tu, next); return j.pace = { x: (next.xr + next.shift - j.xr - j.shift) / (h * w.L), te: (next.te - j.te) / h, a: (next.amp - j.amp) / h };
}
// Speed across the surface that column c lacks at this row, in sqrt(gL). (tx, ty): its tangent. u: its solved speed along x, Y: its solved height.
export function lack(field, w, j, p, row, c, tx, ty, u, Y) {
  const D = field.atlas.data, S = field.atlas.stride, r = Math.floor(row), dt = tauOf(r + 1, w.td) - tauOf(r, w.td), o = (r * WIDTH + c) * CH, h = WIDTH * CH, x = (r * WIDTH + META) * CH, A = field.ia * S, B = field.ib * S, m = w.m, rate = k => mix(D[A + k + h] - D[A + k], D[B + k + h] - D[B + k], m) / dt, vx = rate(x) + rate(o), vy = rate(o + 1);
  if (!(j.life > 1e-4)) return 0; return (j.push / j.life - p.te) * vx * ty - (p.x + j.push * u * (1 / j.life - 1)) * ty + (j.amp * (p.te - j.push / j.life) * vy + p.a * Y) * tx;
}
const mix = (a, b, f) => a + (b - a) * f;
