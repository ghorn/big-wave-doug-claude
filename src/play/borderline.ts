// Borderline wind: a task for a wing foil on open water, in a wind too light to get flying. You wait on the board with the wing open, look upwind for the dark water of a gust, and pull when one comes that will last. You have three tries: whoever simply pulls all the time has used them up before it comes.
// Without pumping: on the real ride no stroke of the wing lifts him (each one costs speed), so nothing here asks for one.
// It chooses the day (mean wind, wing, and when you start) and then only reads: nothing here can change the wind or the sea, bring a gust forward, or say that one is coming.
//   const B = createBorderline(), day = B.day({ seed: 3 });            day: { kind, place, settings, gear, need, mean, seconds }
//   engine.setBreak(day.place, day.settings); const t0 = B.begin(engine.field);      start the clock of the ride and the sea at t0
//   ride = createRide({ kind: day.kind, gear: day.gear, ... });  heading B.heading(engine.field): across the wind
//   each step: B.step(dt, engine.field, t, pose, { height, power });  height: m, board above the water; power: 0..1, how far the power thumb pulls;  if (B.over) or after a fall, once: B.end(ride.info.reason) => { lines, isBest, bests, numbers }
//   B.say: two lines for before the start.   B.show(): what to print while riding.   B.camera(field, t, pose, aspect): the view while waiting, looking upwind
import { plain } from '../input/fell.js';
import type { OpenSea } from '../sea.js';
export interface Day { kind: string; place: string; start: string; speed: number; settings: Record<string, number>; gear: string; need: number; mean: number; seconds: number }
interface Gust { lasted: number; flew: number; pulled: number; after: number; on: boolean }
interface State { t0: number; seconds: number; flights: number; flown: number; flight: number; air: number; low: number; gusts: number; used: number; missed: number; still: number; gust: Gust | null; w: number | null; tries: number; pull: number; slack: number; flew?: boolean; wait?: boolean }
export interface Done { lines: string[]; isBest: boolean[]; bests: Record<string, number>; numbers: Record<string, number> }
type Rules = typeof RULES;
const KNOT = 0.514444, KEEP = 'borderline-bests-2', clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, fin = (x?: number, or = 0) => Number.isFinite(x) ? x as number : or;
// The least steady wind, in knots at 10 m, in which he gets up from a slow start with a full pull, within about 20 s. Measured on the real ride, help Learn, six seas for each wind: 17 kn 2 of 6 and late, 18 kn 5 of 6 after 19 s, 19 kn 4 of 6 after 10 s. Once up he stays in about 16 kn and comes down in 15.
// Only the big board: from a slow start the smaller one falls nearly every time (22 of 24).
export const NEED: Record<string, number> = { easy: 18.5 };
export const RULES = { over: 1.14, seconds: 240, least: 2, most: 0.4, hold: 20, first: [20, 110], tries: 3, long: 35, up: 0.12, down: 0.04 };
// over: the wind it takes is this much more than the mean wind. least: gusts long enough to fly on in the time given. most: the largest share of that time with enough wind: with more, anybody who pulls at any moment gets up, and there is nothing to look for. hold: s, how long a gust must stay over the need to count. first: s, when the first of them comes. tries: how often he may pull. long: s, a try without flying ends by itself then. up, down: m, board above the water when a flight begins and ends

