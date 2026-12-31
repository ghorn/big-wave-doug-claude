// The three lines of help for a scheme, and how the page knows that a line has been learned: by the player doing it, not by time.
import { Controls } from './controls.js'; import { SCHEMES, turned, type About, type Pad, type Scheme, type Switches } from './schemes.js';
import type { Intent, Kind } from './intent.js';
import type { Ends } from './touch.js';
// The ride as the lessons see it, and what a lesson remembers of it
interface Seen { heading: number; height: number; measures: { saves: number } }
interface Marks { r?: boolean; l?: boolean; b?: Marks; full?: boolean; d?: boolean; u?: boolean; far?: boolean; t?: number; h?: number; s?: number; n?: number; lo?: number; hi?: number; age?: number; from?: number }
type Side = 'left' | 'right' | 'up' | 'down';
interface Asking extends Switches { tack?: number; scheme: string; kind: Kind }
const both = (m: Marks, x: number, at: number) => { if (x > at) m.r = true; if (x < -at) m.l = true; return !!(m.r && m.l); }, held = (m: Marks, on: boolean, dt: number, secs: number) => (m.t = on ? (m.t || 0) + dt : 0) >= secs;
const SKILL: Record<string, (m: Marks, i: Intent, r: Seen, dt: number) => boolean> = {
  lean: (m, i, r) => both(m, r.heading - (m.h ??= r.heading), 0.12) || both(m.b ??= {}, i.roll, 0.3), fore: (m, i) => both(m, i.fore, 0.35), twist: (m, i, r, dt) => held(m, Math.abs(i.twist - 0.45 * i.roll) > 0.3, dt, 0.3),
  turns: (m, i, r) => { const s = i.roll > 0.3 ? 1 : i.roll < -0.3 ? -1 : 0; if (s && s !== m.s) { m.s = s; m.n = (m.n || 0) + 1; } return m.n! >= 4; },
  height: (m, i, r) => { m.lo = Math.min(m.lo ?? 9, r.height); m.hi = Math.max(m.hi ?? -9, r.height); return both(m, i.fore, 0.2) && m.hi - m.lo > 0.15; },
  stroke: (m, i, r, dt) => { m.age = (m.age || 0) + dt; const s = i.crouch > 0.5 ? 1 : i.crouch < 0.25 ? -1 : 0; if (s && s !== m.s) { m.s = s; m.n = m.age < 0.7 ? (m.n || 0) + 1 : 0; m.age = 0; } return m.n! >= 6; },
  power: (m, i, r, dt) => { if (held(m, i.sheet > 0.6, dt, 0.8)) m.full = true; return !!m.full && i.sheet < 0.3; }, pull: (m, i, r, dt) => held(m, i.sheet > 0.6, dt, 1.5), yaw: (m, i, r, dt) => held(m, Math.abs(i.wingYaw) > 0.3, dt, 0.4), tilt: (m, i, r, dt) => held(m, Math.abs(i.wingTilt) > 0.3, dt, 0.4),
  brake: (m, i, r, dt) => held(m, i.crouch > 0.7, dt, 0.4), nose: (m, i) => i.fore > 0.3, drag: (m, i, r, dt) => held(m, Math.abs(i.twist) > 0.3, dt, 0.4),
  crouch: (m, i) => { if (i.crouch > 0.65) m.d = true; if (i.crouch < 0.12) m.u = true; return !!(m.d && m.u); }, look: (m, i, r) => { if (i.look === null) return false; const d = Math.abs(Math.atan2(Math.sin(i.look - r.heading), Math.cos(i.look - r.heading))); if (d > 0.3) m.far = true; return !!m.far && d < 0.12; },
  over: (m, i, r, dt) => held(m, i.over > 0.5 || Math.abs(i.roll) > 0.4 && i.fore < -0.4, dt, 0.3), saves: (m, i, r) => r.measures.saves - (m.from ??= r.measures.saves) >= 3, hip: (m, i) => Math.abs(i.hip) > 0.9
};
SKILL.stroke2 = SKILL.stroke;
// The lines of a scheme in words for this board, these hands and this foil height setting; and the names of the left and right thumb.
// {W}, {A}: to which side the wing's thumb turns him to the wind and away from it, with tack as in padsFor
export function fill(text: string, scheme: string, { swap = false, rise = false, gas = true, moves = false, tack = -1 }: Switches = {}) { const wind = tack * (moves && SCHEMES[scheme].moves ? -1 : 1) > 0; const b = SCHEMES[scheme].thumbs === 1 ? 'Your' : swap ? 'Right' : 'Left', o = swap ? 'Left' : 'Right', say: Record<string, string> = { B: b, O: o, b: b.toLowerCase(), o: o.toLowerCase(), U: rise ? 'higher' : 'lower', D: rise ? 'lower' : 'higher', N: rise ? 'up' : 'down', M: rise ? 'down' : 'up', P: gas ? 'up' : 'down', Q: gas ? 'down' : 'up', W: wind ? 'right' : 'left', A: wind ? 'left' : 'right' }; return text.replace(/\{(\w)\}/g, (_, k) => say[k]); }
export const lines = (scheme: string, kind: Kind, o: Switches = {}) => { const S = SCHEMES[scheme]; return S.teach[kind]!.map((t, i) => fill(o.moves && S.moves?.[i] || t, scheme, o)); };
// What stands on the pads, left pad first: { name, left, right, up, down }, null for a pad that is not there.
// mode: what he is doing, as the ride's pose calls it. On the rope he stands, and the words are the same. Lying or kneeling his legs and shoulders do nothing (tests/input/low.test.mjs): there the words are made from what really goes out. In the water no thumb does anything.
export function padsFor(scheme: string, kind: Kind, { swap = false, rise = false, gas = true, moves = false, mode = 'stand', tack = -1 }: Switches & { mode?: string; tack?: number } = {}): (Pad | null)[] { // tack: the wing's Forward and Back change places with the side the wind comes from, for a thumb to the right always turns him right
  const S = SCHEMES[scheme], T = turned(S, kind, { rise, gas }), other: Record<string, string> = { Lower: 'Higher', Higher: 'Lower', 'Nose down': 'Nose up', 'Nose up': 'Nose down', Press: 'Lighten', Lighten: 'Press' }, p = S.ends[kind]!.map((e, i) => { let { up, down, left, right } = e; if (moves && e.moves) [left, right] = tack < 0 ? ['Forward', 'Back'] : ['Back', 'Forward']; if (i ? T.second : T.first) [up, down] = [down, up]; if (T.height) { up = other[up] ?? up; down = other[down] ?? down; } return { ...e, up, down, left, right }; });
  const P: (Pad | null)[] = S.thumbs === 1 ? [p[0], null] : swap && !S.fixed ? [p[1], p[0]] : p; if (mode === 'flag' && kind === 'wing') return P.map((e, i) => e && hung(e, S, i === (swap && !S.fixed ? 0 : 1), scheme)); if (mode === 'pump' && kind === 'wing') return P.map((e, i) => e && beats(e, S, i === (swap && !S.fixed ? 0 : 1), scheme)); return LOW.has(mode) && kind !== 'lie' || mode === 'swim' ? P.map((e, i) => e && low(e, i, { scheme, kind, swap, rise, gas, moves, tack }, mode)) : P;
}
// The wing hangs behind him: it pulls nothing, and the thumb that had it has his legs, to pump by weight.
const hung = (e: Pad, S: Scheme, second: boolean, scheme: string): Pad => { const legs = { ...e, name: S.power === 'both' ? e.name : 'Legs', left: S.power === 'both' ? e.left : '', right: S.power === 'both' ? e.right : '', up: 'Stand', down: 'Crouch' }; return S.power === 'both' || S.power && second || scheme === 'pull' && second ? legs : { ...e, name: e.name.replace('Squeeze: pull', 'Squeeze: crouch') }; };
// He stands and pulls and does not come up: now is the time for quick strokes. The power pad says so, and one line tells how, on the keys too.
const beats = (e: Pad, S: Scheme, second: boolean, scheme: string): Pad => S.power === 'both' || S.power && second || scheme === 'pull' && second ? { ...e, name: 'Pump' } : scheme === 'bar' ? { ...e, name: 'Squeeze: pump' } : e;
export const pumpLine = (scheme: string, { swap = false, keys = false, gas = true }: { swap?: boolean; keys?: boolean; gas?: boolean } = {}) => { const S = SCHEMES[scheme], left = swap && !S.fixed, turn = !gas && !!S.power, way = turn ? 'down and up' : 'up and down'; /* the pull comes first */ const how = scheme === 'bar' ? keys ? 'D with \u2190, then A with \u2192' : 'Thumbs together and apart' : S.power === 'both' ? keys ? turn ? 'S with \u2193, then W with \u2191' : 'W with \u2191, then S with \u2193' : `Both thumbs ${way}` : keys ? (left ? ['W', 'S'] : ['\u2191', '\u2193'])[turn ? 'reverse' : 'slice']().join(', then ') : `${left ? 'Left' : 'Right'} thumb ${way}`; return `${how}, quickly: pump the wing`; };
const LOW = new Set(['prone', 'kneel', 'mount']), AT: Record<Side, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }, memo = new Map<string, Pad>();
// What goes out with one thumb held at one end of its pad
const goes = (o: Asking, i: number, end: Side) => { const C = new Controls({ ...o, assist: 'raw' }), E = [0, 1].map(k => ({ on: k === i, x: 0, y: 0 })) as Ends, c: About = { kind: o.kind, heading: 0, speed: 2, stance: 1 }; for (let n = 0; n < 60; n++) { if (n === 1) [E[i].x, E[i].y] = AT[end]; C.step(1 / 60, E, c); } return { ...C.asked! }; };
function low(e: Pad, i: number, o: Asking, mode: string): Pad {
  const key = JSON.stringify([o, i, mode]); if (memo.has(key)) return memo.get(key)!; const r: Pad = { ...e, name: o.kind !== 'wing' && /^Squeeze/.test(e.name) ? 'Bar' : e.name, sub: undefined, left: '', right: '', up: '', down: '' };
  if (mode !== 'swim') for (const [a, b] of [['left', 'right'], ['down', 'up']] as [Side, Side][]) { const A = goes(o, i, a), B = goes(o, i, b), d = (k: keyof typeof A) => (B[k] ?? 0) - (A[k] ?? 0), wing = o.kind === 'wing' && Math.abs(d('sheet')) + Math.abs(d('wingYaw')) > 0.2; if (wing) { r[a] = e[a]; r[b] = e[b]; } else if (Math.abs(d('roll')) > 0.1) { const right = d('roll') > 0; r[a] = right ? 'Left' : 'Right'; r[b] = right ? 'Right' : 'Left'; } else if (Math.abs(d('fore')) > 0.1) { const nose = d('fore') > 0; r[a] = nose ? 'Tail' : 'Nose'; r[b] = nose ? 'Nose' : 'Tail'; } }
  memo.set(key, r); return r;
}
export interface Lessons { done: Record<string, boolean[]>; key: string; m: Marks[]; kind: Kind; scheme: string }
export class Lessons {
  constructor(done = {}) { this.done = done; this.key = ''; this.m = []; }
  use(kind: Kind, scheme: string) { const key = kind + '/' + scheme; if (key === this.key) return; this.key = key; this.kind = kind; this.scheme = scheme; this.m = [{}, {}, {}]; const n = SCHEMES[scheme].learn[kind]!.length, d = this.done[key]; this.done[key] = Array.from({ length: n }, (_, k) => d?.[k] === true); }
  // Returns true when a line was just learned.
  step(run: Seen & { controls: { intent: Intent } }, dt: number) { const d = this.done[this.key], names = SCHEMES[this.scheme].learn[this.kind]!; let news = false; for (let k = 0; k < names.length; k++) if (!d[k] && SKILL[names[k]](this.m[k], run.controls.intent, run, dt)) { d[k] = true; news = true; } return news; }
  get state() { return this.done[this.key]; } get mastered() { return this.state.every(Boolean); }
  forget() { this.done[this.key].fill(false); this.m = [{}, {}, {}]; }
  lines(o?: Switches) { return lines(this.scheme, this.kind, o); }
}
