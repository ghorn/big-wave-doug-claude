// What a ride was worth, in plain numbers and short sentences. It only reads: nothing here can change the ride or the sea. No points and no grades, because a better wave is luck.
//   const score = createScore(); score.reset({ kind: 'surf', place: 'mavericks', dir });     dir: the way the wave runs along z, 1 or -1; left out on open water. height: of the wave, m
//   each step, or 30 times a second: score.step(dt, ride.info, waterAt(field, t, pose));   at the end, once: score.end(ride.info.reason) => { lines, isBest, small, bests, numbers }
import { plain } from '../input/fell.js'; import { speedText, lengthText, SPEEDS } from './meters.js';
import type { WaveField } from '../field.js';
import type { OpenSea } from '../sea.js';
import type { Info } from '../ride/index.js';
// What is told of the water round him, all optional; see waterAt()
export interface Around { p?: number[]; mode?: string | null; inside?: boolean; height?: number; heading?: number; lip?: number | null; towed?: boolean }
export interface Told { lines: string[]; isBest: boolean[]; beat?: Record<string, boolean>; small?: string; bests: Record<string, number>; numbers: Counted }
type Sure = 'seconds' | 'metres' | 'speed' | 'drop' | 'tube' | 'turn' | 'flight' | 'pump' | 'turns' | 'firm' | 'hard' | 'flying';
export interface Counted extends Record<Sure, number> { along: number | null; lip: number | null; [k: string]: number | null }
type Water = WaveField | (OpenSea & { owner?: undefined; peelZ?: undefined });
export interface Meant { kind?: string; place?: string; dir?: number; lies?: boolean; height?: number }
type Numbers = Record<string, number>;
type Shop = Pick<Storage, 'getItem' | 'setItem'>;
interface State { from: number | null; at2: number | null; seconds: number; metres: number; speed: number; drop: number; tube: number; lip: number; turns: number; firm: number; hard: number; turn: number; flying: number; flight: number; pump: number; angle: number; pull: number; slack: number; a: number; v: number | null; high: number | null; low: number; at: number[] | null; head: number | null; air: number; pumped: number; spent: number; quiet: number; legs: number | null }
interface Pose { board: { p: number[]; q: number[] }; rider?: { com: number[] }; mode?: string }
const G = 9.81, KEEP = 'ride-bests-1', fin = (x: number | undefined, or = 0) => Number.isFinite(x) ? x as number : or, wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const TURN = { least: 0.35, rate: 0.15, firm: 0.3, hard: 0.8 }, CARRIED = 2; // a turn: 20 degrees or more, at 0.15 rad/s or more. Firm and hard by its sideways pull in g, held for a moment. CARRIED: m/s, faster than anybody swims or paddles for long

// What the score needs to know of the sea around a rider. lip: metres along the reef from where the lip is landing to him, negative once it has passed him, null when none is landing near.
export function waterAt(field: Water, t: number, pose: Pose, out: Around = {}) {
  const p = pose.board.p, c = pose.rider?.com ?? p, q = pose.board.q, at = field.contact(c[0], c[1], c[2], t); out.p = p; out.mode = pose.mode; out.inside = !!at.inside; out.height = p[1] - (at.surface?.y ?? p[1]);
  out.heading = Math.atan2(2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])); out.lip = null;
  if (field.owner && field.peelZ) { const { w } = field.owner(p[0], p[2], t), first = w.T + w.td * w.tu; if (t > first && t < w.T + field.breakSeconds(w) && Math.abs(p[0] - field.crestX(w, p[2], t)) < 2 * w.L) out.lip = w.dir * (p[2] - field.peelZ(w, t, w.td)); }
  return out;
}

