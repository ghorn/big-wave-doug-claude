// What the instruments read: lift and drag of hull, foil and wing, the wing's power, the wind he feels, and one word for what he is doing. It only listens; no force is changed here.
import { dot, len, toWorld } from './math.js'; import { GRID } from './hull.js';
import type { Info, Ride } from './index.js';
import type { Sail } from './hands.js';
import type { Vec } from './math.js';
const MID = (GRID >> 1) * 20 + 4, part = (): Part => ({ rest: [0, 0, 0], drag: 0, lift: 0 }), PARTS = ['hull', 'foil', 'wing'] as const;
// rest: the force without its drag, summed over the sub-steps; drag: summed likewise
interface Part { rest: number[]; drag: number; lift: number }
// a, d, F: room to reckon in. sum: since open(), over n sub-steps. held: s for which the word has been wrong; seen, up: when he last looked, at that and at the roof
export interface Meter { a: number[]; d: number[]; F: number[]; sum: Record<typeof PARTS[number], Part>; n: number; power: number; word: string | null; held: number; seen: number; roof: boolean; up: number }
export class Meter {
  constructor() { this.a = [0, 0, 0]; this.d = [0, 0, 0]; this.F = [0, 0, 0]; this.sum = { hull: part(), foil: part(), wing: part() }; this.n = 0; this.power = 0; this.word = null; this.held = 0; this.seen = -1; this.roof = false; this.up = 0; }
  reset() { this.word = null; this.held = 0; this.seen = this.up = -1; this.roof = false; this.n = 0; }
  open() { for (const k of PARTS) { const s = this.sum[k]; s.rest.fill(0); s.drag = 0; } this.n = 0; this.power = 0; }
  mark(F: Vec) { for (let i = 0; i < 3; i++) this.a[i] = F[i]; }
  // Splits a force into drag along the flow this part meets (v: its own speed less the medium's) and the rest.
  split(s: Part, F: Vec, v: Vec) { const l = len(v), D = l > 1e-3 ? -dot(F, v) / l : 0; s.drag += D; for (let i = 0; i < 3; i++) s.rest[i] += F[i] + (l > 1e-3 ? D * v[i] / l : 0); }
  // After the hull, and again after the foil: what was added to the force on the board (body axes) since mark().
  hull(k: Ride) { this.water(k, 'hull', k.g[MID], k.g[MID + 1], k.g[MID + 2], 0); }
  foil(k: Ride) { const a = k.flow[0], b = k.flow[1]; this.water(k, 'foil', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, k.foil!.at[1]); }
  water(k: Ride, name: 'hull' | 'foil', u: number, v: number, w: number, y: number) { const { F, d } = this, W = k.wb; for (let i = 0; i < 3; i++) F[i] = k.F[i] - this.a[i]; d[0] = k.vb[0] - W[2] * y - u; d[1] = k.vb[1] - v; d[2] = k.vb[2] + W[0] * y - w; toWorld(k.R, F, F); toWorld(k.R, d, d); this.split(this.sum[name], F, d); this.mark(k.F); }
  wing(k: Ride) { const w = k.wing!, d = this.d; for (let i = 0; i < 3; i++) d[i] = -w.va[i]; this.split(this.sum.wing, w.F, d); this.power += dot(w.F, k.V); }
  // Into the info object, once per step().
  close(k: Ride, o: Info) {
    const n = this.n || 1, S = this.sum; if (this.n) { for (const p of PARTS) { const q = o.forces[p] ?? (p === 'hull' || k[p] ? o.forces[p] = { lift: 0, drag: 0 } : null); if (!q) continue; const s = S[p]; q.drag = s.drag / n; q.lift = len(s.rest) / n * (p !== 'wing' && s.rest[1] < 0 ? -1 : 1); } o.power = this.power / n; }
    const P = k.sheet, tip = k.foil ? Math.abs(P[2]) / Math.max(0.2, P[1]) * k.foil.span / 2 : 0; o.breach = k.foil ? (k.clear || 0) + k.foil.depth - tip : 0; o.weight = k.weight; if (this.n) o.doing = this.doing(k, o);
  }
  // One word. It goes once it has been wrong for a quarter of a second, to what holds at that moment.
  doing(k: Ride, o: Info) {
    const now = this.now(k, o); if (this.word === null) { this.word = now; this.held = 0; } const dt = Math.max(0, k.time - this.seen); this.seen = k.time; if (now === this.word) this.held = 0; else { this.held += dt; if (this.held >= 0.25) { this.word = now; this.held = 0; } } return this.word;
  }
  now(k: Ride, o: Info) {
    const m = k.mode; if (m === 'swim' || k.lost) return 'swimming'; if (m === 'mount') return 'climbing on'; if (k.tow) return 'under tow';
    if (!(k.hull.wetted > 0) && !(k.foil && k.foil.depth > 0)) return 'airborne'; const s = k.pa[k.SHEET], slope = Math.hypot(s.n[0], s.n[2]) / Math.max(0.05, s.n[1]);
    if (k.time - this.up > 0.1 || k.time < this.up) { this.up = k.time; this.roof = !!k.ocean.height && k.hull.wetted > 0 && s.n[1] > 0.1 && !(k.soaked > 0) && k.ocean.height(k.Xr[0], k.Xr[2], k.time) > k.Xr[1] + 0.3; }
    if (this.roof) return 'in the tube'; if (k.foil && o.height > 0.02 && !(k.hull.wetted > 0)) return 'on foil'; if (m === 'kneel') return 'kneeling'; if (m === 'popup') return 'standing up';
    if (slope > 0.15 && o.waterSpeed > 2) return k.V[1] < -0.12 * o.speed && k.V[1] < -1 && slope > 0.3 ? 'dropping' : 'on the face'; return m === 'prone' ? 'paddling' : 'flat water';
  }
}