export function createBorderline({ need = NEED, rules = {}, storage }: { need?: Record<string, number>; rules?: Partial<Rules>; storage?: Pick<Storage, 'getItem' | 'setItem'> } = {}) {
  const R = { ...RULES, ...rules }, shop = () => { try { return storage ?? globalThis.localStorage; } catch { return null; } }; let day: Day = null!, S: State = null!, done: Done | null = null;
  const load = (): Record<string, Record<string, number>> => { try { const a = JSON.parse(shop()?.getItem(KEEP)!); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; } catch { return {}; } };
  const windAt = (F: OpenSea, x: number, z: number, t: number) => F.local(x, z, t); // m/s at 10 m along the wind's own heading, at that very place and moment
  const share = (q: number[][]) => q.reduce((a: number, [b, e]) => a + e - b, 0) / R.seconds;
  // The spells of wind over the need at one place from t0 on, [begins, ends] in seconds from t0
  function spells(F: OpenSea, t0: number, seconds: number, x = 0, z = 0) { const out: number[][] = []; let a: number | null = null, w: number | null = null; for (let t = 0; t <= seconds; t++) { const v = windAt(F, x, z, t0 + t); w = w === null ? v : w + (v - w) * 0.4; if (a === null ? w > day.need : w < 0.97 * day.need) { if (a === null) a = t; else { if (t - a >= R.hold) out.push([a, t]); a = null; } } } if (a !== null && seconds - a >= R.hold) out.push([a, seconds]); return out; }
  const closeFlight = () => { if (S.air >= 1.5) { S.flights++; S.flown += S.air; S.flight = Math.max(S.flight, S.air); } S.air = 0; S.low = 0; };
  const closeGust = () => { const g = S.gust; if (g && g.lasted >= R.hold) { S.gusts++; if (g.flew >= 2) S.used++; else { S.missed++; if (g.pulled < 3) S.still++; } } S.gust = null; };
  const B = {
    rules: R,
    say: ['Too light to fly, until a gust comes. Look upwind: dark water is wind on its way.', 'You have three tries. Dark water close, and more behind it: ask for power and hold.'],
    // For the card. Honest until somebody has tried it
    note: 'Unproven: tried by simulated thumbs only, never by a person.',
    // Which day: the same seed gives the same day. fetch: km, sheltered water: in the chop of the open sea at this wind nobody keeps standing on a board that lies still (0 of 8 for two minutes, here 6 of 8).
    day({ seed = 1, gear = 'easy' } = {}) {
      if (!(need[gear] > 0)) throw new RangeError('no need known for the board ' + gear); const mean = need[gear] / R.over;
      return day = { kind: 'wing', place: 'open', start: 'stand', speed: 2.5, settings: { ms: mean * KNOT, gust: 1, slow: 1, seed, fetch: 3, swellH: 0.1, swellT: 7 }, gear, need: need[gear] * KNOT, mean: mean * KNOT, seconds: R.seconds };
    },
    // When to start on that day: the first moment, looking half a minute at a time, after which enough gusts come through, not too many, and the first of them neither at once nor late. Choosing the hour is all the help there is.
    begin(F: OpenSea, x = 0, z = 0) {
      if (!day) throw new Error('borderline: choose a day first'); let best = 60, most = -1; const [a, b] = R.first;
      for (let t0 = 60; t0 < 7200; t0 += 30) { const q = spells(F, t0, R.seconds, x, z), good = q.length && q[0][0] >= a && q[0][0] <= b, n = !good ? 0 : share(q) > R.most ? 0.5 : q.length; if (n > most) { most = n; best = t0; } if (n >= R.least) break; }
      B.start(best); return best;
    },
    start(t0 = 0) { done = null; S = { t0, seconds: 0, flights: 0, flown: 0, flight: 0, air: 0, low: 0, gusts: 0, used: 0, missed: 0, still: 0, gust: null, w: null, tries: 0, pull: 0, slack: 9 }; return B; },
    heading: (F: OpenSea) => { const a = (F.head ?? (F.s?.windDir ?? 0) * Math.PI / 180) + Math.PI / 2; return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }, // across the wind, which comes over the right side
    spells: (F: OpenSea, t0: number, seconds = R.seconds, x?: number, z?: number) => spells(F, t0, seconds, x, z),
    get over() { return !!S && (S.seconds >= R.seconds || S.tries >= R.tries && !S.pull && !(S.air > 0)); }, get tries() { return S ? R.tries - S.tries : R.tries; }, get flying() { return !!S && S.air > 0; }, get pulling() { return !!S && S.pull > 0; },
    step(dt: number, F: OpenSea, t: number, pose: { board: { p: number[] }; mode?: string }, info: { height?: number; power?: number } = {}) {
      if (!S || done || !(dt > 0) || dt > 1) return B; const p = pose.board.p, v = windAt(F, p[0], p[2], t), h = fin(info.height), up = pose.mode === undefined || pose.mode === 'stand', pulls = up && fin(info.power) > 0.5; S.seconds += dt;
      S.slack = pulls ? 0 : S.slack + dt; // a try begins with a pull, and is over once he flew and came down, let go for a second, or pulled too long for nothing
      if (S.pull > 0) { S.pull += dt; if (S.air >= 1.5) S.flew = true; if (!(S.air > 0) && (S.slack > 1 || S.flew || S.pull > R.long)) { S.pull = 0; S.wait = true; } } else { if (!pulls) S.wait = false; if (pulls && !S.wait && S.tries < R.tries) { S.tries++; S.pull = dt; S.flew = false; } }
      if (up && (S.air > 0 ? h > R.down : h > R.up)) { S.air += dt; S.low = 0; } else if (S.air > 0 && ((S.low += dt) > 0.5 || !up)) closeFlight(); // a touch of half a second does not end a flight
      S.w = S.w === null ? v : S.w + (v - S.w) * (1 - Math.exp(-dt / 2)); if (!S.gust && S.w > day.need) S.gust = { lasted: 0, flew: 0, pulled: 0, after: 0, on: true }; const g = S.gust; if (g) { if (g.on && S.w < 0.97 * day.need) g.on = false; if (g.on) g.lasted += dt; else g.after += dt; if (S.air > 0) g.flew += dt; if (S.pull > 0) g.pulled += dt; if (!g.on && (g.after > 6 || S.w > day.need)) closeGust(); } // flying a little after it has passed is still its doing
      return B;
    },
    // Never says that a gust is near: that is for the eyes.
    show() { if (!S) return ''; const left = Math.max(0, Math.ceil(R.seconds - S.seconds)), clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; return S.air >= 1 ? `Flying: ${Math.floor(S.air)} s` : `${S.flights ? `Flown ${Math.round(S.flown)} s. ` : ''}${S.pull > 0 ? 'Pulling' : `${R.tries - S.tries} ${R.tries - S.tries === 1 ? 'try' : 'tries'}`}, ${clock} left`; },
    numbers() { const a = S.air >= 1.5 ? S.air : 0; return { seconds: S.seconds, flights: S.flights + (a ? 1 : 0), flown: S.flown + a, flight: Math.max(S.flight, a), gusts: S.gusts, used: S.used, missed: S.missed, still: S.still, tries: S.tries }; },
    end(reason = '') {
      if (done) return done; if (!S) throw new Error('borderline: not started'); closeFlight(); closeGust(); const N: Record<string, number> = B.numbers(), all = load(), key = day.gear, was = all[key] && typeof all[key] === 'object' ? all[key] : null, bests: Record<string, number> = {}, beat: Record<string, boolean> = {};
      for (const k of ['flown', 'flight', 'used']) { const b = fin(was?.[k]); bests[k] = Math.max(b, N[k]); beat[k] = !!was && Math.round(N[k]) > Math.round(b); }
      const n0 = (x: number) => String(Math.round(x)), some = (n: number | string, w: string) => `${n} ${w}${String(n) === '1' ? '' : 's'}`, mark = (s: string, b: boolean) => b ? s + ' Your best here.' : s, L: [string, boolean][] = [], why = plain(reason) ? `, then ${plain(reason)}` : '';
      L.push(N.flights ? [mark(`You flew ${some(N.flights, 'time')}, ${some(n0(N.flown), 'second')} in all${why}.`, beat.flown), beat.flown] : [`You did not get flying${why}.`, false]);
      if (N.flights > 1) L.push([mark(`The longest was ${some(n0(N.flight), 'second')}.`, beat.flight), beat.flight]);
      L.push(N.gusts ? [mark(`${some(N.gusts, 'gust')} came strong enough. You used ${N.used === N.gusts ? (N.gusts === 1 ? 'it' : 'them all') : N.used || 'none'}.`, beat.used), beat.used] : ['No gust came that was strong enough.', false]);
      if (N.still) L.push([N.still === 1 ? 'You let one go by.' : `You let ${N.still} go by.`, false]);
      if (N.seconds >= 1) { all[key] = bests; try { shop()?.setItem(KEEP, JSON.stringify(all)); } catch { /* not remembered */ } } return done = { lines: L.map(x => x[0]), isBest: L.map(x => x[1]), bests, numbers: N };
    },
    // A view for waiting: from just downwind of the rider, past him, up the wind. A gust 100 m off is only a thin band under the horizon, so he stands to one side and the horizon is high enough to see it.
    camera(F: OpenSea, t: number, pose: { board: { p: number[] } }, aspect = 0.46) {
      const a = F.head ?? 0, c = Math.cos(a), s = Math.sin(a), p = pose.board.p, side = aspect < 1 ? 0.9 : 1.6, eye = [p[0] + 5.5 * c - side * s, 0, p[2] + 5.5 * s + side * c]; let y = 0, m = 0; for (let q = -1; q <= 1; q += 0.5) { y += F.at(p[0], p[2], t + q, undefined, false).y; m++; } y /= m; // slow, so that the horizon does not nod
      eye[1] = Math.max(y + 2.3, F.at(eye[0], eye[2], t).y + 0.5); return { eye, target: [eye[0] - 40 * c, eye[1] - 3.2, eye[2] - 40 * s], fov: clamp(aspect < 1 ? 50 : 40, 20, 80), focus: p[2] };
    }
  };
  return B;
}
