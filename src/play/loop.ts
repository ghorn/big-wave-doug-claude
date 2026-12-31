// The same few seconds of a ride over and over, and what each try was. It only reads; how he gets back is the game's (backTo in game.js).
//   const loop = new Loop();
//   loop.set(a, b)                    from a to b on the clock of the sea; the tries before it are gone. loop.on, loop.a, loop.b; loop.drop()
//   loop.due({ t, state, wait })      is it time to go back? At b, or REST s after he fell, in a lesson READ; wait: s since then
//   loop.add(points, end, fell)       a try is over: tellTry() of its part from a on, or null for less than half a second, which is none
//   loop.goal = { what, least }       what counts in a scene (scenes.js), or null: what is one of the numbers of a try, round in degrees. A try in which he fell does not meet it
//   loop.tag, loop.at                 what he rides now, in words (tune.js), and the moment at a as he first came to it; the page's
//   loop.how                          what a lesson wants to be told (practice.js), or null
//   loop.tries, loop.top              the last ones, newest last: { n, round, g, secs, kept, fell, met }; and which of them was the most in each number
//   showTries(box, loop)              them as a small table; nothing where there are none
// points: as Line in turns.js gives them, { t, x, z }
export const SECS = 6, REST = 0.9, READ = 1.6, PAST = 2, LEAST = 1.5, MOST = 28, ROWS = 4, LINES = 5; // s: how long it is when no end is marked; how much of a fall is seen; and in a lesson, where a line says what happened; how far past the place where he fell the end lies, so that he can do better; the shortest and the longest one (the states kept go back 30 s); tries in the table; lines of them with what was tuned
const G = 9.81, KEYS = ['round', 'g', 'secs', 'kept'] as const, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Loop {
  constructor() { this.on = false; this.goal = this.how = null; this.a = this.b = this.cut = NaN; /* cut: when this one try ends sooner, for it can no longer succeed */ this.tries = []; this.n = 0; }
  set(a: number, b: number) { this.a = Math.max(a, b - MOST); this.b = Math.max(b, this.a + LEAST); this.tries.length = this.n = 0; this.goal = this.at = this.how = null; this.tag = ''; this.on = true; return this; }
  drop() { this.on = false; this.how = null; this.tries.length = this.n = 0; }
  due({ t, state, wait = 0 }: { t: number; state: string; wait?: number }) { return this.on && (state === 'over' ? wait >= (this.how ? READ : REST) : state === 'ride' && (t >= this.b - 1e-6 || t >= this.cut)); }
  add(points: Way[], end: number, fell = false) { const m = tellTry(points, this.a, Math.min(end, this.b)); if (!m) return null; m.n = ++this.n; m.tag = this.tag; m.fell = fell; m.met = !!this.goal && !fell && m[this.goal.what] * (this.goal.what === 'round' ? 180 / Math.PI : 1) >= this.goal.least; this.tries.push(m); if (this.tries.length > ROWS) this.tries.shift(); return m; }
  get top() { const o = {} as Told; for (const k of KEYS) { let m = null as Try | null; for (const q of this.tries) if (Number.isFinite(q[k]) && (!m || q[k] > m[k])) m = q; o[k] = this.tries.length > 1 && m ? m.n : 0; } return o; }
}
// What he did from a to b. round: rad, how far his way over the ground turned at most, from the one side to the other; g: the most his way was bent, speed times how fast it turns, over 0.3 s; secs: how long he rode; kept: his speed at the end against that at the begin
export function tellTry(points: Way[], a: number, b: number): Try | null {
  const P = points.filter(p => p.t >= a - 1e-3 && p.t <= b + 1e-3), N = P.length; if (N < 5 || P[N - 1].t - P[0].t < 0.5) return null; // the line that fits best over w seconds either way: one point out of place is no turn
  const slope = (F: number[], i: number, w: number) => { let j = i, k = i, m = 0, f = 0, u = 0, l = 0; while (j > 0 && P[i].t - P[j - 1].t <= w + 1e-6) j--; while (k < N - 1 && P[k + 1].t - P[i].t <= w + 1e-6) k++; const n = k - j + 1; for (let q = j; q <= k; q++) { m += P[q].t; f += F[q]; } m /= n; f /= n; for (let q = j; q <= k; q++) { u += (P[q].t - m) * (F[q] - f); l += (P[q].t - m) ** 2; } return l ? u / l : 0; };
  const X = P.map(p => p.x), Z = P.map(p => p.z), C = new Array<number>(N), V = new Array<number>(N); let was = 0; for (let i = 0; i < N; i++) { const x = slope(X, i, 0.1), z = slope(Z, i, 0.1), c = Math.atan2(z, x); V[i] = Math.hypot(x, z); C[i] = i ? C[i - 1] + (V[i] > 0.5 ? wrap(c - was) : 0) : c; if (!i || V[i] > 0.5) was = c; }
  let lo = Infinity, hi = -Infinity, g = 0; for (let i = 0; i < N; i++) { lo = Math.min(lo, C[i]); hi = Math.max(hi, C[i]); g = Math.max(g, Math.abs(V[i] * slope(C, i, 0.15)) / G); } const mean = (q: number[]) => q.reduce((s, v) => s + v, 0) / q.length, k = Math.min(5, N >> 1), v0 = mean(V.slice(0, k)), v1 = mean(V.slice(-k));
  return { round: hi - lo, g, secs: P[N - 1].t - P[0].t, kept: v0 > 0.5 ? v1 / v0 : NaN } as Try;
}
const HEAD = ['Try', 'Turned', 'G-force', 'Rode', 'Speed kept'];
export const GOALS = { round: (n: number) => `Turn him ${n}\u00b0`, g: (n: number) => `Turn harder: ${n} g`, secs: (n: number) => `Ride on for ${n} s`, kept: (n: number) => `Keep his speed (${Math.round(n * 100)} %)` }, goalText = (g?: Goal | null) => g ? GOALS[g.what](g.least) : '';
export function showTries(box: HTMLElement, loop: Loop) {
  box.hidden = !loop.on || !loop.tries.length && !loop.goal; if (box.hidden) return; const top = loop.top, doc = box.ownerDocument, row = (tag: 'th' | 'td', cells: Cell[]) => { const r = doc.createElement('tr'); for (const [text, best] of cells) { const c = doc.createElement(tag); c.textContent = text; if (best) c.className = 'top'; r.append(c); } return r; };
  const said = (text: string) => { const r = doc.createElement('tr'), c = doc.createElement('td'); r.className = 'what'; c.colSpan = HEAD.length; c.textContent = text; r.append(c); return r; }; /* what was tuned from here on */
  const goal = loop.goal && doc.createElement('tr'); if (goal) { const c = doc.createElement('td'); c.colSpan = HEAD.length; goal.className = 'goal'; c.textContent = `${goalText(loop.goal)}${loop.tries.some(q => q.met) ? ' \u2713' : ''}`; goal.append(c); }
  const list = [...loop.tries], tags = (L: Try[]) => L.filter((q, i) => q.tag && q.tag !== L[i - 1]?.tag).length; while (list.length > 1 && list.length + tags(list) > LINES) list.shift();
  box.replaceChildren(...(goal ? [goal] : []), ...(loop.tries.length ? [row('th', HEAD.map(h => [h] as Cell))] : []), ...list.flatMap((q, i) => [...(q.tag && q.tag !== list[i - 1]?.tag ? [said(q.tag)] : []), row('td', [[`${q.n}${q.met ? ' \u2713' : ''}`], [`${Math.round(q.round * 180 / Math.PI)}\u00b0`, top.round === q.n], [`${q.g.toFixed(1)} g`, top.g === q.n], [`${q.secs.toFixed(1)} s${q.fell ? ', fell' : ''}`, top.secs === q.n && !q.fell], [Number.isFinite(q.kept) ? `${Math.round(q.kept * 100)} %` : '\u2013', top.kept === q.n]])]));
}
// One point of his way over the ground
type Way = Pick<import('./turns.js').Step, 't' | 'x' | 'z'>;
type Told = Record<typeof KEYS[number], number>;
// n, fell: its number and how it ended, given by add()
export interface Try extends Told { n: number; fell: boolean; tag: string; met: boolean }
type Cell = [text: string, best?: boolean];
export interface Loop extends Record<'a' | 'b' | 'cut' | 'n', number> { on: boolean; tries: Try[]; goal: Goal | null; how: import('./practice.js').How | null; at: Held | null; tag: string }
// What is to be reached in one of the tries, see school.js
export interface Goal { what: keyof typeof GOALS; least: number }
// The moment at a as he first came to it, and the thumbs up to there
interface Held { t: number; p: number[]; v: number[]; depth: number; mode: string; plan: import('./spots.js').Plan; n: number; log: Float32Array }
