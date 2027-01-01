// The same few seconds of a ride over and over, and what each try was. It only reads; how he gets back is the game's (backTo in game.js).
//   const loop = new Loop();
//   loop.set(a, b)                    from a to b on the clock of the sea; the tries before it are gone. loop.on, loop.a, loop.b; loop.drop()
//   loop.due({ t, state, wait })      is it time to go back? At b, or REST s after he fell, in a lesson READ; wait: s since then
//   loop.add(points, end, ending, steering)       a try is over: tellTry() of its part from a on, or null for less than half a second, which is none
//   loop.goal = { what, least }       what counts in a scene (scenes.js), or null: what is one of the numbers of a try, round in degrees. A try in which he fell does not meet it
//   loop.tag, loop.at                 what he rides now, in words (tune.js), and the moment at a as he first came to it; the page's
//   loop.how                          what a lesson wants to be told (practice.js), or null
//   loop.tries, loop.top              the last ones, newest last: { n, round, g, secs, kept, fell, met }; and the leaders for angle, acceleration and speed kept
//   showTries(box, loop)              them as a small table; nothing where there are none
// points: as Line in turns.js gives them, { t, x, z }
import { wayOf, waitsOf, riderCircleOf, pressFirstOf, smoothAimOf, oneResponseOf, returnOf, followShouldersOf, separatePumpOf, lawOf } from '../input/asks.js';

export function usedSteering(log, fields, first, stop) {
  const width = fields.length, key = fields.indexOf('asks'), out = [];
  if (key < 0) return out;
  const end = Math.min(stop, Math.floor(log.length / width));
  let previous = NaN;
  for (let i = Math.max(0,first); i < end; i++) {
    const code = log[width*i + key];
    if (code === previous) continue;
    previous = code;
    const law = lawOf(wayOf(code));
    if (!law) continue;
    const steering = law.id === 'curve' ? riderCircleOf(code) ? 'Curve B' : 'Curve A' : law.name;
    const name = steering + (separatePumpOf(code) ? ' · Separate pump' : '') + (followShouldersOf(code) ? ' · Follow' : '') + (returnOf(code) ? ' · Even return' : '') + (oneResponseOf(code) ? ' · Steady response' : smoothAimOf(code) ? ' · Smooth centre' : '') + (pressFirstOf(code) ? ' · Press first' : '');
    const hill = waitsOf(code), last = out.at(-1);
    if (!last || last.name !== name || last.hill !== hill) out.push({name,hill});
  }
  return out;
}

export function loopEnding(g) {
  if (g.inFlight) return 'in air';
  if (g.state !== 'over') return '';
  if (g.satClean) return 'sat';
  if (g.cause === 'bail' || g.reason === 'bail') return 'bail';
  if (g.reason === 'end' || g.reason === 'shore') return 'end';
  return 'fell';
}

export const SECS = 6, REST = 0.9, READ = 1.6, PAST = 2, LEAST = 1.5, MOST = 28, ROWS = 4, LINES = 5; // s: how long it is when no end is marked; how much of a fall is seen; and in a lesson, where a line says what happened; how far past the place where he fell the end lies, so that he can do better; the shortest and the longest one (the states kept go back 30 s); tries in the table; lines of them with what was tuned
const G = 9.81, KEYS = ['round', 'g', 'kept'], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Loop {
  constructor() { this.on = false; this.goal = this.how = null; this.a = this.b = this.cut = NaN; /* cut: when this one try ends sooner, for it can no longer succeed */ this.tries = []; this.n = 0; }
  set(a, b) { this.a = Math.max(a, b - MOST); this.b = Math.max(b, this.a + LEAST); this.tries.length = this.n = 0; this.goal = this.at = this.how = null; this.tag = ''; this.on = true; return this; }
  drop() { this.on = false; this.how = null; this.tries.length = this.n = 0; }
  due({ t, state, wait = 0 }) { return this.on && (state === 'over' ? wait >= (this.how ? READ : REST) : state === 'ride' && (t >= this.b - 1e-6 || t >= this.cut)); }
  add(points, end, stopped = false, steering = []) {
    const m = tellTry(points, this.a, Math.min(end, this.b));
    if (!m) return null;
    m.n = ++this.n;
    m.tag = this.tag;
    m.steering = steering;
    m.ending = typeof stopped === 'boolean' ? stopped ? 'fell' : '' : stopped;
    m.fell = m.ending === 'fell';
    m.complete = !m.ending && end >= this.b - 1e-6;
    m.met = !!this.goal && !m.ending && m[this.goal.what] * (this.goal.what === 'round' ? 180 / Math.PI : 1) >= this.goal.least;
    this.tries.push(m);
    if (this.tries.length > ROWS) this.tries.shift();
    return m;
  }
  get top() { return leaders(this.tries); }
}

