// One outing on a craft, without a screen: where it begins, the fixed clock, the log of the thumbs, and what ends it. Runs in Node (tests/craft/). It reads the ocean and never writes to it.
//   const run = new Run({ craft, field, air }); run.begin(run.spot(t)); each frame: run.advance(seconds, (dt, ms) => ({ ends, deed }), now); run.pose is what is drawn, between two steps
// A craft is a class made as new Craft({ ocean, air, field }) with
//   begin({ x, y, z, heading, t })                  he is on it, at rest
//   step(t, dt, [left, right], deed, help)          left, right: { on, x, y }, a thumb each, x right and y up, -1..1; deed: one of deed.js or null; help: 0..1
//   pose(out)                                       { p, q (board or hull), com (his middle), mode, ... } in the world, numbers only
//   info { speed, ... }, over ('' or what ended it), deed (what the round button offers now), at (his place), PADS (words)
import { oceanFor } from '../ride/ocean.js'; import { DEEDS } from '../input/deed.js';
// Where the driver may choose which thumb does what: x: the two thumbs change what they do sideways, y: up and down. Each by itself, so there are four ways. The words on the pads and what the craft gets go the same way
export const padsAs = ([a, b], x, y, c) => { const [A, B] = x ? [b, a] : [a, b], [C, D] = y ? [b, a] : [a, b], one = (h, v) => ({ ...h === v && h.bar ? { bar: h.bar } : {}, name: h === v ? h.name : c?.names[h === a ? 0 : 1] || h.name, left: h.left, right: h.right, up: v.up, down: v.down }); return [one(A, C), one(B, D)]; };
// A round pad asked as if it were square: along its rim the one axis stays full up to half way round to the other, so that he need not give up gas to lean. In the middle and along each axis nothing changes
export const squared = p => { const m = Math.max(Math.abs(p.x), Math.abs(p.y)), k = m > 1e-6 ? Math.hypot(p.x, p.y) / m : 1, f = v => Math.max(-1, Math.min(1, v * k)); return { ...p, x: f(p.x), y: f(p.y) }; };
export const thumbsAs = ([a, b], x, y) => !x && !y ? [a, b] : [{ ...a, x: x ? b.x : a.x, y: y ? b.y : a.y }, { ...b, x: x ? a.x : b.x, y: y ? a.y : b.y }];
export const STEP = 1 / 120, LONGEST = 0.1, FINE = 4096, FIELDS = ['lx', 'ly', 'rx', 'ry', 'on', 'deed', 'help', 'course'], N = FIELDS.length; // on: 1 the left thumb is down, 2 the right one; course: what a sailing boat does with the tiller let go, 0 it stays, 1 the course is held
const round = v => Math.round(v * FINE) / FINE + 0, lerp = (a, b, f) => a + (b - a) * f;
// Between two poses: numbers and lists of numbers by a straight line, what is called q as a turn; the rest as in the later one
export function blend(o, a, b, f) { for (const k in b) { const v = b[k], w = a[k]; if (typeof v === 'number') o[k] = typeof w === 'number' ? lerp(w, v, f) : v; else if (Array.isArray(v) || v instanceof Float32Array) { if (!w || (w).length !== v.length) o[k] = [...v]; else { const p = (o[k] ||= [...v]); if (typeof v[0] !== 'number') { blend(p, w, v, f); continue; } const turns = k === 'q' /* and not whatever has four numbers: the strips of a small sail do too */, s = turns && v[0] * (w)[0] + (v[1]) * (w)[1] + (v[2]) * (w)[2] + (v[3]) * (w)[3] < 0 ? -1 : 1; let l = 0; for (let i = 0; i < v.length; i++) { p[i] = lerp((w)[i], s * (v[i]), f); l += p[i] * p[i]; } if (turns) { l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) p[i] /= l; } } } else if (v && typeof v === 'object') o[k] = blend((o[k] || {}), (w || v), v, f); else o[k] = v; } return o; }
const copy = v => ( Array.isArray(v) || v instanceof Float32Array ? Array.from(v, copy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v);
export const OUT = [25, 5]; // how far outside of where the wave first throws he waits: m, and sizes of the wave
export const AFTER = 6; // s that he is looked at once it is over
export class Run {
  constructor({ craft: Craft, field, air, gear, stance, crew }) { this.field = field; this.craft = new Craft({ ocean: oceanFor(field), air, field, gear, stance, crew }); this.log = new Float32Array(N * 120 * 60); this.a = {}; this.b = {}; this.pose = {}; this.count = 0; this.over = ''; this.replay = null; this.row = new Float32Array(N); this.ends = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }]; }
  // Where he begins. On open water in the middle; at a break outside of it, in front of the peak, on the side the wave leaves open: from there he goes in among the waves or stays out.
  // Where an outing begins; a craft that cannot go off on every heading (a sailing boat) says on which, one that is paddled into waves (the kayak) begins on a wave (takeoff.js)
  spot(t = 0) { const s = this.craft.takesOff?.next(t) || this.place(t); return this.craft.heads ? { ...s, heading: this.craft.heads(s) } : s; }
  place(t) { const F = this.field; if (F.open || !F.wave) return { x: 0, z: 0, heading: 0, t }; const w = F.wave(Math.floor(t / F.s.period) + 1), size = F.def.scale * F.s.size, z = w.zp + (w.dir || F.def.dir || 1) * 0.3 * w.reach; return { x: F.crestX(w, w.zp, w.T) - OUT[0] - OUT[1] * size - (this.craft.clear || 0), z, heading: 0, t }; }
  // Aground: near the bottom where the still water is no deeper than his thighs. Without the second, a swimmer whom a wave held under in 1.5 m was "ashore"
  ashore() { if (this.field.open) return false; const p = this.craft.at, b = this.field.bottom(p[0], p[2]); return p[1] - b < 0.45 && b > -0.7; }
  height(x, z, t) { return this.field.contact(x, 1e3, z, t).surface.y; }
  begin(s) { this.start = { ...s, y: this.height(s.x, s.z, s.t) }; this.t = s.t; this.count = 0; this.left = 0; this.over = ''; this.wait = 0; this.craft.begin(this.start); this.craft.pose(this.b); this.a = copy(this.b); this.pose = copy(this.b); this.metres = 0; this.top = 0; this.most = {}; this.flies = 0; this.proof = []; return this; }
  // Again from the same start with the thumbs of the log
  again(log = this.log.slice(0, this.count * N)) { this.replay = log; return this.begin(this.start); }
  tick(thumbs, ms) {
    const n = this.count * N, W = this.row, L = this.replay; if (!L && n + N > this.log.length) { const m = new Float32Array(this.log.length * 2); m.set(this.log); this.log = m; }
    if (L) { if (n + N <= L.length) W.set(L.subarray(n, n + N)); else W.fill(0, 0, 6); } else { const o = thumbs ? thumbs(STEP, ms) : null, e = o?.ends; W[0] = e ? round(e[0].x) : 0; W[1] = e ? round(e[0].y) : 0; W[2] = e ? round(e[1].x) : 0; W[3] = e ? round(e[1].y) : 0; W[4] = e ? +!!e[0].on + 2 * +!!e[1].on : 0; W[5] = Math.max(0, DEEDS.indexOf(o?.deed ?? null)); W[6] = round(o?.help ?? 1); W[7] = o?.course ? 1 : 0; this.log.set(W, n); }
    const E = this.ends; E[0].x = W[0]; E[0].y = W[1]; E[1].x = W[2]; E[1].y = W[3]; E[0].on = !!(W[4] & 1); E[1].on = !!(W[4] & 2); if (this.craft.course !== undefined) this.craft.course = W[7]; const t = this.a; this.a = this.b; this.b = t; this.craft.step(this.t, STEP, E, DEEDS[W[5]] || null, W[6]); this.t += STEP; this.count++; if (this.count % 60 === 0) this.proof.push([this.count, ...Array.from([0, 1, 2], i => +this.craft.at[i].toFixed(4))]); this.craft.pose(this.b);
    const I = this.craft.info; if (this.over) this.wait += STEP; else { this.top = Math.max(this.top, I.speed || 0); this.metres += (I.speed || 0) * STEP; const M = this.most, most = (k, v = 0) => { if (v > (M[k] || 0)) M[k] = v; }; this.flies = (I.height || 0) > 0.15 ? this.flies + STEP : 0; most('flown', this.flies); most('air', I.air); most('strokes', I.strokes); if (this.b.mode === 'sail') most('heel', Math.abs(I.heel || 0)); /* not once she has gone over */ this.over = this.craft.over || (this.ashore() ? 'shore' : ''); }
  }
  advance(real, thumbs, now = 0) { this.left += Math.min(LONGEST, Math.max(0, real)); while (this.left >= STEP - 1e-9) { this.left -= STEP; this.tick(thumbs, now - 1000 * this.left); } this.shown = this.t - STEP + this.left; blend(this.pose, this.a, this.b, Math.min(1, this.left / STEP)); return this.pose; }
}