const n1 = (x: number) => (Math.round(x * 10) / 10).toFixed(1), n0 = (x: number) => String(Math.round(x)), some = (n: string, one: string, many = one + 's') => `${n} ${n === '1' ? one : many}`, foil = (k?: string) => k === 'surffoil' || k === 'wing';
// Each number: how fine it is told, from where on it is worth telling, whether less is better
export const NUMBERS: Record<string, [fine: number, least: number, less?: boolean]> = { seconds: [1, 1], metres: [1, 5], along: [1, 3], speed: [1 / 3.6, 2], drop: [0.1, 1], tube: [0.1, 0.3], lip: [0.1, 0, true], turn: [0.1, TURN.firm], pull: [0.1, TURN.firm], felt: [0.1, 1], flight: [1, 2], pump: [1, 2], wave: [0.1, 0.3] }; // pull: g of his hardest turn, felt: the most he felt, 1 standing still, both from turns.js. wave: how high the wave was, m, of a ride of WAVED seconds or more
const WAVED = 3, sane = (o?: Numbers): Numbers => Object.fromEntries(Object.keys(NUMBERS).filter(k => Number.isFinite(o?.[k]) && o![k] >= 0).map(k => [k, o![k]])), read = (shop: Shop | null | undefined): Record<string, Numbers> => { const s = shop?.getItem(KEEP); if (!s) return {}; try { const a = JSON.parse(s); if (a && typeof a === 'object' && !Array.isArray(a)) return a; } catch { /* below */ } try { if (!shop!.getItem(KEEP + '-old')) shop!.setItem(KEEP + '-old', s); } catch { /* full */ } return {}; }; // what cannot be read is put aside, not written over
// The bests of all days with this craft at this place, for the menu: { seconds, speed, tube, wave, ... }, empty before the first. They stay through every update of the game: an update takes away only the files it kept (sw.js), and what a newer version wrote beside these numbers is left as it is.
export const bestAt = (kind: string, place: string, storage?: Shop): Numbers => { try { return sane(read(storage ?? globalThis.localStorage)[`${kind}/${place}`]); } catch { return {}; } };
// In a few words, the longest first.
export const bestWords = (b: Numbers, units: { speed?: string; len?: string } = {}): string[] => !(b.seconds >= 5) ? [] /* a record of less is none */ : [`Best ${Math.round(b.seconds)} s`, b.tube >= NUMBERS.tube[1] && `tube ${b.tube.toFixed(1)} s`, b.speed >= NUMBERS.speed[1] && `${speedText(b.speed, units.speed)} ${SPEEDS[units.speed || 'kmh'][0]}`, b.wave > 0 && `wave ${lengthText(b.wave, units.len)}`].filter(Boolean) as string[];