// Keep the observations on falls. Highlight a difference only if two
// full passes are visible and their displayed numbers really differ.
function leaders(list) {
  const out = {round:0,g:0,kept:0};
  for (const k of KEYS) {
    let count = 0, best = -Infinity;
    for (const q of list) {
      if (!q.complete || !Number.isFinite(q[k])) continue;
      const v = k === 'g' ? +q.g.toFixed(1) : Math.round(k === 'round' ? q.round*180/Math.PI : q.kept*100);
      count++;
      if (v > best) { best = v; out[k] = q.n; }
      else if (v === best) out[k] = 0;
    }
    if (count < 2) out[k] = 0;
  }
  return out;
}

// What he did from a to b. round: rad, how far his way over the ground turned at most, from the one side to the other; g: the most his way was bent, speed times how fast it turns, over 0.3 s; secs: how long he rode; kept: his speed at the end against that at the begin
export function tellTry(points, a, b) {
  const P = points.filter(p => p.t >= a - 1e-3 && p.t <= b + 1e-3), N = P.length; if (N < 5 || P[N - 1].t - P[0].t < 0.5) return null; // the line that fits best over w seconds either way: one point out of place is no turn
  const slope = (F, i, w) => { let j = i, k = i, m = 0, f = 0, u = 0, l = 0; while (j > 0 && P[i].t - P[j - 1].t <= w + 1e-6) j--; while (k < N - 1 && P[k + 1].t - P[i].t <= w + 1e-6) k++; const n = k - j + 1; for (let q = j; q <= k; q++) { m += P[q].t; f += F[q]; } m /= n; f /= n; for (let q = j; q <= k; q++) { u += (P[q].t - m) * (F[q] - f); l += (P[q].t - m) ** 2; } return l ? u / l : 0; };
  const X = P.map(p => p.x), Z = P.map(p => p.z), C = new Array(N), V = new Array(N); let was = 0; for (let i = 0; i < N; i++) { const x = slope(X, i, 0.1), z = slope(Z, i, 0.1), c = Math.atan2(z, x); V[i] = Math.hypot(x, z); C[i] = i ? C[i - 1] + (V[i] > 0.5 ? wrap(c - was) : 0) : c; if (!i || V[i] > 0.5) was = c; }
  let lo = Infinity, hi = -Infinity, g = 0; for (let i = 0; i < N; i++) { lo = Math.min(lo, C[i]); hi = Math.max(hi, C[i]); g = Math.max(g, Math.abs(V[i] * slope(C, i, 0.15)) / G); } const mean = q => q.reduce((s, v) => s + v, 0) / q.length, k = Math.min(5, N >> 1), v0 = mean(V.slice(0, k)), v1 = mean(V.slice(-k));
  return { round: hi - lo, g, secs: P[N - 1].t - P[0].t, kept: v0 > 0.5 ? v1 / v0 : NaN };
}
const HEAD = ['Try', 'Turn', 'Path g', 'Speed kept'];
// Labels are intentionally short enough to compare two passes without
// scrolling. The accessible name always includes the entire sequence.
function setupText(steps) {
  if (!steps.length) return ['–'];
  const first = steps[0], last = steps[steps.length-1];
  const simple = steps.every(t=>t.name === first.name);
  const label = simple ? first.name : steps.length === 2 ? first.name+' → '+last.name : first.name+' → … → '+last.name;
  const hill = steps.every(t=>t.hill === first.hill) ? first.hill ? '' : 'hill off'
    : steps.length === 2 ? first.hill ? 'hill on → off' : 'hill off → on' : 'hill changed';
  return [label+(hill ? '\n'+hill : ''), false, steps.map(t=>t.name+(t.hill?', hill on':', hill off')).join(' → ')];
}
export const GOALS = { round: n => `Turn him ${n}\u00b0`, g: n => `Turn harder: ${n} g`, secs: () => 'Stay on the wave', kept: n => `Keep his speed (${Math.round(n * 100)} %)` }, goalText = g => g ? GOALS[g.what](g.least) : '';
export function showTries(box, loop) {
  box.hidden = !loop.on || !loop.tries.length && !loop.goal; if (box.hidden) return; const doc = box.ownerDocument, row = (tag, cells) => { const r = doc.createElement('tr'); for (const [text, best, full] of cells) { const c = doc.createElement(tag); c.textContent = text; if (full) { c.title = full; c.setAttribute?.('aria-label',full); } if (best) c.className = 'top'; r.append(c); } return r; };
  const list = [...loop.tries], tags = L => L.filter((q, i) => q.tag && q.tag !== L[i - 1]?.tag).length;
  // On a short screen the steering setup can take two or three lines.
  // Make room by dropping the oldest visible row before finding leaders.
  // Keep all four attempts in memory so rotating back restores them.
  const small = doc.defaultView?.matchMedia?.('(orientation: portrait) and (max-height: 699px), (orientation: landscape) and (max-width: 710px)').matches;
  const lines = q => {
    if (!small || !q.steering?.length) return 1;
    const [label] = setupText(q.steering);
    return 1 + Number(label.split('\n')[0].includes('→')) + Number(label.includes('\n'));
  };
  while (list.length > 1 && tags(list) + list.reduce((n,q)=>n+lines(q),0) > LINES) list.shift();
  const tracked = list.some(q=>q.steering?.length), columns = HEAD.length + Number(tracked);
  box.classList?.toggle('steered',tracked);
  const said = text => { const r = doc.createElement('tr'), c = doc.createElement('td'); r.className = 'what'; c.colSpan = columns; c.textContent = text; r.append(c); return r; }; /* what was tuned from here on */
  // Older practice scenes still check a time target internally. Show the cue without awarding time.
  const achieved = q => loop.goal?.what !== 'secs' && q.met;
  const goal = loop.goal && doc.createElement('tr'); if (goal) { const c = doc.createElement('td'); c.colSpan = columns; goal.className = 'goal'; c.textContent = `${goalText(loop.goal)}${loop.tries.some(achieved) ? ' \u2713' : ''}`; goal.append(c); }
  const top = leaders(list);
  const heads = [[HEAD[0]], ...(tracked ? [['Steering']] : []),
    [HEAD[1]], [HEAD[2],false,'Horizontal turn acceleration over the ground, in g'],
    [HEAD[3],false,'Exit speed as a percentage of entry speed over the ground']];
  box.replaceChildren(...(goal ? [goal] : []), ...(list.length ? [row('th',heads)] : []),
    ...list.flatMap((q,i) => [
      ...(q.tag && q.tag !== list[i - 1]?.tag ? [said(q.tag)] : []),
      row('td', [
        [`${q.n}${q.ending ? ' '+q.ending : achieved(q) ? ' ✓' : ''}`],
        ...(tracked ? [setupText(q.steering)] : []),
        [`${Math.round(q.round * 180 / Math.PI)}°`, top.round === q.n],
        [`${q.g.toFixed(1)} g`, top.g === q.n],
        [Number.isFinite(q.kept) ? `${Math.round(q.kept * 100)} %` : '–', top.kept === q.n]
      ])
    ]));
}
