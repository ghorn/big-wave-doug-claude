// A surfer on an endless even hill of smooth water, steered through the real thumb controls: the bench for the steering laws of src/ride/laws.js. The plan behind it is docs/EVALUATE.md.
//   const L = new Hill({ law, level, angle, heading, speed })   deg, deg off straight down, m/s; level 'ride' (Helped) or 'expert'
//   L.run(s, thumb, watch)    thumb: -1 to 1, null for no thumb, or a function of the seconds since here; stops when he is off his feet
//   const S = L.save(); L.load(S)    exactly that moment again, controls and all, as often as wanted
//   L.see      what came of it, measured on board and path and never taken from the law: edge (deg, board against the water), course (deg, his path), head (deg, his nose); all + to his right
//   judge(law, level)         the seven asserted rows; a law of BROKEN too
import { createRide } from '../../src/ride/index.js'; import { slope } from '../../src/ride/synthetic.js'; import { LAWS } from '../../src/ride/laws.js'; import { Controls } from '../../src/input/controls.js'; import { keep, put } from '../../src/play/moments.js';
export const D = 180 / Math.PI, STEP = 1 / 120, LEVELS = ['ride', 'expert'];
const OFF = { on: false, x: 0, y: 0 }, clamp = v => Math.max(-1, Math.min(1, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Laws broken on purpose: a sane one (BASE) with something nasty between the thumb and it, m its memory; fails: the rows that must see it. If one of them passes, the rows are worth nothing
export const BASE = 'bite';
export const BROKEN = {
  swapped: { says: 'the sides are swapped', fails: [1, 2, 3, 5], f: x => -x },
  deaf: { says: 'the thumb does nothing', fails: [1, 3, 5], f: () => 0 },
  nailed: { says: 'he is nailed upright', fails: [1, 3, 5], f: x => 0.03 * x },
  folded: { says: 'past .3 more thumb is less', fails: [2], f: x => Math.sign(x) * Math.max(0, 0.4 - Math.abs(Math.abs(x) - 0.3) * 1.2) },
  sticky: { says: 'letting go changes nothing', fails: [3, 4], f: (x, m) => { if (Math.abs(x) > 0.02) m.w = x; return m.w; } },
  oneway: { says: 'he cannot leave the first side', fails: [5], f: (x, m) => { if (!m.w && Math.abs(x) > 0.02) m.w = Math.sign(x); return x * m.w < 0 ? m.w * 0.3 : x; } },
  rate: { says: 'the thumb is how fast he leans over', fails: [4], f: (x, m) => m.w = clamp(m.w + 1.2 * x * STEP) },
  nolimit: { says: 'nobody stops him at Helped', fails: [6], level: 'expert', f: x => x },
  hidden: { says: 'something is remembered outside the ride', fails: [7], f: (() => { let n = 0; return x => x * (1 + 0.1 * Math.sin(n++)); })() }
};

// Laws no one would want that still pass every asserted row: tools/steercard.mjs must show each of them up by its numbers
export const HORRID = {
  switch: { says: 'all of it in the first fifth of the pad', f: x => 0.5 * Math.tanh(x / 0.1) },
  moody: { says: 'its strength depends on where he is', f: (x, m, L) => x * (0.62 + 0.38 * Math.sin((L.r.X[0] * 0.8 + L.r.X[2] * 0.6) / 2.6)) },
  winder: { says: 'the same thumb leans him ever more', f: (x, m) => { if (Math.abs(x) < 0.05 || x * m.w < 0) m.w = 0; m.w += Math.sign(x) * STEP; return clamp(x * (1 + 1.2 * Math.min(1, Math.max(0, Math.abs(m.w) - 1.2) / 1.5))); } },
  late: { says: 'the thumb comes through 0.2 s late', f: (x, m) => { m.q.push(x); return m.q.length > 24 ? m.q.shift() : 0; } }
};

export class Hill {
  constructor({ law = BASE, level = 'ride', angle = 16, heading = 0, speed = 11, gear = 'gun9', ocean } = {}) {
    const B = BROKEN[law] || HORRID[law]; this.law = B ? BASE : law; this.nasty = B?.f; this.m = { w: 0, q: [] }; this.t = 0; this.ocean = ocean || slope({ angle: angle / D });
    this.r = createRide({ kind: 'surf', gear, ocean: this.ocean }); this.r.reset({ start: 'stand', speed, heading: heading / D }); this.C = new Controls({ scheme: 'one', real: true, assist: B?.level || level }); }
  step(x, y = 0) { const r = this.r; if (this.nasty) { x = this.nasty(x ?? 0, this.m, this); if (Math.abs(x) < 1e-3) x = null; }
    const I = this.C.step(STEP, [x === null ? OFF : { on: true, x, y }, OFF], { kind: 'surf', mode: r.mode, speed: r.info.speed || 0, heading: r.headingNow(), wave: { dir: 0, speed: 9, open: 1 }, asks: this.law }, false); r.step(this.t, STEP, I); this.t += STEP; }
  run(s, thumb = null, watch, y = 0) { for (let i = 0, n = Math.round(s / STEP); i < n && this.up; i++) { this.step(typeof thumb === 'function' ? thumb(i * STEP, this) : thumb, y); watch?.(i * STEP, this); } return this; }
  get up() { return this.r.mode === 'stand'; }
  get rides() { return this.r.law === LAWS.find(l => l.id === this.law)?.log; } // the law he was given is the law that ran: an unknown name rides as another one without a word
  get see() { const r = this.r, R = r.R, V = r.V, W = {}; this.ocean.surface(r.X[0], r.X[1], r.X[2], this.t, null, W); return { edge: Math.asin(-dot([R[2], R[5], R[8]], [W.nx, W.ny, W.nz])) * D, course: Math.atan2(V[2], V[0]) * D, head: r.headingNow() * D, speed: Math.hypot(...V) }; }
  save() { return { t: this.t, m: keep([this.r, this.C, this.m], [this.ocean]) }; }
  load(S) { this.t = S.t; put(S.m); return this; }
}

// A gentle hand that holds him within some 5 deg of a heading across the hill, deg; firmer than this it rocks him in Line. s: the side it goes to; answers the thumb it needed in the last second and how far his edge still moved in it
export function across(L, s, to = 45, secs = 8) { let i = 0.25, rate = 0, was = null, sum = 0, n = 0; const E = [];
  L.run(secs, (t, l) => { const h = s * l.r.headingNow(), e = to / D - h; if (was !== null) rate += ((h - was) / STEP - rate) * 0.1; was = h; i = clamp(i + 0.1 * e * STEP); const x = clamp(0.2 * e + i - 0.12 * rate); if (t > secs - 1) { sum += x; n++; E.push(s * l.see.edge); } return s * x; });
  return { thumb: s * sum / n, edge: E.at(-1), moved: Math.max(...E) - Math.min(...E) }; }

export const ROWS = [
  { n: 1, id: 'turn', says: 'half a thumb turns him to its side' }, { n: 2, id: 'more', says: 'more thumb, up to .6, does not turn him less' }, { n: 3, id: 'hold', says: 'a thumb held holds more edge than a thumb let go' }, { n: 3, id: 'hold across', across: true, says: 'the same on a line across the hill' },
  { n: 4, id: 'gone', says: 'let go: half of the edge is gone after 1.5 s' }, { n: 4, id: 'nose', says: 'let go: the nose lies along his path after 1.5 s' }, { n: 4, id: 'gone across', across: true, says: 'let go across the hill: half of the edge is gone' }, { n: 4, id: 'nose across', across: true, says: 'let go across the hill: the nose lies along his path' },
  { n: 5, id: 'other', says: 'the other side undoes a turn sooner than letting go' }, { n: 6, id: 'full', level: 'ride', says: 'Helped: a full thumb does not throw him within 1.2 s' }, { n: 7, id: 'same', says: 'the same thumb is the same ride to the last bit, and it is the law that was asked for' } ];
// Answers for every row { n: cases, open: he fell before it could be judged, bad, least: the smallest margin beyond the limit, where: of that case }. More than a third open is "not shown": red on the hill straight down, where a sane law hardly falls; across the hill the hand may be at fault, so there it is no fault of the law
export function judge(law, level) { const R = Object.fromEntries(ROWS.filter(r => !r.level || r.level === level).map(r => [r.id, { n: 0, open: 0, bad: 0, least: Infinity, where: '' }]));
  const hit = (id, value, need, where) => { const r = R[id]; if (!r) return; r.n++; if (!Number.isFinite(value)) { r.open++; return; } if (value - need < r.least) { r.least = value - need; r.where = where; } if (value < need) r.bad++; };
  const twin = (L, S) => (thumb, secs) => { L.load(S); const o = []; L.run(secs, thumb, (t, l) => { o.push(l.see); }); return { at: (t, k) => o[Math.round(t / STEP) - 1]?.[k] ?? NaN, off: t => { const q = o[Math.round(t / STEP) - 1]; return q ? Math.abs(wrap((q.course - q.head) / D)) * D : NaN; }, secs: L.t - S.t, end: [...L.r.X, ...L.r.V], rides: L.rides }; };
  for (const angle of [10, 16, 22]) for (const speed of [8, 11, 14]) { const L = new Hill({ law, level, angle, speed }).run(0.6), S = L.save(), run = twin(L, S);
    for (const s of [1, -1]) { const w = `hill ${angle} deg, ${speed} m/s, ${s > 0 ? 'right' : 'left'}`, held = run(s * 0.5, 2.6), less = run(s * 0.25, 1.2), more = run(s * 0.6, 1.2), off = run(t => t < 1.1 ? s * 0.5 : null, 2.6), other = run(t => t < 1.1 ? s * 0.5 : -s * 0.5, 2.6);
      hit('turn', Math.min(s * held.at(1.2, 'course') - 2, s * held.at(1.2, 'edge')), 0, w); hit('more', s * more.at(1.2, 'course') - s * less.at(1.2, 'course'), -2, w); hit('hold', s * held.at(2.1, 'edge') - s * off.at(2.1, 'edge'), 3, w);
      hit('gone', 1 - Math.abs(off.at(2.6, 'edge')) / Math.max(1, Math.abs(off.at(1.1, 'edge'))), 0.5, w); hit('nose', 10 - off.off(2.6), 0, w); hit('other', s * off.at(2.1, 'edge') - s * other.at(2.1, 'edge'), 3, w); hit('full', run(s, 1.2).secs, 1.19, w);
      { const mine = L.law; L.law = LAWS.find(l => l.id !== mine).id; run(s * 0.4, 0.5); L.law = mine; const again = run(s * 0.5, 2.6); hit('same', again.rides && again.end.every((v, i) => v === held.end[i] && Number.isFinite(v)) ? 1 : 0, 1, w); } } }
  if (R.full) for (const angle of [10, 16, 22]) { const L = new Hill({ law, level, angle, speed: 5 }).run(0.6), S = L.save(), run = twin(L, S); for (const s of [1, -1]) hit('full', run(s, 1.2).secs, 1.19, `hill ${angle} deg, 5 m/s, ${s > 0 ? 'right' : 'left'}`); } // slow is where too much thumb throws him first, whatever the hull
  for (const angle of [14, 20]) for (const s of [1, -1]) { const w = `across a hill of ${angle} deg, ${s > 0 ? 'right' : 'left'}`, L = new Hill({ law, level, angle, heading: s * 45, speed: 10.5 }), A = across(L, s), calm = L.up && A.moved < 3 && A.edge > 6, S = calm && L.save(), run = calm && twin(L, S), held = calm && run(A.thumb, 1.5), off = calm && run(null, 1.5);
    hit('hold across', calm ? s * held.at(1, 'edge') - s * off.at(1, 'edge') : NaN, 3, w); hit('gone across', calm ? 1 - Math.abs(off.at(1.5, 'edge')) / A.edge : NaN, 0.5, w); hit('nose across', calm ? 10 - off.off(1.5) : NaN, 0, w); }
  return R; }
export const shown = r => r.open <= r.n / 3, tell = r => `${r.bad} of ${r.n} broken, ${r.open} not judged, least margin ${r.least.toFixed(2)}${r.where ? ' at ' + r.where : ''}`;
