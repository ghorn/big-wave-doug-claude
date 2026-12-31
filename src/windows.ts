// Where and when a wave can be ridden: a reader for the game. It asks the ocean and changes nothing in it.
// At one place along the crest a wave can be ridden from the moment its face is steep enough until its lip has landed there. windows() looks for the longest way through that band for a rider who makes at most `along` m/s along the crest.
// He may wait ahead of the breaking edge, but no further than where the lip lands within `ahead` seconds: out on the shoulder the face can stay steep for 40 s with nothing breaking, and to stand there is no ride. He is caught only when it passes him: an edge that stalls and then lets a whole section go is no trouble to a rider who is past that section by then.
// Speeds along the crest are along z, the reef's axis. Headings are radians, with a speed of (cos, sin) times `speed` in (x, z). It uses wave(), crestX() with its clock, and the heights from layers(), and knows nothing of the shape of a section.
const STEP = 2, COARSE = 6; // metres between places; the face is looked at in every sixth place
import type { Joint, Wave, WaveField } from './field.js';
// What a ride needs: metres a second along the crest, slope of the face, seconds ahead of the lip at most. Whoever asks windows() may leave out any, and says how short a ride is still one
interface Need { along: number; face: number; ahead: number }
interface Start { D: Float32Array; dir: number; q: number; r: number; left: number }
const joint = {} as Joint, top = (field: WaveField, x: number, z: number, t: number) => field.layers(x, z, t)[0].y;
// First moment at which the lip has landed at z, or Infinity where it never lands. The clock of a place only runs forward until then.
function landing(field: WaveField, w: Wave, z: number) {
  const past = (t: number) => { field.crestX(w, z, t, joint); return joint.te >= w.td; }; let a = w.T - 20 * w.tu, b = w.T + 90 * w.tu; if (!past(b)) return Infinity; if (past(a)) return a;
  while (b - a > 0.01) { const m = (a + b) / 2; if (past(m)) b = m; else a = m; } return b;
}
// The steepest fall of the water in front of the crest along the course (cx, cz), over a length that evens out the chop; where that is; and the height from trough to crest.
function face(field: WaveField, w: Wave, z: number, t: number, cx = 1, cz = 0) {
  const h = 0.1 * w.L, x0 = field.crestX(w, z, t, joint) - h; let slope = 0, x = x0, hi = -Infinity, lo = Infinity, before = 0;
  for (let i = 0; i < 14; i++) { const X = x0 + i * h, y = top(field, X, z, t), fall = cz ? (y - top(field, X + h * cx, z + h * cz, t)) / h : i ? (before - y) / h : 0; hi = Math.max(hi, y); lo = Math.min(lo, y); if (fall > slope) { slope = fall; x = cz ? X : X - h; } before = y; }
  return { slope, x, height: hi - lo };
}
// How long before the landing the face at z is steep enough, and its greatest height until then. null if it never is, or never breaks.
function steep(field: WaveField, w: Wave, z: number, end: number, least: number) {
  if (end === Infinity) return null; const dt = 0.6 * w.tu; let first = null, height = 0, s0 = 0;
  for (let t = end - 0.3 * w.tu, n = 0; n < 24; t -= dt, n++) { const f = face(field, w, z, t); if (f.slope >= least) { first = t; height = Math.max(height, f.height); } else if (first !== null) { first = t + dt * (least - f.slope) / Math.max(1e-9, s0 - f.slope); break; } s0 = f.slope; }
  return first === null ? null : { lead: end - first, height };
}
// The longest stretch of one wave, or null. It does not depend on when it is asked for: since and until only save work.
export function longest(field: WaveField, w: Wave, need: Need, since = -Infinity, until = Infinity) {
  const reach = (w.reach ?? field.def.reach) + (field.def.channel || 0), n = 2 * Math.ceil(reach / STEP / COARSE) * COARSE + 1, zAt = (q: number) => w.zp + (q - (n - 1) / 2) * STEP, end = new Float64Array(n), from = new Float64Array(n).fill(Infinity), to = new Float64Array(n).fill(-Infinity), tall = new Float64Array(n); let early = Infinity, late = -Infinity;
  const point = field.def?.back < 0; // a point: on its far side the wave has broken long before, faster than anybody rides
  for (let q = 0; q < n; q++) { const t = end[q] = point && w.dir * (zAt(q) - w.zp) < 0 ? Infinity : landing(field, w, zAt(q)); if (t < Infinity) { early = Math.min(early, t); late = Math.max(late, t); } }
  if (!(late > since && early - need.ahead < until)) return null; early = Infinity; late = -Infinity; // over, or still to come
  const at: ({ lead: number; height: number } | null)[] = []; for (let q = 0; q < n; q += COARSE) at.push(steep(field, w, zAt(q), end[q], need.face));
  for (let q = 0; q < n; q++) { const a = at[Math.floor(q / COARSE)], b = at[Math.ceil(q / COARSE)], f = q / COARSE % 1; if (!a || !b) continue; from[q] = end[q] - Math.min(need.ahead, a.lead + (b.lead - a.lead) * f); to[q] = end[q]; /* the lead, not the moment: the moment jumps where the edge stalls */ tall[q] = a.height + (b.height - a.height) * f; if (from[q] < to[q]) { early = Math.min(early, from[q]); late = Math.max(late, to[q]); } }
  if (!(late > early)) return null;
  const MOVES = Math.max(1, Math.round(0.3 * need.along / STEP)), dt = MOVES * STEP / need.along, rows = Math.ceil((late - early) / dt) + 1, C = field.C, two = Math.max(1, Math.round(2 / dt)), queue: Start[] = []; // MOVES: most places passed in one step of time
  for (const dir of point ? [w.dir] : [w.dir, -w.dir]) { const D = new Float32Array(rows * n); // seconds left from each place and moment
    for (let r = rows - 1; r >= 0; r--) { const t = early + r * dt; for (let q = 0; q < n; q++) { if (t < from[q] || t >= to[q]) continue; let more = 0; if (r + 1 < rows) for (let m = 0; m <= MOVES; m++) { const p = q + dir * m; if (p >= 0 && p < n) more = Math.max(more, D[(r + 1) * n + p]); } D[r * n + q] = more ? more + dt : Math.min(dt, to[q] - t); } }
    for (let q = 0; q < n; q += 3) { let r = 0; while (r < rows && !D[r * n + q]) r++; if (r < rows) queue.push({ D, dir, q, r, left: D[r * n + q] }); } }
  // From a place and moment on, he goes no faster along the crest than he has to. For s steps, or to the end.
  const follow = ({ D, dir, q, r }: Start, s = Infinity) => { const path = [q]; while (path.length <= s && r + 1 < rows) { let go = -1, most = 0; for (let m = 0; m <= MOVES; m++) { const p = q + dir * m; if (p >= 0 && p < n && D[(r + 1) * n + p] > most + 1e-3) { most = D[(r + 1) * n + p]; go = p; } } if (go < 0) break; path.push(q = go); r++; } return path; };
  // Of all starts the longest at which the face already falls steeply enough along his course, that of his first two seconds. Later at the same place it is steeper, but less is left.
  for (;;) {
    let best: Start | null = null; for (const a of queue) if (a.left && (!best || a.left > best.left + 1e-3)) best = a; if (!best) return null;
    const { q, r, dir, D } = best, first = follow(best, two), v = first.length > 1 ? Math.abs(first[first.length - 1] - q) * STEP / ((first.length - 1) * dt) : 0, speed = Math.hypot(C, v), t = early + r * dt, z = zAt(q), f = face(field, w, z, t, C / speed, dir * v / speed);
    if (f.slope < need.face) { best.r++; best.left = best.r < rows ? D[best.r * n + q] : 0; continue; }
    const path = follow(best), last = path[path.length - 1]; let height = 0; for (const p of path) height = Math.max(height, tall[p]);
    return { t, z, dir, seconds: best.left, along: Math.abs(last - q) * STEP / best.left, C, height, start: { x: f.x, z, heading: Math.atan2(dir * v, C), speed }, wave: w.i, end: zAt(last) };
  }
}
// The coming stretches, one for each wave, that start between `from` and `from + seconds`, in order of time.
// need: along, the most he makes along the crest, m/s; face, the least fall of the water along his course; ahead, how long before the lip lands there he may be at a place, s; least, the shortest stretch worth telling, s.
// t, z: where and when he drops in. dir: the way he goes along z. seconds: until he is caught, or runs out of breaking wave. along: his mean speed along the crest. C: speed of the waves. height: the tallest face on the way, trough to crest, m. end: where the stretch ends. wave: its number.
export function windows(field: WaveField, from: number, seconds: number, { need: { along = 1.8 * field.C, face: least = 0.32, ahead = 5, least: short = 3 } = {} }: { need?: Partial<Need> & { least?: number } } = {}) {
  const out: NonNullable<ReturnType<typeof longest>>[] = []; if (field.open || !(along > 0) || !(seconds > 0)) return out; const P = field.s.period, until = from + seconds, back = (field.before ?? 5) + 1;
  for (let i = Math.floor(from / P) - back; i <= Math.ceil(until / P) + back; i++) { const w = field.wave(i); if (w.T - 14 * w.tu > until || w.T + 90 * w.tu < from) continue; const a = longest(field, w, { along, face: least, ahead }, from, until); if (a && a.seconds >= short && a.t >= from && a.t < until) out.push(a); }
  return out.sort((a, b) => a.t - b.t);
}