export function createScore({ storage }: { storage?: Shop } = {}) {
  let S: State, meta: Meant = {}, done: Told | null = null, kept: [t: number, s: State][] = []; /* what was counted, a few times a second: [time, numbers], for who goes back in his ride */ const shop = () => { try { return storage ?? globalThis.localStorage; } catch { return null; } };
  const load = () => { try { return read(shop()); } catch { return {}; } }, key = () => `${meta.kind ?? 'surf'}/${meta.place ?? 'here'}`;
  const where = () => meta.lies ? 'on the wave' : 'on his feet', known = sane;
  const closeTurn = () => { if (Math.abs(S.angle) >= TURN.least) { S.turns++; if (S.pull >= TURN.hard) S.hard++; else if (S.pull >= TURN.firm) S.firm++; S.turn = Math.max(S.turn, S.pull); } S.angle = S.pull = S.slack = 0; };
  const closeAir = () => { S.flight = Math.max(S.flight, S.air); S.air = 0; closePump(); }, closePump = () => { if (S.spent > 0.03) S.pump = Math.max(S.pump, S.pumped); S.pumped = S.spent = 0; S.quiet = 9; };
  const score = {
    // back: the time he goes back to in the same ride. What he had by then counts on; where nothing was kept it begins at nothing
    reset(m: Meant = {}, back = NaN) { meta = { ...m }; done = null; kept = kept.filter(k => k[0] <= back + 1e-6); if (kept.length) { S = { ...kept.at(-1)![1] }; return score; } S = { from: null, at2: null, seconds: 0, metres: 0, speed: 0, drop: 0, tube: 0, lip: Infinity, turns: 0, firm: 0, hard: 0, turn: 0, flying: 0, flight: 0, pump: 0, angle: 0, pull: 0, slack: 0, a: 0, v: null, high: null, low: 0, at: null, head: null, air: 0, pumped: 0, spent: 0, quiet: 9, legs: null }; return score; },
    // water: { p, heading, mode, inside, height, lip }, all optional; see waterAt(). Only time on his feet counts, not lying down, being towed or swimming. Who always lies (reset({ lies: true }): lounger, no board) counts lying, while the wave carries him (faster than CARRIED) and no rope does (water.towed).
    step(dt: number, info: Partial<Info> = {}, water: Around = {}) {
      if (done || !(dt > 0) || dt > 1) return score; const up = water.mode === undefined || water.mode === null || water.mode === 'stand' || meta.lies && water.mode === 'prone' && !water.towed && fin(info.speed) > CARRIED, p = water.p, v = Math.max(0, fin(info.speed));
      if (!up) { closeTurn(); closeAir(); S.at = S.head = S.high = S.v = S.legs = null; return score; } S.seconds += dt;
      S.v = S.v === null ? v : S.v + (v - S.v) * (1 - Math.exp(-dt / 0.12)); S.speed = Math.max(S.speed, Math.min(v, S.v)); // a jolt of one step is no top speed
      const good = p && Number.isFinite(p[0] + p[1] + p[2]), far = good && S.at ? Math.hypot(p[0] - S.at[0], p[2] - S.at[2]) : null, leap = far !== null && far > 60 * dt + 0.5; S.metres += far === null ? v * dt : leap ? 0 : far;
      if (good) { const y = p[1]; if (S.high === null || leap) S.high = S.low = y; else if (y > S.low + 0.5) S.high = S.low = y; S.high = Math.max(S.high, y); if (S.high === y) S.low = y; S.low = Math.min(S.low, y); S.drop = Math.max(S.drop, S.high - S.low); S.at = [p[0], p[1], p[2]]; S.from ??= p[2]; S.at2 = p[2]; } // half a metre up again ends a drop
      if (water.inside) S.tube += dt; if (Number.isFinite(water.lip) && water.lip! > 0) S.lip = Math.min(S.lip, water.lip!);
      if (Number.isFinite(water.heading)) { const r = S.head === null || leap ? 0 : wrap(water.heading! - S.head) / dt; S.head = water.heading!; S.a += (r * v / G - S.a) * (1 - Math.exp(-dt / 0.15)); const on = Math.abs(r) > TURN.rate; if (on && S.angle && Math.sign(r) !== Math.sign(S.angle)) closeTurn(); if (on) { S.angle += r * dt; S.pull = Math.max(S.pull, S.a * Math.sign(r)); S.slack = 0; } else if ((S.slack += dt) > 0.3) closeTurn(); }
      if (foil(meta.kind)) { const h = fin(info.height, fin(water.height)), legs = info.legReserve, used = Number.isFinite(legs) && S.legs !== null ? S.legs - legs! : 0; S.legs = Number.isFinite(legs) ? legs! : null;
        if (h > 0.05) { S.flying += dt; S.air += dt; S.quiet = used > 1e-6 ? 0 : S.quiet + dt; if (S.quiet < 1) { S.pumped += dt; S.spent += Math.max(0, used); } else if (S.pumped) closePump(); } else closeAir(); } // pumping: the legs do work again and again, with less than a second between strokes
      return score;
    },
    keep(t: number) { if (!done && !(t - kept.at(-1)?.[0]! < 0.2)) kept.push([t, { ...S }]); },
    get now() { return S.seconds; }, // s so far
    end(reason = '', unit = 'm', { pull = null, felt = null, count = true }: { pull?: number | null; felt?: number | null; count?: boolean } = {}) { // count: false for a tuned ride (tune.js), which is no best and is not kept. unit: 'm' or 'ft', for the lines only; what is kept is in metres
      if (done) return done; closeTurn(); closeAir(); const N: Counted = { seconds: S.seconds, metres: S.metres, along: meta.dir && S.from !== null ? Math.max(0, meta.dir * (S.at2! - S.from)) : null, speed: S.speed, drop: S.drop, tube: S.tube, lip: Number.isFinite(S.lip) ? S.lip : null, turn: S.turn, pull, felt, flight: S.flight, pump: S.pump, turns: S.turns, firm: S.firm, hard: S.hard, flying: S.flying, wave: S.seconds >= WAVED && meta.height! > 0 ? meta.height! : null };
      const why = plain(reason) ? `, then ${plain(reason)}` : ''; if (N.seconds < 1) return done = { lines: [`Less than a second ${where()}${why}.`], isBest: [false], bests: known(load()[key()]), numbers: N };
      const all = load(), old = known(all[key()]), bests = { ...old }, beat: Record<string, boolean> = {};
      for (const [k, [fine, least, less]] of Object.entries(NUMBERS)) { const v = N[k]; if (v === null || v < least || (less && N.seconds < 3) || !count) continue; const told = (x: number) => Math.round(x / fine), had = k in old; if (!had || (less ? v < old[k] : v > old[k])) bests[k] = v; beat[k] = had && (less ? told(v) < told(old[k]) : told(v) > told(old[k])); } // a best that reads the same as the old one is kept but not announced
      const worth = (k: string) => N[k] !== null && N[k] >= NUMBERS[k][1], far = (m: number, fine = n0) => unit === 'ft' ? `${fine(m * 3.28084)} ft` : `${fine(m)} m`, L: [string, boolean][] = [], say = (k: string, text: string) => { if (L.length < 3) L.push([beat[k] ? text + '. Your best here.' : text + '.', !!beat[k]]); }; // three at most, the rarest first
      if (worth('tube')) say('tube', `${n1(N.tube)} s in the tube`); if (N.lip !== null && N.lip < 5) say('lip', `Closest to the lip ${far(N.lip, n1)}`); if (N.along !== null) { if (worth('along')) say('along', `${far(N.along)} along the wave`); } else if (worth('metres')) say('metres', unit === 'ft' ? `${n0(N.metres * 3.28084)} feet` : `${n0(N.metres)} metres`); if (worth('flight')) say('flight', `${n0(N.flight)} seconds in the air`);
      all[key()] = { ...all[key()], ...bests }; if (count) try { shop()?.setItem(KEEP, JSON.stringify(all)); } catch { /* not remembered */ }
      return done = { lines: L.map(x => x[0]), isBest: L.map(x => x[1]), beat, small: `${some(n0(N.seconds), 'second')} ${where()}${why}.`, bests, numbers: N };
    }
  };
  return score.reset();
}
