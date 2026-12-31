// The wave, as a pure function of time. The same maths runs in src/shaders.js on the GPU;
// tests/parity checks that the two agree. Nothing here keeps state, so any instant can be
// evaluated directly: seek, replay, rollback and network sync need no history.
import { COLS, WIDTH, META, ROWS, ROW_V, ROW_T, LM, C0, T_PRE, T_POST, POST_K, SETTLE, rowOf, tauOf, WRAP } from './layout.js';
import { BREAKS, farSide } from './breaks.js'; import { atlasOf } from './atlas.js'; import { KINDS, shares } from './kinds.js'; import { between, faster, lack, pace } from './pace.js'; import { FLAT, rise, foamOn } from './slab.js'; import { armsOf } from './arm.js'; import { flowOf, outline, flowAt, bedAt, steep } from './flow.js'; import { makeRough, sea, span, spread, gains, ends, shelfOf, shelf, lower, boil, riding, weight, TILE } from './rough.js'; import { shoreWind } from './shore.js'; import { rises, relief, beside, levelOf } from './relief.js'; import { BLEND, makeLineup, lumpsOf, lumps, wall, ragged } from './lineup.js'; import { billow, billowCap, billowRange, rollAt, range, billowing, BILLOW_MOST, BILLOW_FROM, ROLL_TOP } from './billows.js';
import type { Atlas, Section } from './atlas.js';
import type { Break, Billows } from './breaks.js';
import type { Breakers } from './caps.js';
import type { SeaFloor } from './floor.js';
import type { Flow } from './flow.js';
import type { Kind } from './kinds.js';
import type { Rate } from './pace.js';
import type { Breath, Misty } from './spit.js';
import type { Knoll } from './relief.js';
import type { Bump, Gain, Rough, Tread } from './rough.js';
export interface Settings { size: number; period: number; angle: number; hollow: number; wind: number; windDir: number; sets: number; swell: number; seed: number; lull: number; rough?: number; billows?: number; shelves?: number; kind?: string; uneven?: number; gust?: number; slow?: number; windSeed?: number; near?: number }
// What sets one kind of wave apart, see shape()
export interface Shape { kind: string; name: string; dir: number; tan: number; at: number; dx: number; limit: number; fast: number; after: number; reach: number; wedge: number; hollow: number }
type Reef = Pick<Shape, 'fast' | 'after'>;
type Run = Reef & Pick<Shape, 'tan'>;
// What a wave's clock finds at one z, whatever the time, see clock()
interface Place { z: number; along: number; xr: number; zero: number; n: number; open: number; root: number; wedge: number; e: number; m: number; q: number; h: number; late: number; small: number; fall: number }
// Wave i. due, T: when it breaks at the peak, without and with its kind's dx; L: its size, tu: its unit of time; zp: z of the peak; m: blend of the two sections; td: clock at which the lip lands; at: the place asked for last
export interface Wave extends Omit<Shape, 'at'> { i: number; due: number; T: number; L: number; tu: number; zp: number; m: number; seed: number; td: number; shelf: Tread | null; at: Place; lump: { g: number; b: number[]; d: Float32Array }; fair: boolean }
// One slice at one moment, from clock(), crestX() and joints(). tau, te: the clock, without and with its limits; xr, shift, crest: x of its zero, how far it has run, its crest; front, rear: where the next waves take over; life, push, thin, sway: shares of height and speed
export interface Joint { tau: number; te: number; m: number; lag: number; away: number; open: number; along: number; lump: number; xr: number; amp: number; shift: number; row: number; crest: number; prev: number; next: number; front: number; rear: number; life: number; push: number; thin: number; sway: number; billow: number; yc: number; fx: number; fy: number; lead: number; shut: number; roll: number; foot: number; ripe: number; rise: number; cap: number; late: number; ahead: number; quick: number; pace: Rate | null | undefined; slid: boolean; heave: boolean }
// A surface of the water: height, normal, speed of the water; col: column of the section, -1 on open water; l: its label; tau, td: clock there and at the landing; wave: which, null on open water; up: water below it. depth: from contact()
export interface Surface { y: number; nx: number; ny: number; nz: number; u: number; v: number; w: number; turbulence: number; col: number; l: number; tau: number; td: number; wave: number | null; up: boolean; depth?: number }
// With the parts of place and speed that belong to chop, ripples and to the water coming in from the sides, see feel(). It lies at g between columns e - 1 and e; part: only its height is known, see whole()
interface Hit extends Surface { bw: number; dx: number; dy: number; du: number; dv: number; dw: number; ry: number; ru: number; rv: number; fu: number; fv: number; e: number; g: number; gu: number; gv: number; part: boolean }
export interface Point { label: number; x: number; y: number; u: number; v: number; col: number; row: number; k: number; gu: number; gv: number }
export interface Water { u: number; v: number; w: number; turbulence: number; depth: number; bed: number; air: boolean; brief?: boolean }
export interface Plan { r0: number; r1: number; slip: Float64Array; runs: Map<string, Uint8Array> }
interface Slice { w: Wave; z: number; t: number; rag: number; j: Joint; id: number; xm: number; had: Int32Array; got: Int32Array; lay: Int32Array; rid: Int32Array; x: Float64Array; y: Float64Array; l: Float64Array; row: Float64Array; X: Float64Array; Y: Float64Array; q: Float64Array; tx: Float64Array; ty: Float64Array; f: Float64Array; g: Float64Array; b: Float64Array; k: Float64Array; r: Float64Array; B: Float64Array; m: Float64Array }
interface Slot { w: Wave; z: number; t: number; whole: boolean; j: Joint }
import { KELP } from './kelp.js';
export const G = 9.81, CH = 8, SHORE = 30; const THIN = 22, LEAST = 30; // metres
// The last lips off the end of the reef fall late (passing() below), so they have run further in by then, 30 to 90 m past the reef line at Pipeline. They shrink EARLY metres sooner before a beach than other waves, or they would be thrown onto the sand. Chosen, by measuring where they land.
export const EARLY = 30;
const FAR_OFF = 400, CLEAR = 60; // m along the reef; m of water left before the beach, and two wave lengths
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
// The reef line: how far in the reef's edge lies, over the tangent of the peel angle, at d metres along it from the peak. Its slope goes from 1 to w.after around d = w.fast, over about BEND metres.
export const BEND = 12, reefAt = (w: Reef, d: number) => { const u = d - w.fast; return d + (w.after - 1) * 0.5 * (u + Math.sqrt(u * u + BEND * BEND) + w.fast - Math.sqrt(w.fast * w.fast + BEND * BEND)); };
export const reefInverse = (w: Reef, y: number) => { const A = 0.5 * (w.after - 1), m = y - w.fast - A * (w.fast - Math.sqrt(w.fast * w.fast + BEND * BEND)); return w.fast + ((1 + A) * m - A * Math.sqrt(m * m + w.after * BEND * BEND)) / w.after; };
// A break with onward (Jaws, Waimea Bay): beside the reef the wave does not sink after a while but runs on. Where it broke it loses height like any whitewater; where it did not, it keeps its height until it is NEAR metres and onward more from the waterline (onward for a wave of the usual size; a taller one further out in proportion), where its break clock is let go and it breaks on the shore. BESIDE, WHOLE: from which share of open to which that begins, for all of it and for the unbroken part. GAP: between the two some slices stop in the middle of the throw, so there the wave sinks by this share, over these moments of the clock, or a lip would hang in the air all the way in. REST: where on its clock an unbroken wave stands still. stands: how far past xr, in L, the crest of a section is at that moment. freed: how far the clock has been let go. letGo: the limit of a slice then: it stops where that of every wave does (see bounds()), or the wave behind would catch it. docs/KINDS.md
export const BESIDE = [0.1, 0.5] as [number, number], WHOLE = [0.72, 0.9] as [number, number], GAP = [0.85, 3, 8, 0.5, 0.8, 0.94, 0.998], gapped = (open: number, tau: number) => 1 - GAP[0] * smooth(GAP[1], GAP[2], tau) * smooth(GAP[3], GAP[4], open) * (1 - smooth(GAP[5], GAP[6], open)), REST = -1.5, NEAR = 12, stands = (te: number) => 0.66 + (te < 0 ? 1.05 : 0.745) * te, freed = (u: number) => u <= 0 ? 0 : u < 1 ? 0.5 * u * u : u - 0.5, letGo = (cap: number, limit: number, a: number) => cap + a - freed(a - Math.max(limit - cap, 0.5) + 0.5);
const softmin = (a: number, b: number, k: number) => { const m = Math.min(a, b), d = Math.abs(a - b) / k; if (d > 40) return m; const e = Math.exp(-d); return m - k * (d > 20 ? e : Math.log1p(e)); }; // far apart the logarithm is its argument, to the last bit
// Off the end of the reef the break clock has a limit that falls from slice to slice. A slice whose limit lies in the throw would hang there for as long as the wave lives, a lip frozen in the air. So a limit between FROM (not thrown yet) and top (landed and shut)
// climbs to top as time goes on, the lower the later: each slice runs through the throw at about its usual speed, the break runs on slower and slower and ends at the place where the limit is FROM. RATE: clock units in which the way left shrinks e times. LAST: when that stops, or the end would be a cliff. DRIFT: FROM itself sinks by this much a clock unit, down to LEAST, so that the end keeps creeping outward and the slice there does not stand either.
export const PASS = { FROM: -0.45, TO: 3, RATE: 0.8, LAST: 2.7, DRIFT: 0.12, LEAST: -1.3 };
const passing = (cap: number, top: number, tau: number) => { const from = Math.max(PASS.LEAST, PASS.FROM - PASS.DRIFT * Math.max(0, tau)); return cap <= from || cap >= top ? cap : top - (top - from) * Math.pow((top - cap) / (top - from), Math.exp(clamp(tau / PASS.RATE, 0, PASS.LAST))); };
// A break with trail (Teahupoo, where the reef falls off into deep water) ends another way: no slice has a limit, but past the reef each one breaks later than the last by more and more, so the peel slows down from its usual speed to trail metres a clock unit
// and the wave gets lower. The reef is taken to be ON metres longer for all that goes by where it ends: the torn edge, foam, spray. Every place still runs through the throw at its own speed, so no lip ever stands still. It starts at reach and is complete 2 BEND metres further. LESS: how much of the height goes over the next OVER metres.
export const TRAIL = { BEND: 14, LESS: 0.4, OVER: 40, ON: 45 }, trailing = (b: Break, w: { reach: number }, d: number) => { const u = Math.max(0, d - w.reach); return (u < 2 * TRAIL.BEND ? u * u / (4 * TRAIL.BEND) : u - TRAIL.BEND) / b.trail!; };
// The torn edge of the lip shifts the section clock by RAG[column] times ragged() (src/lineup.js), which stays within +-RAG_MAX.
const RAG = Float64Array.from({ length: COLS }, (_, c) => { const g = (c - LM.tip) / 7; return Math.exp(-g * g); }), RAG_MAX = 0.3;
// What a query may skip, measured once from the atlas. x rises with the column over [0, a] and [b, last] of each row, so those runs can be bisected.
// The lip band [r0, r1] is every column that the ragged term can move by more than TINY wave units; only outside it is the term left out of the search.
// Fingers and sections belong to the lip and the face. Stamped on whole slices they would draw ridges out to sea and grooves over the flat water ahead, so columns with FAR = 1 go by the clock without them: j.lag later on it, and j.away metres from where this slice puts them.
const FAR = Float64Array.from({ length: COLS }, (_, c) => Math.max(1 - smooth(28, 45, c), smooth(156, 180, c)));
// TINY is below the last bit of x: a body placed exactly on a surface point must get the same answer, and in the collapsed tube 30 columns share one x.
const TINY = 1e-17, plans = new WeakMap<Atlas, Plan>();
export function plan(atlas: Atlas) {
  let P = plans.get(atlas); if (P) return P; const D = atlas.data, S = atlas.stride, n = atlas.sections.length, step = new Float64Array(COLS), row = WIDTH * CH;
  for (let s = 0; s < n; s++) for (let r = 0; r < ROWS; r++) {
    const o = s * S + r * row; if (r) for (let c = 0; c < COLS; c++) step[c] = Math.max(step[c], Math.abs(D[o + c * CH] - D[o - row + c * CH]));
  }
  const rate = Math.max(ROW_V / T_PRE, (ROW_T - ROW_V) / Math.min(...atlas.sections.map((s: Section) => s.td)), (ROWS - 1 - ROW_T) * POST_K / (T_POST * Math.log(1 + POST_K))); // fastest rows per unit of section time
  let r0 = COLS, r1 = -1; for (let c = 0; c < COLS; c++) if (RAG_MAX * RAG[c] * rate * step[c] > TINY) { r0 = Math.min(r0, c); r1 = c; }
  plans.set(atlas, P = { r0, r1, slip: step.map((d, c) => RAG[c] * rate * d) /* how far a column can move for one unit of rag at the most, in L */, runs: new Map() }); return P;
}
// For each row the first run [0, a] and the last [b, last] that rise at both ends of BLEND: x is linear in the blend, so they rise at any blend between. A rise must be more than rounding can undo, or none at all in both sections.
function risingRuns(atlas: Atlas, ia: number, ib: number) {
  const P = plan(atlas), id = ia + ',' + ib; let q = P.runs.get(id); if (q) return q; P.runs.set(id, q = new Uint8Array(ROWS * 2)); const D = atlas.data, S = atlas.stride;
  for (let r = 0; r < ROWS; r++) { let a = COLS - 1, b = 0; for (const m of BLEND) { const A = (c: number) => D[ia * S + (r * WIDTH + c) * CH], B = (c: number) => D[ib * S + (r * WIDTH + c) * CH], up = (c: number) => x(c + 1) - x(c) > 1e-12 || (A(c) === A(c + 1) && B(c) === B(c + 1)), x = (c: number) => mix(A(c), B(c), m); let i = 0, k = COLS - 1; while (i < COLS - 1 && up(i)) i++; while (k > 0 && up(k - 1)) k--; a = Math.min(a, i); b = Math.max(b, k); } q[r * 2] = a; q[r * 2 + 1] = b; } return q;
}
// Scratch for queries. Reused, never read before it is written, except that a crest already worked out for the same wave, z and t is not worked out again.
const tilt = { x: 0, t: 0, lag: 0, away: 0, fx: 0, ft: 0, a: 0, m: 0, k: 1, s: 0, e: 0, y: 0, q: 0, p: 0 }, J0 = () => ({ tau: 0, te: 0, m: 0, lag: 0, away: 0, open: 0, along: 0, xr: 0, amp: 0, shift: 0, row: 0, crest: 0, prev: 0, next: 0, front: 0, rear: 0, life: 1, push: 1, thin: 1, sway: 1, billow: 0, yc: 0, fx: 0, fy: 0, lead: 0, shut: 0, ripe: 1, rise: 1, cap: 0, late: 0 } as Joint), P0 = () => ({ D: 0, label: 0, x: 0, y: 0, u: 0, v: 0, col: 0, row: 0, k: 0 } as Point & { D: number });
const state = { e: 0, m: 0, h: 1, q: 0 };
const slots: Slot[] = Array.from({ length: 8 }, () => ({ w: null!, z: 0, t: 0, whole: false, j: J0() })), hits: Hit[] = Array.from({ length: COLS }, () => ({ y: 0, nx: 0, ny: 0, nz: 0, u: 0, v: 0, w: 0, turbulence: 0, dx: 0, dy: 0, du: 0, dv: 0, dw: 0, ry: 0, ru: 0, rv: 0, col: 0, l: 0, tau: 0, td: 0, wave: null, up: true, e: 0, g: 0, part: false, fu: 0, fv: 0 } as Hit)), pa = P0(), pb = P0(), ja = J0(), jb = J0(), jc = J0(), beside1 = J0();
// Columns of one slice, worked out as they are asked for and kept for the last few slices: x y l row = the smooth section, X Y = with the chop and steps on it, q tx f = squeeze, how level, blend between waves, g b k = gains(), m = the lumps' share of the move.
const slice = () => ({ w: null!, z: 0, t: 0, rag: 0, j: null!, id: 0, xm: 0, had: new Int32Array(COLS), got: new Int32Array(COLS), lay: new Int32Array(COLS), ...Object.fromEntries(['x', 'y', 'l', 'row', 'X', 'Y', 'q', 'tx', 'ty', 'f', 'g', 'b', 'k', 'r', 'B', 'm'].map(k => [k, new Float64Array(COLS)])), rid: new Int32Array(COLS) } as unknown as Slice), slices = Array.from({ length: 8 }, slice); let turn = 0, stamp = 0;
const lean = { w: null as Wave | null, z: 0, t: 0, R: null as Rough | null }; // whose slant is in tilt
// The last place cross() looked at, and what whole() needs to finish its hits.
const cut = { F: null as WaveField | null, R: null as Rough | null, x: 0, z: 0, t: 0, n: 0, w: null as Wave | null, s: null as Slice | null, j: null as Joint | null, id: 0, at: 0, tilt: false };
// Can what is still missing in its hits be worked out? Not when another query has since taken the slice or the joints for a place of its own.
const held = () => { for (let i = 0; i < cut.n; i++) if (hits[i].part) { const o = slots[cut.w!.i & 7]; return cut.s!.id === cut.id && o.w === cut.w && o.z === cut.z && o.t === cut.t && o.whole; } return true; };
const PURE = [{ m: 0 }, { m: 1 }], bump: Bump = { cv: 0, rc: 0, l: 0, z: 0, v: 0, u: 0, w: 0, rh: 0, rl: 0, rz: 0, rv: 0, sl: 0, sz: 0, sv: 0, bl: 0, bz: 0, bv: 0, bw: 0, calm: 1 }, gain: Gain = { g: 0, b: 0, k: 0, q: 1 }, knoll = { w: 0, r: 0, lip: 0, hl: 0, hz: 0, ht: 0 } as Knoll, clear = (o: Bump) => { o.cv = o.rc = o.l = o.z = o.v = o.u = o.w = o.rh = o.rl = o.rz = o.rv = o.sl = o.sz = o.sv = o.bl = o.bz = o.bv = o.bw = 0; o.calm = 1; return o; };
const blend = (D: Float32Array, a: number, b: number, f: number, m: number) => { const n = WIDTH * CH; return mix(mix(D[a], D[a + n], f), mix(D[b], D[b + n], f), m); }; // one channel at a in section A and b in section B
const roofOf = (L: Surface[], n: number, y: number) => { let r = -1; for (let i = 0; i < n; i++) if (!L[i].up && L[i].y > y) r = i; return r; }; // the lowest roof; a body under it can never stand on the sheet above
const underOf = (L: Surface[], n: number, y: number, roof: number) => { for (let i = 0; i < n; i++) if (L[i].up && L[i].y <= y && (roof < 0 || L[i].y < L[roof].y)) return i; return n - 1; };
// How far the clock of a slice is ahead of the even one while its lip falls, in clock units. A slice that is only h times as high as the solved section is that section pressed flat, and at the solved pace its lip would fall at h g. So there the clock runs 1 / sqrt(h) times as fast, from just before the face stands upright until the lip lands, and keeps what it has gained. r: that rate less 1, td: clock at the landing. The crest is not moved by it.
export const FALL = { FROM: -0.3, EASE: 0.3, LEAST: 0.4, MOST: 1.6 };
const eased = (x: number, w: number) => x <= 0 ? 0 : x < w ? 0.5 * x * x / w : x - 0.5 * w;
export const plunge = (u: number, r: number, td: number) => r ? r * (eased(u - FALL.FROM, FALL.EASE) - eased(u - (td + r * (FALL.FROM + 0.5 * FALL.EASE)) / (1 + r), FALL.EASE)) : 0;
const easing = (x: number, w: number) => x <= 0 ? 0 : x < w ? x / w : 1;
export const sooner = (tau: number, r: number, td: number) => { if (!r) return 0; let a = tau - 2 * Math.abs(r) * (td - FALL.FROM), b = tau + 2 * Math.abs(r) * (td - FALL.FROM); for (let n = 0; n < 30; n++) { const m = (a + b) / 2; if (m + plunge(m, r, td) < tau) a = m; else b = m; } return tau - b; }; // how much sooner on the even clock such a slice comes to tau
export const quick = (u: number, r: number, td: number) => r ? r * (easing(u - FALL.FROM, FALL.EASE) - easing(u - (td + r * (FALL.FROM + 0.5 * FALL.EASE)) / (1 + r), FALL.EASE)) : 0; // its rate less 1
export const FLOW = { w: 0, turbulence: 1, stride: 2 }; // what contactMany() writes to its flow array
export const CONTACT = { y: 0, nx: 1, ny: 2, u: 3, v: 4, roof: 5, tau: 6, col: 7, nz: 8, depth: 9, stride: 10 }; // what contactMany() writes for each point. depth: surface to sea floor

// What a wave's clock found at the last places it was asked for. That does not change with time, so a frame finds what the one before worked out: the mesh, the spray and the mist ask at fixed places. One table for all waves, apart from them, as a wave stays what its seed made it.
// A place has one spot in it, by the bits of z and the number of the wave, and gives way to the next that falls there. Sets w.at; returns nothing if the place is new, and w.at is then to be filled in.
const SPOTS = 8192, spots: (Place | null)[] = new Array(SPOTS).fill(null), whose: (Wave | null)[] = new Array(SPOTS).fill(null), bits = new Float64Array(1), half = new Uint32Array(bits.buffer), NOWHERE = { z: NaN, along: 0.5, xr: 0.5, zero: 0.5, n: 0.5, open: 0.5, root: 0.5, late: 0.5, small: 0.5, wedge: 0.5, e: 0.5, m: 0.5, q: 0.5, h: 0.5, fall: 0.5 };
function placed(w: Wave, z: number): Place | undefined { bits[0] = z; let h = Math.imul(half[0] ^ Math.imul(half[1], 0x9E3779B1) ^ Math.imul(w.i, 0x85EBCA77), 0x2C1B3C6D); h = (h ^ h >>> 15) & SPOTS - 1; const K = spots[h], had = whose[h]; if (had === w && K!.z === z) return w.at = K!; whose[h] = w; if (K === null) { w.at = spots[h] = { ...NOWHERE, z } as Place; return; } if (had!.at === K) had!.at = NOWHERE; K.z = z; w.at = K; }
export interface WaveField {
  all: Atlas; atlas: Atlas; key: string; def: Break; s: Settings; air: ReturnType<typeof shoreWind>; caps: Breakers | null; L: number; C: number; tan: number; ia: number; ib: number; tda: number; tdb: number;
  kinds: Kind[]; shares: number[]; lean: number; cache: Map<number, Wave>; drawn: Map<number, Wave>; long?: boolean; sizes: number[]; lineup: ReturnType<typeof makeLineup>; rideTime: number; span: number; lag: number; old: number;
  surge: { hold: number; rate: number; last: number; edge: number; on: number; e0: number; ea: number; eb: number }; before: number; billows: Billows | null; R: Rough; plan: Plan; runs: Uint8Array; flow: Flow; floor?: Pick<SeaFloor, 'height' | 'inside' | 'key'> | null; coast?: { height(x: number, z: number): number } | null; open?: undefined; head?: number;
  hole?: Float32Array; holeSet?: Settings; breaths?: Map<number, Breath>; breathSet?: Settings; mists?: Misty[]; // kept here by src/spit.js
}
export class WaveField {
  constructor(atlas: Atlas, key = 'pipeline', settings: Partial<Settings> = {}) { this.all = atlas; this.set(key, settings); } // all: what loadAtlas() gave; atlas: the part of it that this break uses
  // settings: size, period, angle, hollow, wind, sets (multipliers / absolutes), swell (its angle, -1 to 1), seed, rough, billows and shelves (multipliers for bumps, for the size of the lumps in the whitewater and for how often a wave has a shelf; rough 0 takes the lumps away too), kind (a key from src/kinds.js: every wave is of that kind), uneven (multiplier for how much a wave differs along itself, src/lineup.js), lull (seconds: the longest wait for a wave worth riding, see wave(); 0 leaves the waves as chance has them)
  set(key: string, settings: Partial<Settings> = {}) {
    const b = BREAKS[key]; if (!b) throw new Error('unknown break ' + key);
    const s: Settings = { size: 1, period: b.period, angle: b.angle, hollow: b.hollow, wind: b.wind, windDir: 180, sets: 1, swell: 0, seed: 1, lull: 180, ...settings };
    this.atlas = atlasOf(this.all, key); this.key = key; this.def = b; this.s = s;
    this.air = shoreWind(b, s); this.caps = null; // holds the wave up or crumbles it: docs/SEA.md
    this.L = b.scale * s.size; this.C = C0 * Math.sqrt(G * this.L);
    this.tan = Math.tan(clamp(s.angle, 12, 75) * Math.PI / 180);
    this.ia = this.atlas.index[b.sec[0]]; this.ib = this.atlas.index[b.sec[1]];
    this.tda = this.atlas.sections[this.ia].td; this.tdb = this.atlas.sections[this.ib].td;
    this.kinds = KINDS[key].kinds; if (s.kind && !this.kinds.some(k => k.key === s.kind)) throw new Error(`unknown kind ${s.kind} at ${key}`); this.shares = shares(key, s.swell, s.size, s.sets); this.lean = Math.min(1, this.shares[0] / Math.max(1e-9, Math.abs(this.kinds.reduce((a, k, n) => a + this.shares[n] * (k.set || 0), 0)))); this.cache = new Map(); this.drawn = new Map(); this.long = undefined;
    const on = this.kinds.filter((k, i) => s.kind ? k.key === s.kind : this.shares[i] > 0); this.sizes = on.flatMap(k => k.size || [1, 1]);
    this.lineup = makeLineup(b, key, s, this.L);
    // The ride of the main kind, seconds; how far from the middle any wave reaches; and how many waves behind the newest one can still be standing somewhere on the reef.
    const span = on.flatMap(k => [0, 1].map(q => ({ ...this.shape(k, s.size * (k.size || [1])[0] * (1 - s.sets * b.setDepth), n => n === 21 ? 1 : q), L: this.L * (k.size || [1, 1])[1], share: s.kind ? 1 : this.shares[this.kinds.indexOf(k)] }))), end = (w: typeof span[number]) => this.ride(w, w.reach + b.channel) + Math.max(0, w.dx) / this.C; this.rideTime = this.breakSeconds({ ...this.shape(this.kinds[0], 1, () => 0.5), tu: Math.sqrt(this.L / G), td: this.tda });
    this.span = Math.max(...span.map(w => Math.abs(w.at) + w.reach)); Object.assign(this, this.bounds()); this.setSurge(span);
    const S = this.surge, stand = S.on ? (w: { L: number }) => S.hold * Math.sqrt(w.L * 1.2 / G) + S.last : (w: { L: number }) => 14 * Math.sqrt(w.L * 1.2 / G); this.before = Math.max(1, Math.ceil(Math.max(...span.map(w => end(w) + stand(w))) / s.period));
    this.billows = b.billows && this.s.billows !== 0 && (b.made || this.s.rough !== 0) /* the canal is smooth by itself, its broken water is not */ ? { ...b.billows, size: b.billows.size * (s.billows ?? 1) } : null; this.R = makeRough(b, s); this.R.kelp = KELP[this.key!]; this.R.arms = this.R.on ? armsOf(this) : null; this.R.still = this.R.boils.length > 0 || !!this.R.arms; if (this.R.arms) { this.R.top += this.R.arms.top; this.R.side += this.R.arms.top; } this.plan = plan(this.atlas); this.runs = risingRuns(this.atlas, this.ia, this.ib); this.flow = flowOf(this.atlas, this.ia, this.ib); return this;
  }
  // The surge that a broken wave turns into. Without one: a broken wave goes on at swell speed while it fades.
  // hold: section time at which its shape stops changing. Past a line on the inner reef crests run at rate times the swell speed, whatever their size or age. In shallow water speed belongs to the
  // place, not to the wave, and so no wave can catch another. The line, x = e0 + ea or eb * d(z), is where waves of the usual kinds stop changing.
  setSurge(span: (Shape & { share: number })[]) {
    const { def: b, C } = this, S = b.surge; if (!S) { this.surge = { hold: 99, rate: 1, last: 1e9, edge: 1e4, on: 0 } as WaveField['surge']; return; }
    const hold = this.old = Math.min(this.old, S.hold), p = b.peakWidth, row = rowOf2(hold, this.tda), D = this.L * this.fetch(META, row, { m: clamp(this.s.hollow, 0, 1) }, 0);
    const far = (z: number) => { let x = -1e9; for (const w of span) if (w.share > 0.1 || w.share === Math.max(...span.map(q => q.share))) { const zr = w.dir * (z - w.at); x = Math.max(x, w.dx + reefAt(w, Math.hypot(zr, p) - p) * (zr >= 0 ? 1 : b.back) * w.tan); } return x - this.bend(z) + D; };
    const z = 0.8 * b.reach, d = Math.hypot(z, p) - p, e0 = far(0); this.surge = { ...S, hold, on: 1, rate: Math.min(1, S.speed / C), e0, ea: (far(z) - e0) / d, eb: (far(-z) - e0) / d };
  }
  bend(z: number) { const b = this.def; if (b.lead && z * b.dir > 0) { const q = (z / b.lead[1]) ** 2; return -b.lead[0] * q / Math.sqrt(1 + q * q); } return b.wrap * z * z / (1 + z * z / (WRAP * WRAP)); } // how far a crest lags behind the swell's own line, because it feels the bottom beside the reef; where that is a deep channel (lead) it runs ahead instead, and the wave curls round the end of the reef
  // Moves the crest to where the surge has it. The water in its roller already moves at about that speed, so it is not slowed.
  settle(o: Joint, z: number) { const S = this.surge; if (!S.on) return; const p = this.def.peakWidth, u = o.crest - S.e0 - (z >= 0 ? S.ea : S.eb) * (Math.sqrt(z * z + p * p) - p); if (u <= 0) return; const m = (S.rate - 1) * (u - SETTLE * (1 - Math.exp(-u / SETTLE))); o.crest += m; o.shift += m; o.slid = true; }
  // The farthest a crest now at x could have come without slowing down.
  unsettle(x: number, z: number) { const S = this.surge; if (!S.on) return x; const p = this.def.peakWidth, u = x - S.e0 - (z >= 0 ? S.ea : S.eb) * (Math.sqrt(z * z + p * p) - p); return u > 0 ? x - u + u / S.rate : x; }
  // The other way round: the least far a crest is now that would be at x without slowing down.
  // What sets one kind of wave apart, with every range drawn by r(n), 0 to 1. tan: slope of the reef line. dx, at: where it breaks, metres further in and along the reef. Bigger waves break further out.
  shape(k: Kind, size: number, r: (n: number) => number): Shape {
    const b = this.def, a = this.s.angle, q = (v: number[] | undefined, n: number, d: number) => v ? mix(v[0], v[1], r(n)) : d;
    return { kind: k.key, name: k.name, dir: b.dir * (k.dir || 1), tan: Math.tan(clamp(q(k.angle, 21, b.angle) * a / b.angle, 4, b.most || 75) * Math.PI / 180), at: b.dir * q(k.at, 22, 0), dx: q(k.out, 23, 0) - b.seaward * (size - 1) + this.air.hold * this.L, limit: q(k.limit, 24, this.old), fast: q(k.fast, 25, 1000), after: k.after || 1, reach: k.reach || b.reach, wedge: k.wedge ?? 1, hollow: q(k.hollow, 26, 0) + this.air.hollow };
  }
  // The kind of wave i. A kind with set = 1 or -1 comes more often among the big or small waves of a set, by as much as it comes less often among the others (lean: less so when the main kind has no share left to give).
  pick(i: number, e: number): Kind {
    const { kinds: K, s } = this; if (s.kind) return K.find(k => k.key === s.kind)!; let u = hash(i, s.seed + 60); // with seed 1 the first waves shown, 2 to 4, are of the main kind
    for (let n = K.length - 1; n; n--) if ((u -= this.shares[n] * (1 + (K[n].set || 0) * this.lean * e)) < 0) return K[n]; return K[0];
  }
  // Wave i of the swell, as everything else sees it. Chance alone may send nothing worth riding for ten minutes when set variation and period are both high. So where a run of poor waves is longer than s.lull, a clean wave of
  // the main kind takes the place of every wave that would make it so. It depends on the waves chance has drawn, never on what was asked before, and no other wave changes. No count of real lulls is behind the three minutes: it is for the visitor.
  wave(i: number) {
    let w = this.cache.get(i); if (w) return w; const { s } = this, every = s.lull > 0 && !s.kind ? Math.max(1, Math.floor(s.lull / s.period - Math.abs(s.sets) * this.def.jitter)) : 0;
    w = this.draw(i); if (every && !this.worth(w)) { let n = 1; while (n < 40 * every && !this.worth(this.draw(i - n))) n++; if ((n < 40 * every ? n : i) % every === 0) w = this.draw(i, true); }
    if (this.cache.size > 512) this.cache.clear(); this.cache.set(i, w); return w;
  }
  // Worth riding: it throws a lip, has at least 0.6 of the size asked for, and its lip runs along the reef for 3 seconds or more (assumed).
  worth(w: Wave) { return w.limit >= 2 && w.L >= 0.6 * this.L && this.breakSeconds(w) - w.td * w.tu >= 3; }
  // Whether chance would bring waits longer than s.lull now and then on this swell: more than once in 1000 waves, by the share of poor ones among 200. A wave takes the view for a period, or a ride and the 5 s after it, whichever is longer. Not on the usual sliders.
  get lulls() { if (this.long === undefined) { let n = 0; for (let i = 0; i < 200; i++) n += +!this.worth(this.draw(i)); this.long = this.s.lull > 0 && !this.s.kind && (n / 200) ** (this.s.lull / Math.max(this.s.period, this.rideTime + 5)) > 1e-3; } return this.long; }
  // Swell schedule: wave i breaks at the peak at T. Without its kind's dx it would have been there at due. Sets rise and fall in size. fair: a wave that ends a lull, of the main kind and 0.65 to 0.85 of the size asked for, or more if the set has it so, from the half of its kind that runs slower along the reef.
  draw(i: number, fair = false) {
    let w = fair ? undefined : this.drawn.get(i); if (w) return w;
    const { def: b, s } = this, n = b.setSize, ph = ((i % n) + n) % n, envAt = (p: number) => Math.sin(Math.PI * (p + 0.7) / (n + 0.4)), env = envAt(ph), all = Array.from({ length: n }, (_, p) => envAt(p)), mean = all.reduce((a, c) => a + c, 0) / n;
    const k = fair ? this.kinds[0] : this.pick(i, (env - mean) / Math.max(...all.map(e => Math.abs(e - mean)), 1e-9)), r = (p: number) => 0.5 + Math.min(1, Math.abs(s.sets)) * (fair ? 0.5 * hash(i, s.seed + p) : hash(i, s.seed + p) - 0.5), L = Math.max(fair ? this.L * (0.65 + 0.2 * hash(i, s.seed + 40)) : 0, this.L * (k.size ? mix(k.size[0], k.size[1], r(27)) : 1) * (1 - s.sets * b.setDepth * (1 - env) + s.sets * b.jitter * 0.5 * (hash(i, s.seed) - 0.5)));
    const kind = this.shape(k, L / b.scale, r), m = Math.round(clamp(s.hollow + kind.hollow + 0.5 * s.sets * (hash(i, s.seed + 9) - 0.5), 0, 1) * 48) / 48; // steps, so the renderer can keep a blended copy per wave
    const due = i * s.period + s.sets * b.jitter * s.period * (hash(i, s.seed + 3) - 0.5); const zp = kind.at + s.sets * b.peakWidth * 1.3 * (hash(i, s.seed + 5) - 0.5); if (b.beach) kind.reach = this.ashore({ ...kind, L, zp }); if (b.onward) this.pastReef(kind, L, zp); w = { i, ...kind, due, T: due + kind.dx / this.C, L, tu: Math.sqrt(L / G), zp, m, seed: 6.283 * hash(i, s.seed + 7), td: mix(this.tda, this.tdb, m), shelf: null, at: NOWHERE } as Wave; w.lump = lumpsOf(this.lineup, b, s.seed, w, i); w.fair = fair; w.shelf = shelfOf(this.R, b, s, w, z => { const o = this.clock(w!, z, 0); return o.xr - o.lump; }); if (w.shelf) w.shelf.l0 += this.clock(w, w.shelf.z0, 0).lump; w.at = NOWHERE; // what it is does not tell where it was last asked for
    if (!fair) { if (this.drawn.size > 2048) this.drawn.clear(); this.drawn.set(i, w); } return w;
  }
  // Waves that can matter at time t, shoreward first.
  active(t: number, before = 3, after = 5) {
    const n = Math.floor(t / this.s.period), out: Wave[] = []; for (let i = n - before; i <= n + after; i++) out.push(this.wave(i)); return out;
  }
  // How far a crest can be from C (t - due) - wrap z^2 over every wave and moment of this swell. Crests ride at C until the section starts and then fall behind it.
  // lag is the least value. old is the latest section time at which no wave can be caught by the one behind it: 14 on ordinary swells, less when giant waves come close together. There whitewater rides on unchanged while it fades.
  bounds() {
    const { def: b, s, L, C } = this, spread = Math.abs(s.sets) * b.jitter * 0.25, D = this.atlas.data, X = (r: number, f: (...v: number[]) => number) => { const [a, b] = [this.ia, this.ib].map(i => D[(i * this.atlas.stride) + (r * WIDTH + META) * CH]); return f(...BLEND.map(m => mix(a, b, m))); }, dip = Array.from({ length: b.setSize }, (_, k) => 1 - s.sets * b.setDepth * (1 - Math.sin(Math.PI * (k + 0.7) / (b.setSize + 0.4))));
    const s0 = Math.sqrt(L * Math.min(...this.sizes) * Math.max(0, Math.min(...dip) - spread)), s1 = Math.sqrt(L * Math.max(...this.sizes) * (Math.max(...dip) + spread)), k = C / Math.sqrt(G), td = Math.max(this.tda, this.tdb), wave = (q: number, te: number, x: number) => q * (q * x - k * te), low = (te: number, x: number) => wave(x > 0 ? clamp(k * te / (2 * x), s0, s1) : s1, te, x);
    let high = -1e9; const least: number[] = []; for (let r = 0; r < ROWS - 1; r++) { const x = Math.max(X(r, Math.max), X(r + 1, Math.max)); high = Math.max(high, wave(s0, tauOf(r, td), x), wave(s1, tauOf(r, td), x)); least.push(low(tauOf(r + 1, td), Math.min(X(r, Math.min), X(r + 1, Math.min)))); }
    high = Math.max(high, T_PRE * k * s1 + s1 * s1 * X(0, Math.max), T_PRE * k * s0 + s0 * s0 * X(0, Math.max));
    const room = C * s.period * (1 - Math.abs(s.sets) * b.jitter) - high - 0.5 * L; let m = 1e9, r = 0; for (; r < ROWS - 1 && (tauOf(r + 1, td) < td + 2 || room + least[r] > 0); r++) m = Math.min(m, least[r]);
    return { lag: Math.min(m, low(-T_PRE, X(0, Math.min))), old: Math.min(T_POST, tauOf(r, td)) };
  }
  // The waterline of a break with a beach within reach (beach in src/breaks.js): straight on one side, turning by beach[2] around z = 30.
  shoreX(z: number) { const [x, k, turn] = this.def.beach!, u = z - SHORE; return x + k * z + turn * 0.5 * (u + Math.sqrt(u * u + SHORE * SHORE)); }
  // How far along the reef a wave of this shape still finds water to break in. Its reef line runs in toward the beach, so it ends where the lip would be thrown closer than THIN to the waterline: over about 1.5 m of water at Pipeline for a wave of usual size.
  ashore(w: Run & Pick<Shape, 'dir' | 'reach' | 'dx'> & { L: number; zp: number }) { const p = this.def.peakWidth; let d = 0; for (; d < w.reach; d += 2) { const z = w.zp + w.dir * d; if (w.dx + reefAt(w, Math.hypot(d, p) - p) * w.tan - this.bend(z) + 0.63 * w.L > this.shoreX(z) - THIN) break; } return Math.min(w.reach, Math.max(LEAST, d)); }
  // A break with onward, past the end of its reef: there is no edge of a reef there for the line to follow, only sand, and the wave breaks at the beach. A steep line drawn on would run up the beach, and the wave with it, unbroken (the small ones at Waimea Bay, 65 degrees, from 260 m along). So past the reef it runs flat enough to stay seaward of the beach as far as FAR_OFF from the peak. On the reef nothing changes.
  pastReef(w: Run & Pick<Shape, 'dir' | 'reach' | 'dx'>, L: number, zp: number) { const d = FAR_OFF - w.reach, z = zp + w.dir * FAR_OFF, own = Math.min(w.after, 1), room = this.shoreX(z) - CLEAR - 2 * L - w.dx + this.bend(z) - reefAt(w, w.reach) * w.tan, least = Math.max(0.05, room / (d * w.tan)); if (own > least && w.fast >= w.reach) { w.fast = w.reach; w.after = least; } }
  // Where a crest that would be at x, if it had kept its speed, stands over the shallows, and the way back: settle() for a place alone. Two steps toward the answer leave less than 2 m.
  slowed(x: number, z: number) { const S = this.surge, u = this.beyond(x, z); return S.on && u > 0 ? x + (S.rate - 1) * (u - SETTLE * (1 - Math.exp(-u / SETTLE))) : x; }
  unslowed(x: number, z: number) { const S = this.surge, u = this.beyond(x, z); if (!S.on || u <= 0) return x; const f = (v: number) => (u - (1 - S.rate) * SETTLE * (1 - Math.exp(-v / SETTLE))) / S.rate; return x - u + f(f(u / S.rate)); }
  beyond(x: number, z: number) { const S = this.surge, p = this.def.peakWidth; return x - S.e0 - (z >= 0 ? S.ea : S.eb) * (Math.sqrt(z * z + p * p) - p); }
  // Break clock at alongshore position z: everything that does not depend on the column.
  clock(w: Wave, z: number, t: number, o = {} as Joint) { this.moment(w, z, t, o); return this.build(w, z, t, o); }
  // What depends on z alone, for placed() to keep: asked for at one z several times in a row, and at the same few hundred again in the next frame.
  locate(w: Wave, z: number): Place {
    const b = this.def, K = w.at;
    const zr = w.dir * (z - w.zp), pw = b.peakWidth, d = Math.sqrt(zr * zr + pw * pw) - pw, side = zr >= 0 ? 1 : b.back; lumps(this.lineup, w, z, state); K.e = state.e; K.m = state.m; K.q = state.q; K.h = state.h; K.along = d * side; K.xr = reefAt(w, d) * side * w.tan + K.e; // a slice that breaks later does so further in, so the crest stays in line
    K.zero = K.xr + w.dx - this.bend(z); // the bend of the crest belongs to the reef, not to the wave, so waves that peak in different places cannot cross
    const past = zr >= 0 ? zr : -zr * farSide(b.back); K.open = smooth(w.reach - b.channel, w.reach + b.channel, past - (b.trail ? TRAIL.ON : 0)); K.root = b.trail ? 0 : Math.sqrt(K.open);
    K.late = b.trail ? trailing(b, w, past) : 0; K.small = (1 - 0.45 * smooth(w.reach - b.channel, w.reach + b.channel, past)) * (b.trail ? 1 - TRAIL.LESS * smooth(w.reach + b.channel, w.reach + b.channel + TRAIL.OVER, past) : 1); K.wedge = b.wedge ? 1 + b.wedge * w.wedge * (Math.exp(-(((b.feathers ? zr : Math.min(zr, 0)) / b.wedgeWidth!) ** 2)) - 1) : 1; K.fall = b.fall && w.limit >= 2 ? b.fall * (1 / Math.sqrt(clamp(K.wedge * K.small * K.h, FALL.LEAST, FALL.MOST)) - 1) : 0;
    return K;
  }
  // Its first half: when this slice is and where it stands. Enough for whoever wants no more than the crest or the clock itself.
  moment(w: Wave, z: number, t: number, o = {} as Joint) {
    const b = this.def, K = w.at.z === z ? w.at : placed(w, z) || this.locate(w, z);
    const { along, open } = K, even = (t - w.T - K.xr / this.C) / w.tu, ahead = o.ahead = plunge(even - K.late, K.fall, w.td), tau = even + ahead; o.quick = K.fall ? quick(even - K.late, K.fall, w.td) : 0; let cap = w.limit < 2 ? mix(mix(w.limit, -1.5, smooth(w.limit + 0.8, w.limit + 4, tau)), -1.5, K.root) : passing(mix(w.limit, -1.5, K.root), Math.min(w.td + PASS.TO, w.limit), tau); // a wave that only caps leans back again
    if (b.onward && open > WHOLE[0]) cap = letGo(cap, w.limit, smooth(...WHOLE, open) * freed(tau - REST - (this.unslowed(this.shoreX(z) - NEAR - b.onward * w.L / b.scale, z) - K.zero - w.L * stands(REST)) / (this.C * w.tu)));
    const te = softmin(tau - K.late, cap, 0.35), late = (tau - softmin(tau, this.surge.hold, 0.35)) * w.tu; // late: seconds as a surge
    const gap = K.q / (this.C * w.tu), lag = o.lag = gap ? softmin(even - K.late + gap + plunge(even - K.late + gap, K.fall, w.td), cap, 0.35) - te : 0; o.away = this.C * w.tu * (Math.min(te + lag + T_PRE, 0) - Math.min(te + T_PRE, 0) - lag); // crestX() adds how far the crest differs
    o.lump = K.e; o.m = K.m;
    o.pace = undefined; o.slid = false; // see pace.js
    o.tau = tau; o.te = te; o.open = open; o.along = along; o.xr = K.zero; o.cap = cap; o.late = late; o.shift = this.C * w.tu * (Math.min(te + T_PRE, 0) + (even - te)); return o;
  }
  // When this slice breaks (tau) and how far past the end of the reef it is (open), and no more: for spray and mist, which ask along a whole wave.
  place(w: Wave, z: number) { return w.at.z === z ? w.at : placed(w, z) || this.locate(w, z); } // what of it stays: xr and open. The next place may take its room, so copy them
  when(w: Wave, z: number, t: number, o = {} as Joint) { const K = this.place(w, z); const u = (t - w.T - K.xr / this.C) / w.tu; o.tau = u + plunge(u - K.late, K.fall, w.td); o.open = K.open; return o; }
  // Its second half: how high the slice stands and how fast its water goes. o: what moment() made of the same w, z and t.
  build(w: Wave, z: number, t: number, o: Joint) {
    const b = this.def, K = w.at.z === z ? w.at : placed(w, z) || this.locate(w, z), { tau, te, lag, cap, late, open } = o, { wedge } = K;
    this.life(w, tau, open, late, z, o); if (b.beach) { const e = this.shoreX(z) - EARLY * (b.onward ? 1 - smooth(...WHOLE, open) : 1) * smooth(0.1, 0.8, tau - te) * smooth(-1.2, 0, te), g = b.onward ? smooth(...WHOLE, open) : 0, X = mix(o.xr + w.L * Math.min(1.05 * tau, 0.66 + 0.745 * tau), g ? this.slowed(o.xr + this.C * w.tu * (tau - te) + w.L * stands(te), z) : 0, g), J = b.jetty; let f = 1 - smooth(e - mix(18, 45, smooth(1.5, 4, tau) * (1 - g)), e + 8, X); if (J) { const s = J[0] + J[1] * X; f *= 1 - smooth(s - 8, s + 6, z) * (1 - J[2] * (1 - smooth(-1.2, 0, te))); } o.life *= f; o.push *= f; } // where the crest is, to about 0.2 L
    o.rise = rise(b.ledge || FLAT, tau); o.life *= o.rise; o.push *= o.rise; // see src/slab.js
    const tall = wedge * K.small * (b.ledge ? 1 : mix(0.62, 1, smooth(-13, -6, tau))) * K.h * wall(this.lineup, w, z, te + lag, t - w.T); o.amp = tall * o.life;
    // thin: how much slower the water moves than in the solved section. In a wave that has not broken the water moves in proportion to its height, so where that is lower, beside the break and far out, the water is slower. Where it breaks the crest moves at C whatever its height.
    o.thin = mix(tall, 1, smooth(-5, 0, te) * smooth(-1.5, 2, cap));
    // sway: the same for how far the water, and the foam with it, has moved from its place. Near the solved crest water runs almost at C and is squeezed to a fifth of its length; slower water far less. The cube fits best: foam then goes with the water.
    o.sway = o.thin ** 3; o.heave = te + lag > w.td + 0.1 && te + lag < w.td + 9;
    return o;
  }
  // life: share of its height a wave still has. A broken section dies sooner off the end of the reef; over a shallow bottom it lives on as a surge that shrinks as it runs.
  // push: the same for its speed. The water gets shallower with the surge, so speed falls only with the root of height.
  life(w: Wave, tau: number, open: number, late: number, z: number, o: Joint) {
    const S = this.surge, on = this.def.onward, a = Math.max(on ? smooth(...BESIDE, open) : 0, 1 - smooth(mix(10, 6, open), mix(14, 9, open), tau)); o.life = o.push = a; if (!S.on || w.limit < 2) return; // a wave that only capped leaves no surge
    const p = mix(Math.pow(Math.max(0, 1 - late / S.last), 0.6), 1, on ? smooth(...WHOLE, open) : 0), keep = a + (1 - a) * (1 - smooth(S.edge, S.edge + 70, z)) * (1 - smooth(0.02, 0.4, open)), n = on ? gapped(open, tau) : 1; o.push = keep * p * Math.sqrt(n); o.life = keep * p * p * n;
  }
  // How far the wind chop moves with the water: 1 inside a wave's strip, 0 at the joints with its neighbours, where both must agree on it, and 0 once the wave is gone.
  fade(j: Joint, x: number) { return j.life / j.rise * smooth(0, 0.8 * (j.crest - j.rear), x - j.rear) * smooth(0, 0.8 * (j.front - j.crest), j.front - x); }
  // Alongshore position where the break clock would read tau on the down-the-line side if the reef line had no lumps: the middle of the edge's surges and stalls. src/edge.js has the edge itself.
  peelZ(w: Wave, t: number, tau: number, { min = 0, max = w.reach }: { min?: number; max?: number } = {}) {
    const p = this.def.peakWidth, at = (tau: number) => { const y = this.C * (t - w.T - tau * w.tu) / w.tan, d = p + (y > 0 ? Math.max(0, reefInverse(w, y)) : 0); return Math.sqrt(d * d - p * p); }; let zr = at(tau);
    if (this.def.fall && w.limit >= 2) for (let n = 0; n < 5; n++) zr = at(tau - sooner(tau, this.fallAt(w, clamp(zr, 0, w.reach)), w.td)); // where the lip falls faster it is down sooner, further along
    return w.zp + w.dir * clamp(zr, min, max);
  }
  ride(w: Run, zr: number) { const p = this.def.peakWidth; return reefAt(w, Math.hypot(zr, p) - p) * w.tan / this.C; } // seconds the break takes to run zr metres from the peak
  breakSeconds(w: Run & Pick<Shape, 'reach' | 'limit' | 'wedge'> & { td: number; tu: number }) { return this.ride(w, w.reach * 0.86) + (w.td - (this.def.fall && w.limit >= 2 ? sooner(w.td, this.fallAt(w, w.reach * 0.86), w.td) : 0)) * w.tu; }
  fallAt(w: Pick<Shape, 'reach' | 'wedge'>, zr: number) { const b = this.def, h = (b.wedge ? 1 + b.wedge * w.wedge * (Math.exp(-((zr / b.wedgeWidth!) ** 2)) - 1) : 1) * (1 - 0.45 * smooth(w.reach - b.channel, w.reach + b.channel, zr)); return b.fall! * (1 / Math.sqrt(clamp(h, FALL.LEAST, FALL.MOST)) - 1); } // plunge()'s r, zr metres down the line, without the lumps
  get peelSpeed() { return this.C / this.tan; } // of a usual wave
  // Speed along the reef of a tube that keeps its shape. Where the reef line falls all at once nothing travels: the air is shut in.
  tubeSpeed(w: Wave, along: number) { const d = Math.abs(along), s = d - w.fast, a = w.tan * (1 + (w.after - 1) * 0.5 * (1 + s / Math.sqrt(s * s + BEND * BEND))); return this.C * a / Math.max(a, 0.4) ** 2 * along / (d + this.def.peakWidth); }
  fetch(col: number, row: number, w: { m: number }, c: number) { // one channel, blended in time and between the two sections. w: whatever has the blend as .m, a slice from clock() or a wave
    const D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, a = (r0 * WIDTH + col) * CH + c, b = a + WIDTH * CH, A = this.ia * S, B = this.ib * S;
    return mix(mix(D[A + a], D[A + b], f), mix(D[B + a], D[B + b], f), w.m);
  }
  // For the crest alone: crest, te, shift, away and m, and nothing of its height.
  crestAt(w: Wave, z: number, t: number, o = {} as Joint) { this.moment(w, z, t, o); o.row = rowOf2(o.te, w.td); const x = this.fetch(META, o.row, o, 0); o.crest = o.xr + o.shift + w.L * x; if (o.lag) o.away += w.L * (this.fetch(META, rowOf2(o.te + o.lag, w.td), o, 0) - x); this.settle(o, z); return o.crest; }
  crestX(w: Wave, z: number, t: number, o = {} as Joint) { this.crestAt(w, z, t, o); this.build(w, z, t, o); billowing(this, w, o); return o.crest; }
  stand(w: Wave, z: number, t: number, o: Joint) { this.crestAt(w, z, t, o); return this.build(w, z, t, o); } // crestX() without the lumps
  joints(w: Wave, z: number, t: number, o = {} as Joint) { // strip limits shared with the neighbouring waves
    this.crestX(w, z, t, o); const c = o.crest; o.prev = this.crestAt(this.wave(w.i - 1), z, t, beside1); o.next = this.crestAt(this.wave(w.i + 1), z, t, beside1);
    o.front = 0.5 * (c + o.prev); o.rear = 0.5 * (c + o.next); return o;
  }
  chop(x: number, z: number, t: number, k = 1, o: Bump | null = null, v = 0, r = k) { return this.R.on ? sea(this.R, x, z, t, k, o, v, r) : 0; } // k times the height of the wind sea at (x, z), metres; o collects slopes, speeds and ripples
  waves(x: number, label: number, z: number, t: number, f: number, o: Bump | null, v = 0) { const r = riding(f); return (f > 0 ? this.chop(label, z, t, f, o, v, r) : 0) + (f < 1 ? this.chop(x, z, t, 1 - f, o, 0, 1 - r) : 0); } // it rides with the water on a wave, and stands on x between waves
  ragged(w: Wave, j: Joint, z: number) { return ragged(this.lineup, w, z, j.te); }
  slice(w: Wave, j: Joint, z: number, t: number, rag: number) { const n = slices[turn]; if (n.w === w && n.z === z && n.t === t && n.rag === rag) { n.j = j; return n; } for (const s of slices) if (s.w === w && s.z === z && s.t === t && s.rag === rag) { s.j = j; return s; } /* j: the same numbers, but the one it was made with may hold another place by now */ const s = slices[turn = turn + 1 & 7]; s.w = w; s.j = j; s.z = z; s.t = t; s.rag = rag; s.id = ++stamp; s.xm = this.fetch(META, j.row, j, 0); return s; }
  // The smooth section at column c: x, y and label.
  smooth(s: Slice, c: number) {
    if (s.had[c] === s.id) return; s.had[c] = s.id; const { w, j } = s, r1 = RAG[c] * s.rag, r2 = FAR[c] * j.lag, row = r1 || r2 ? rowOf2(j.te + r1 + r2, w.td) : j.row, L = w.L, D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, at = (r0 * WIDTH + c) * CH, a = this.ia * S + at, b = this.ib * S + at, m = j.m;
    let x = j.xr + j.shift + FAR[c] * j.away + L * (s.xm + blend(D, a, b, f, m)); if (c < 30) x = Math.max(x, j.rear); else if (c > LM.cave) x = Math.min(x, j.front);
    s.row[c] = row; s.x[c] = x; s.y[c] = L * j.amp * blend(D, a + 1, b + 1, f, m) * smooth(0, 0.9 * L, x - j.rear) * smooth(0, 0.9 * L, j.front - x); s.l[c] = x + L * j.sway * blend(D, a + 4, b + 4, f, m);
  }
  // How the smooth section lies at column c: its direction tx ty, how much the water is squeezed there (q), and how much of the bumps it takes (f).
  lie(s: Slice, c: number) {
    if (s.lay[c] === s.id) return; s.lay[c] = s.id; const k = span(c), a = Math.max(0, c - k), b = Math.min(COLS - 1, c + k), { j } = s; this.smooth(s, a); this.smooth(s, c); this.smooth(s, b);
    const ex = s.x[b] - s.x[a], ey = s.y[b] - s.y[a], l = Math.sqrt(ex * ex + ey * ey), f = this.fade(j, s.x[c]), ok = spread(l, f);
    s.tx[c] = ok ? mix(1, ex / l, ok) : 1; s.ty[c] = ok ? ok * ey / l : 0; s.f[c] = f; s.q[c] = ok ? mix(1, clamp(Math.abs(s.l[b] - s.l[a]) / l, 0.25, squeeze(j.thin)), ok * ends(c)) : 1;
  }
  // The same column with the chop and steps on it: moved along the normal of the section, straight up at the joints.
  // On top of that the relief (src/relief.js), straight up; r keeps its height, B the height below it. lean: without it.
  bumpy(s: Slice, c: number, lean = false) {
    if (s.got[c] === s.id) { if (!lean && s.rid[c] !== s.id) this.relief(s, c); return; } s.got[c] = s.id; this.lie(s, c);
    const { w, j, z, t } = s, R = this.R, x = s.x[c], tx = s.tx[c], ty = s.ty[c], f = s.f[c], q = s.q[c]; let h = 0; gain.g = gain.b = gain.k = 0; if (R.on) { gains(R, x, z, c, j.te, w.td, q, tx, f, gain); if (gain.k > 0) { h = gain.g * this.waves(x, s.l[c], z, t, f, null, levelOf(mix(1, q, f))); if (w.shelf) h += gain.k * lower(gain.q, tx, ty, f) * shelf(w.shelf, s.l[c], z, j.te, w.td, 0); if (R.still) h += gain.k * boil(R, x, z, t); } }
    h += s.m[c] = f * billow(this, w, j, c, x, s.y[c], z, t); s.g[c] = gain.g; s.b[c] = gain.b; s.k[c] = gain.k; s.X[c] = x - (c && c < COLS - 1 ? h * ty * f : 0); s.Y[c] = s.y[c] + h * tx; s.B[c] = s.Y[c]; s.r[c] = 0; s.rid[c] = 0; if (!lean) this.relief(s, c);
  }
  relief(s: Slice, c: number) { s.rid[c] = s.id; const Q = this.R.relief; if (Q.H && rises(Q, c, s.j.te, s.w.td, mix(1, s.q[c], s.f[c]), s.tx[c], s.f[c], knoll).w + knoll.r > 0) s.Y[c] += s.r[c] = relief(Q, s.l[c], s.z, s.t, knoll); }
  // Surface point for column col (0..COLS-1) of wave w, as the mesh is drawn: chop and steps, but not the ripples. j is from joints().
  point(w: Wave, j: Joint, col: number, z: number, t: number, o = {} as Point, rag = this.ragged(w, j, z), lean = false) {
    // Near the joints the wave is faded out. The fade runs along with the waves, at C, and the water has to rise and fall with it.
    const s = this.slice(w, j, z, t, rag); this.bumpy(s, col, lean); const row = s.row[col], sp = Math.sqrt(G * w.L), D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, at = (r0 * WIDTH + col) * CH, a = this.ia * S + at, b = this.ib * S + at, x = s.x[col], E = 0.9 * w.L, ta = smooth(0, E, x - j.rear), tb = smooth(0, E, j.front - x), taper = ta * tb, lift = taper < 1 ? w.L * j.amp * blend(D, a + 1, b + 1, f, j.m) * (tb * steep(x - j.rear, E) - ta * steep(j.front - x, E)) : 0;
    o.label = s.l[col]; o.x = s.X[col]; o.y = s.Y[col]; o.row = row; o.k = taper * j.push * j.thin; o.u = sp * o.k * blend(D, a + 2, b + 2, f, j.m); o.v = sp * taper * j.push * (j.life > 0 ? j.amp / j.life : 1) * blend(D, a + 3, b + 3, f, j.m) + lift * (o.u - this.C); o.col = col; o.gu = o.gv = 0; const p = pace(this, w, j, z, t); if (p) { const n = sp * taper * lack(this, w, j, p, row, col, s.tx[col], s.ty[col], blend(D, a + 2, b + 2, f, j.m), blend(D, a + 1, b + 1, f, j.m)); o.u -= n * s.ty[col]; o.v += n * s.tx[col]; if (p.a && j.life > 1e-4) { const m = sp * taper * p.a * blend(D, a + 1, b + 1, f, j.m) * s.tx[col]; o.gu = -m * s.ty[col]; o.gv = m * s.tx[col]; } /* the share of it for a wave that grows or sinks, see water() */ if (j.quick) { const k = sp * taper * faster(this, w, j, col, s.tx[col], s.ty[col], blend(D, a + 2, b + 2, f, j.m), blend(D, a + 3, b + 3, f, j.m)); o.u += k * s.tx[col]; o.v += k * s.ty[col]; } }
    if (FAR[col] > 0 && FAR[col] < 1) { const n = between(this, w, j, FAR, row, col, blend(D, a + 2, b + 2, f, j.m), blend(D, a + 3, b + 3, f, j.m), p); o.u += sp * taper * n.x; o.v += sp * taper * n.y; } return o;
  }
  // Where that point is, and nothing of its water.
  spot(w: Wave, j: Joint, col: number, z: number, t: number, o: { x: number; y: number }, rag: number) { const s = this.slice(w, j, z, t, rag); this.bumpy(s, col); o.x = s.X[col]; o.y = s.Y[col]; return o; }
  // How the reef's zero (in x) and the break clock change along z. Measured from crestX(), so it follows any change made there.
  // k: the sections run along x, but the water moves across the crest line, which slants by s metres in x per metre of z. A slice longer by sqrt(1 + s^2) than the true cross-section
  // must carry 1 / (1 + s^2) of its speed along x, and -s times that along z. Then water still moves with the surface, and no volume is lost, in three dimensions.
  slant(w: Wave, z: number, t: number) {
    if (lean.w === w && lean.z === z && lean.t === t && lean.R === this.R) return tilt; lean.w = w; lean.z = z; lean.t = t; lean.R = this.R; // a row of points along x asks for one slice again and again
    if (this.R.on) this.stand(w, z, t + 0.02, jc); this.stand(w, z - 0.05, t, ja); this.stand(w, z + 0.05, t, jb); tilt.x = (jb.xr + jb.shift - ja.xr - ja.shift) * 10; tilt.a = (jb.amp - ja.amp) * 10; tilt.lag = (jb.lag - ja.lag) * 10; tilt.away = (jb.away - ja.away) * 10; tilt.m = (jb.m - ja.m) * 10; tilt.t = ja.te > -T_PRE ? (jb.te - ja.te) * 10 : 0; const m = 0.5 * (ja.m + jb.m), te = 0.5 * (ja.te + jb.te), amp = 0.5 * (ja.amp + jb.amp); if (this.R.on) { const s = 0.5 * (ja.shift + jb.shift); tilt.s = (jc.shift - s) * 50; tilt.e = (jc.te - te) * 50; tilt.y = (ja.amp - amp) * 50; tilt.p = (jc.sway - 0.5 * (ja.sway + jb.sway)) * 50; } tilt.q = (jb.sway - ja.sway) * 10;
    const D = 0.6 * w.L; this.crestAt(w, z - D, t, ja); this.crestAt(w, z + D, t, jb); tilt.fx = (jb.xr + jb.shift - ja.xr - ja.shift) / (2 * D); tilt.ft = ja.te > -T_PRE || jb.te > -T_PRE ? (jb.te - ja.te) / (2 * D) : 0; // over 1.2 L: water has no time to go round lumps shorter than the wave is tall
    const row = rowOf2(te, w.td), r = Math.floor(row), f = row - r, C = this.flow.C, a = this.ia * ROWS + r, b = this.ib * ROWS + r, s = tilt.fx + w.L * tilt.ft * mix(mix(C[a], C[a + 1], f), mix(C[b], C[b + 1], f), m); tilt.k = 1 / (1 + s * s); return tilt;
  }
  // Speed along the wave and turbulence of surface water between columns c and c + 1 of the points a and b. m: the blend of the slice.
  extras(w: Wave, m: number, a: Point, b: Point, g: number, u: number, h: Hit) { const T = this.flow.T, at = (p: Point, i: number) => { const r = Math.floor(p.row), q = p.row - r, A = ((this.ia * ROWS + r) * COLS + p.col) * 2 + i, B = ((this.ib * ROWS + r) * COLS + p.col) * 2 + i, n = COLS * 2; return p.k * mix(mix(T[A], T[A + n], q), mix(T[B], T[B + n], q), m); }, sp = Math.sqrt(G * w.L);
    h.w = tilt.k * (w.L * sp * tilt.ft * mix(at(a, 0), at(b, 0), g) - tilt.fx * u); h.u = tilt.k * u; h.turbulence = a.row > ROW_T || b.row > ROW_T ? sp * mix(at(a, 1), at(b, 1), g) : 0; }
  crestSlot(i: number, z: number, t: number) { const w = this.wave(i), s = slots[i & 7]; if (s.w !== w || s.z !== z || s.t !== t) { this.crestAt(w, z, t, s.j); s.w = w; s.z = z; s.t = t; s.whole = false; } return s; } // the wave that is asked for is finished in strip(), its neighbours are not
  // The strip that covers x is the first wave, from the oldest that can still stand, whose rear joint is not shoreward of x.
  // No crest can lag further than this.lag, so every wave before the start chosen here is known to end shoreward of x.
  strip(x: number, z: number, t: number) {
    const P = this.s.period, b = this.def, n = Math.floor(t / P), lo = n - this.before - 1, hi = n + 90;
    const k = Math.ceil((t - (this.unsettle(x, z) + this.bend(z) - this.lag) / this.C) / P - Math.abs(this.s.sets * b.jitter) / 2 - 0.5 - 1e-6); let i = k > lo ? Math.min(k, hi) + 0 : lo; // + 0: ceil gives -0, which would become a wave number
    // A surge is slower than the wave behind it, so a joint between the two lies further out than midway between where they would be without slowing. Step back for as long as the wave before may reach x.
    if (this.surge.on && i > lo) { const J = Math.abs(this.s.sets * b.jitter) / 2, far = this.lag - this.bend(z), at = (n: number) => this.slowed(this.C * (t - (n + J) * P) + far, z); for (let c = at(i); i > lo; i--) { const d = at(i - 1); if (0.5 * (c + d) > x + 1e-6) break; c = d; } }
    for (let p = this.crestSlot(i - 1, z, t), s = this.crestSlot(i, z, t); ; i++) {
      const q = this.crestSlot(i + 1, z, t), j = s.j; j.prev = p.j.crest; j.next = q.j.crest; j.front = 0.5 * (j.crest + j.prev); j.rear = 0.5 * (j.crest + j.next);
      if (!(x < j.rear) || x > j.front || i >= hi) { if (!s.whole) { s.whole = true; this.build(s.w, z, t, j); billowing(this, s.w, j); } return s; } p = s; s = q;
    }
  }
  owner(x: number, z: number, t: number) { const s = this.strip(x, z, t); return { w: s.w, j: { ...s.j, pace: undefined } }; } // which wave strip covers x
  // Fills hits[] with every water surface at (x, z), top first, and returns how many. Tests column x positions only; the full point is built either side of a crossing.
  // some: 0 for all of every hit; 1 for all of it if there is one, else heights only; 2 for heights only (y, up, col). whole() finishes a hit of which only the height is known: a camera that asks whether a place is in the air needs no more.
  cross(x: number, z: number, t: number, some = 0) {
    if (cut.x === x && cut.z === z && cut.t === t && cut.F === this && cut.R === this.R && held()) { if (!some) for (let i = 0; i < cut.n; i++) this.whole(hits[i]); return cut.n; } // the same place again
    cut.F = null; const n = this.crossings(x, z, t, some); cut.F = this; cut.R = this.R; cut.x = x; cut.z = z; cut.t = t; return cut.n = n;
  }
  crossings(x: number, z: number, t: number, some: number) {
    const { w, j } = this.strip(x, z, t), D = this.atlas.data, S = this.atlas.stride, { r0, r1, slip } = this.plan, runs = this.runs, k = Math.floor(j.row), f = j.row - k, m = j.m, L = w.L, base = j.xr + j.shift, xm = this.fetch(META, j.row, j, 0), A = this.ia * S, B = this.ib * S, a = A + k * WIDTH * CH, b = B + k * WIDTH * CH, last = COLS - 1;
    const at = (c: number, off: number, i: number) => { const r = rowOf2(j.te + off, w.td), g = Math.floor(r), o = (g * WIDTH + c) * CH + i; return blend(D, A + o, B + o, r - g, m); }, far = (c: number) => base + FAR[c] * j.away + L * (xm + at(c, FAR[c] * j.lag, 0)); // one column on its own clock
    const x0 = Math.max(far(0), j.rear); if (x < x0) { this.flat(x, z, t, L * j.sway * at(0, j.lag, 4), hits[0], this.fade(j, x)); hits[0].part = false; return 1; }
    const rag = this.ragged(w, j, z); let roll = NaN, sl: Slice | null = null, lo = Math.min(runs[k * 2], runs[k * 2 + 2]), hi = Math.max(runs[k * 2 + 1], runs[k * 2 + 3]), n = 0;
    if (rag) { lo = Math.min(lo, r0); hi = Math.max(hi, r1); } const side = this.R.side + (w.shelf ? w.shelf.A : 0), heap = j.billow * BILLOW_MOST * L + side, near = j.billow ? heap + j.roll * Math.max(0, ROLL_TOP * j.yc + 0.1 * L) : 0; if (near) { sl = this.slice(w, j, z, t, rag); lo = Math.min(lo, BILLOW_FROM - 1); hi = last; } if (x >= j.front) { lo = 0; hi = last; } hi = Math.max(lo, hi); // near: how far lumps and chop can move a column; closer to x than that, its place with them on it decides. At or past the front joint the clamped columns count too
    for (let c = 0, to: number, p = x >= x0; c < last; c = to) { // p: column c is at or seaward of x
      let e = to = c < lo ? lo : c < hi ? c + 1 : last, q: boolean; // a whole rising run at once, single columns through the overturning part
      if (near && e >= BILLOW_FROM) { const near1 = e >= 142 ? near : e > LM.tip ? side : heap; // no lumps from the lip to the foot, and a roller only ahead of it, see billow(). the bumps go square to the section, so a column moves in x by no more than its share ty f of them; the relief goes straight up
        let X = FAR[e] ? far(e) : base + L * (xm + blend(D, a + e * CH, b + e * CH, f, m)); if (e > LM.cave && X > j.front) X = j.front; const off = Math.abs(X - x), play = (rag ? L * Math.abs(rag) * slip[e] : 0) + 1e-9; /* its place without the rag of the lip, and how far that can be wrong */ if (off > near1 + play) q = X <= x;
        else {
          const heave = near1 === side ? 0 : billowCap(j, L, e, X, play); // what the lumps can do there, and under it what the chop can: it is nothing on the inside of the lip once that throws
          if (off > side + heave + play || off > heave + play && off > heave + play + side * weight(e, j.te, w.td, 1, Math.min(this.fade(j, X - play), this.fade(j, X + play)))) q = X <= x;
          else {
            this.smooth(sl!, e); X = sl!.x[e]; const d = Math.abs(X - x); if (d <= side + heave + 1e-9) {
              this.lie(sl!, e); const k = sl!.ty[e] * sl!.f[e], chop = side * weight(e, j.te, w.td, sl!.tx[e], sl!.f[e]); if (d <= (chop + heave) * Math.abs(k) + 1e-9) { // else it cannot get past x
                let u = 1, v = 0; if (e < last) { if (roll !== roll) roll = rollAt(w, j, z, t); billowRange(this, w, j, e, X, sl!.y[e], roll); const p = X - k * (sl!.f[e] * range[0] - chop), n = X - k * (sl!.f[e] * range[1] + chop); u = Math.min(p, n) - 1e-9; v = Math.max(p, n) + 1e-9; } // it ends up between u and v
                if (x < u && u < v) X = u; else if (x > v && u < v) X = v; else { this.bumpy(sl!, e, true); X = sl!.X[e]; } } } q = X <= x; } } }
      else if (e > LM.cave && x >= j.front) q = true;
      else if (FAR[e]) q = far(e) <= x;
      else if (rag && e >= r0 && e <= r1) q = base + L * (xm + at(e, RAG[e] * rag, 0)) <= x;
      else q = base + L * (xm + blend(D, a + e * CH, b + e * CH, f, m)) <= x;
      if (q !== p) {
        for (let u = c; e - u > 1;) { const h = (u + e) >> 1; if ((FAR[h] ? far(h) : base + L * (xm + blend(D, a + h * CH, b + h * CH, f, m))) <= x === p) u = h; else e = h; }
        // The smooth section crosses x between e - 1 and e; the bumps move that by a few columns at most.
        sl ||= this.slice(w, j, z, t, rag); const X = sl.X, Y = sl.Y; this.bumpy(sl, e - 1, true); this.bumpy(sl, e, true); while (e > 1 && X[e - 1] <= x !== p) this.bumpy(sl, --e - 1, true); while (e < last && X[e] <= x === p) this.bumpy(sl, ++e, true);
        const dx = X[e] - X[e - 1], free = hits[n++]; free.e = e; free.g = dx ? (x - X[e - 1]) / dx : 0; free.up = dx > 0; free.part = true; p = q;
      }
    }
    cut.w = w; cut.j = j; cut.s = sl; cut.id = sl ? sl.id : 0; cut.at = x; cut.tilt = false; const all = !some || some === 1 && n === 1;
    for (let k = 0; k < n; k++) { const free = hits[k]; free.col = free.e - 1 + free.g; free.tau = j.te; free.td = w.td; free.wave = w.i; if (all) this.whole(free); else free.y = this.level(sl!, free.e, free.g, x);
      let i = k; for (; i > 0 && hits[i - 1].y < free.y; i--) hits[i] = hits[i - 1]; hits[i] = free; } // keep the list sorted, top first
    if (!n) { this.flat(x, z, t, L * j.sway * at(last, FAR[last] * j.lag, 4), hits[0], this.fade(j, x)); hits[0].part = false; n = 1; } return n; // carried along by the wave, as behind it
  }
  // Everything about a hit of the last cross().
  whole(h: Hit) {
    if (!h.part) return; h.part = false; const { w, s, j } = cut as { w: Wave; s: Slice; j: Joint }, { z, t, rag } = s, { e, g } = h; if (!cut.tilt) { cut.tilt = true; this.slant(w, z, t); }
    this.point(w, j, e - 1, z, t, pa, rag, true); this.point(w, j, e, z, t, pb, rag, true); h.u = mix(pa.u, pb.u, g); h.v = mix(pa.v, pb.v, g); h.gu = tilt.k * mix(pa.gu, pb.gu, g); h.gv = mix(pa.gv, pb.gv, g); this.extras(w, j.m, pa, pb, g, h.u, h); this.feel(s, e, g, cut.at, h);
  }
  // The height alone of the hit between columns e - 1 and e: the lines of feel() that make h.y, and none of the others. The two must agree to the last bit (tests/height.test.mjs).
  level(s: Slice, e: number, g: number, x: number) {
    const { w, j, z, t } = s, R = this.R, i = e - 1, at = (a: Float64Array) => mix(a[i], a[e], g), q = at(s.q), f = at(s.f), label = at(s.l), k = at(s.k), ux = at(s.tx); let tx = ux, ty = at(s.ty), y = at(s.B), m0 = 0; const l = Math.sqrt(tx * tx + ty * ty) || 1, x0 = at(s.x), y0 = at(s.y), V = i + g, lumps = j.billow && e >= BILLOW_FROM; tx /= l; ty /= l;
    if (lumps) m0 = f * billow(this, w, j, V, x0, y0, z, t);
    if (R.on && (k > 0 || m0 || s.m[i] || s.m[e])) {
      const o = clear(bump), G = at(s.g), Q = mix(1, q, f), lev = levelOf(Q), H = this.waves(x0, label, z, t, f, o, lev); let up = G * H, b = at(s.b), c = 0, H2 = 0; if (w.shelf) { c = lower(Q, tx, ty, f); H2 = c * shelf(w.shelf, label, z, j.te, w.td, 0, o); c *= k; } if (R.still && k > 0) { H2 += boil(R, x0, z, t, o); b *= o.calm; } up += k * H2 + m0;
      const flat = smooth(0.35, 0.6, tx); if (flat > 0) {
        const hl = G * o.l + c * o.sl, bx = s.x[e] - s.x[i], by = s.y[e] - s.y[i], M = Math.sqrt(bx * bx + by * by) || 1, dq = s.q[e] - s.q[i], lvs = (levelOf(mix(1, q + 0.05 * dq, f)) - lev) / (0.05 * M), d = 0.02, ml = lumps ? (f * billow(this, w, j, V + d / Math.max(M, d), x0 + d * tx, y0 + d * ty, z, t) - m0) / d : 0;
        const sl = (hl + k * o.bl) * Q + G * o.cv * lvs + ml, X = bx / M - by / M * sl, Y = by / M + bx / M * sl, n = Math.sqrt(X * X + Y * Y), F = X > 0.2 * n ? flat * smooth(0.2, 0.4, X / n) : 0; if (F > 0) y += F * (y0 + up * tx + (x - x0 + up * ty * f) * Y / X - y); }
      y += b * o.rh / Math.max(0.05, Math.abs(tx));
    }
    const Q = R.relief; if (Q.H && rises(Q, V, j.te, w.td, mix(1, q, f), ux, f, knoll).w + knoll.r > 0) y += relief(Q, label, z, t, knoll); return y;
  }
  // Finishes the hit between columns e - 1 and e: ripples, the normal in three dimensions, and the motion of the bumps on top of that of the water.
  // d.. and r.. keep the part of position and speed that belongs to the chop and steps, and to the ripples, for water().
  feel(s: Slice, e: number, g: number, x: number, h: Hit) {
    const { w, j, z, t } = s, R = this.R, D = this.atlas.data, S = this.atlas.stride, L = w.L, i = e - 1, o = clear(bump), at = (a: Float64Array) => mix(a[i], a[e], g), q = at(s.q), f = at(s.f), label = at(s.l), k = at(s.k); let tx = at(s.tx), ty = at(s.ty); const l = Math.sqrt(tx * tx + ty * ty) || 1; tx /= l; ty /= l;
    h.l = label; h.y = at(s.B); // the relief is added at this very spot, below
    const x0 = at(s.x), y0 = at(s.y), dx = s.X[e] - s.X[i], dy = s.B[e] - s.B[i], m = Math.sqrt(dx * dx + dy * dy) || 1; let sx = dx / m, sy = dy / m, hl = 0, hz = 0; h.dx = x - x0; h.dy = h.y - y0; h.ry = h.ru = h.rv = h.du = h.dv = h.dw = 0;
    // How column e - 1 + g of the smooth section moves along z and in time, with the reef's zero, the swell and the break clock: x, y and label.
    // Differences over 0.08 of a clock unit, not of the row it is in, so speeds do not jump from row to row or when the lip lands.
    const E = 0.04, F = mix(FAR[i], FAR[e], g), rag = (RAG[i] + RAG[e]) / 2 * s.rag + F * j.lag, live = j.te > -T_PRE, r1 = rowOf2(j.te + E, w.td), r0 = rowOf2(j.te - E, w.td), c1 = rag ? rowOf2(j.te + rag + E, w.td) : r1, c0 = rag ? rowOf2(j.te + rag - E, w.td) : r0, K = WIDTH * CH, ga = (1 - j.m) / (2 * E), gb = j.m / (2 * E);
    const P1 = Math.floor(c1), p1 = c1 - P1, P0 = Math.floor(c0), p0 = c0 - P0, A1 = this.ia * S + (P1 * WIDTH + i) * CH, A0 = this.ia * S + (P0 * WIDTH + i) * CH, to = (this.ib - this.ia) * S, two = (o: number) => (1 - g) * mix(D[o], D[o + K], p1) + g * mix(D[o + CH], D[o + CH + K], p1), old = (o: number) => (1 - g) * mix(D[o], D[o + K], p0) + g * mix(D[o + CH], D[o + CH + K], p0), rate = (o: number) => ga * (two(A1 + o) - old(A0 + o)) + gb * (two(A1 + to + o) - old(A0 + to + o));
    const X1 = live ? L * rate(0) : 0, X = live ? L * (this.fetch(META, r1, j, 0) - this.fetch(META, r0, j, 0)) / (2 * E) + X1 : 0, Y = live ? L * j.amp * rate(1) : 0, N = live ? X + L * j.sway * rate(4) : 0, D4 = (label - x0) / j.sway, vary = (o: number) => two(A1 + to + o) - two(A1 + o), mx = L * tilt.m * (this.fetch(META, r1, PURE[1], 0) - this.fetch(META, r1, PURE[0], 0) + vary(0)), own = F * tilt.lag, xz = tilt.x + X * tilt.t + F * tilt.away + X1 * own + mx, lz = xz + (N - X) * (tilt.t + own) + L * j.sway * tilt.m * vary(4) + D4 * tilt.q; let yz = Y * (tilt.t + own) + (j.amp ? y0 * tilt.a / j.amp : 0) + L * j.amp * tilt.m * vary(1);
    // The solved velocity fits the surface of one slice. Where the slice next to it is at another moment, water that slides along the wave meets a surface that rises or falls under it, and w alone leaves that out: what is missing across the surface is added here.
    const wx = s.x[e] - s.x[i], wy = s.y[e] - s.y[i], wl = wx * wx + wy * wy; h.fu = h.fv = h.bw = 0; if (wl > 1e-10) { const n = (h.w * (yz * wx - xz * wy) + h.u * (1 - 1 / tilt.k) * wy) / wl, lim = 0.5 * Math.sqrt(G * L * wl) / wl, d = n / Math.sqrt(1 + (n / lim) ** 2); h.u += h.fu = -d * wy; h.v += h.fv = d * wx; } // water() lets it shrink to nothing at the bed: that is the water that has come in from the sides
    // Lumps of whitewater: how far they move this spot (m0), their slope along the section and along z, and how fast they rise as the water here feels it, all by small differences. ja and jb: this slice a moment later, and the next one along z.
    let m0 = 0, ml = 0, mz = 0, vm = 0; if (j.billow && e >= BILLOW_FROM) { this.crestX(w, z, t + 0.02, ja); this.crestX(w, z + 0.05, t, jb);
      const V = i + g, bx = s.x[e] - s.x[i], by = s.y[e] - s.y[i], M = Math.sqrt(bx * bx + by * by) || 1, d = 0.02; m0 = f * billow(this, w, j, V, x0, y0, z, t); ml = (f * billow(this, w, j, V + d / Math.max(M, d), x0 + d * tx, y0 + d * ty, z, t) - m0) / d; mz = (f * billow(this, w, jb, V, x0 + 0.05 * xz, y0 + 0.05 * yz, z + 0.05, t) - m0) / 0.05;
      const X1 = tilt.s + X * tilt.e, Y1 = Y * tilt.e + (j.amp ? y0 * tilt.y / j.amp : 0); vm = (f * billow(this, w, ja, V, x0 + 0.02 * X1, y0 + 0.02 * Y1, z, t + 0.02) - m0) / 0.02 + h.w * mz + ((h.u - X1 - h.w * xz) * tx + (h.v - Y1 - h.w * yz) * ty) * ml; }
    if (R.on && (k > 0 || m0 || s.m[i] || s.m[e])) {
      const G = at(s.g), Q = mix(1, q, f), lev = levelOf(Q), H = this.waves(x0, label, z, t, f, o, lev); let up = G * H, b = at(s.b), c = 0, H2 = 0; if (w.shelf) { c = lower(Q, tx, ty, f); H2 = c * shelf(w.shelf, label, z, j.te, w.td, tilt.e, o); c *= k; } if (R.still && k > 0) { H2 += boil(R, x0, z, t, o); b *= o.calm; } up += k * H2 + m0;
      hl = G * o.l + c * o.sl; hz = G * o.z + c * o.sz + k * o.bz; const bx = s.x[e] - s.x[i], by = s.y[e] - s.y[i], M = Math.sqrt(bx * bx + by * by) || 1, dq = s.q[e] - s.q[i], lvs = (levelOf(mix(1, q + 0.05 * dq, f)) - lev) / (0.05 * M); // lvs: change of the level along the section
      // Columns are up to a few metres apart and run through the water at the speed of the wave: height read off the straight line between two of them would shake a board. Where the surface is not steep, take the bumps at this very spot.
      const flat = smooth(0.35, 0.6, tx); if (flat > 0) { const sl = (hl + k * o.bl) * Q + G * o.cv * lvs + ml, X = bx / M - by / M * sl, Y = by / M + bx / M * sl, n = Math.sqrt(X * X + Y * Y), F = X > 0.2 * n ? flat * smooth(0.2, 0.4, X / n) : 0; if (F > 0) { h.y += F * (y0 + up * tx + (x - x0 + up * ty * f) * Y / X - h.y); h.dy = h.y - y0; sx += F * (X / n - sx); sy += F * (Y / n - sy); } }
      // Rate of rise as this water feels it: the bumps move by themselves, and the water may slide past them, both on its label and through the columns that set their strength. a: speed along the section past the columns.
      const a = (h.u - tilt.s - X * tilt.e - h.w * xz) * tx + (h.v - Y * tilt.e - h.w * yz) * ty, ds = tilt.s + N * tilt.e + D4 * tilt.p + h.w * lz + a * (s.l[e] - s.l[i]) / M, dl = f * ds + (1 - f) * h.u, dr = mix(h.u, ds, riding(f)), d = 2e-3, u = f * clamp(d * a / M, -2, 2), V = i + g, lvt = (levelOf(mix(1, Math.max(0.25, q + u * dq), f)) - lev) / d; gains(R, x0, z, V, j.te, w.td, q, tx, f, gain); const g0 = gain.g, b0 = gain.b, k0 = gain.k; gains(R, x0 + d * h.u, z, V + u, j.te + d * tilt.e, w.td, Math.max(0.25, q + u * dq), tx + u * (s.tx[e] - s.tx[i]), f, gain);
      const v = hz * k * o.bw + G * (o.v + o.cv * lvt) + c * o.sv + k * o.bv + hl * dl + k * o.bl * h.u + hz * h.w + ((gain.g - g0) * H + (gain.k - k0) * H2) / d, rv = b * (o.rv + o.rc * lvt + o.rl * dr + o.rz * h.w) + (gain.b - b0) * o.calm * o.rh / d, along = G * o.u; hl += b * o.rl; hz += b * o.rz;
      hz += k * o.bl * xz; const r = b * (o.rl * Q + o.rc * lvs), nx = sx - r * sy, ny = sy + r * sx, n = Math.sqrt(nx * nx + ny * ny); sx = nx / n; sy = ny / n;
      h.ry = b * o.rh / Math.max(0.05, Math.abs(tx)); h.y += h.ry; h.du = along * tx - v * ty * f; h.dv = along * ty + v * tx; h.dw = G * o.w; h.bw = k * o.bw; h.ru = -rv * ty * f; h.rv = rv * tx; h.u += h.du + h.ru; h.v += h.dv + h.rv; h.w += h.dw + h.bw;
    }
    // relief: height, slope and rise at this spot. It lifts the surface straight up, so x stays; what the rest of the bumps did to the slope along z goes first.
    const Q = R.relief, V = i + g, qf = mix(1, q, f), ux = at(s.tx); let nb = 0; if (Q.H && rises(Q, V, j.te, w.td, qf, ux, f, knoll).w + knoll.r > 0) {
      const M = Math.sqrt((s.x[e] - s.x[i]) ** 2 + (s.y[e] - s.y[i]) ** 2) || 1, ql = (s.l[e] - s.l[i]) / M, H = relief(Q, label, z, t, knoll, knoll), { hl: rl, hz: rz, ht } = knoll, a = (h.u - tilt.s - X * tilt.e - h.w * xz) * tx + (h.v - Y * tilt.e - h.w * yz) * ty, dl = tilt.s + N * tilt.e + D4 * tilt.p + h.w * lz + a * ql, d = 2e-3, u = clamp(d * a / M, -2, 2), fx = f < 1 ? this.fade(j, x0) : 1, f2 = f < 1 ? clamp(f + this.fade(j, x0 + d * (h.u - this.C)) - fx, 0, 1) : f;
      rises(Q, V + u, j.te + d * tilt.e, w.td, mix(1, q + u * (s.q[e] - s.q[i]), f2), ux + u * (s.tx[e] - s.tx[i]), f2, knoll); const rv = ht + rl * dl + rz * h.w + (beside(Q, label, z, t, knoll) - H) / d, E1 = 0.05, f3 = f < 1 ? clamp(f + E1 * (s.f[e] - s.f[i]), 0, 1) : f;
      rises(Q, V + E1, j.te, w.td, mix(1, q + E1 * (s.q[e] - s.q[i]), f3), ux + E1 * (s.tx[e] - s.tx[i]), f3, knoll); const along = (beside(Q, label, z, t, knoll) - H) / (E1 * M);
      h.y += H; h.ry += H; h.rv += rv; h.v += rv; nb = rl * lz + rz; sy += rl * ql + along; const n = Math.sqrt(sx * sx + sy * sy); sx /= n; sy /= n; }
    // A surface tells only how fast its water goes across it, not along it. vm is how fast the lumps rise off the section as this water feels it; given to the water as it is, a steep lump that runs over still water would fling it up at slope times speed, 39 m/s once. The least motion that keeps the water on the lump is the one straight across the lump: that pushes it forward as well, and is never faster than the lump comes at it.
    if (vm) { const gz = mz - (xz * tx + yz * ty) * ml + yz * tx - xz * ty, B = vm / (1 + ml * ml + gz * gz), A = -B * ml, du = A * tx - B * ty * f, dv = A * ty + B * tx, dw = -B * gz; h.du += du; h.dv += dv; h.dw += dw; h.u += du; h.v += dv; h.w += dw; }
    const b = hl * lz + hz + mz; yz += nb; const nz = sy * (xz - b * ty * f) - sx * (yz + b * tx), O = Math.sqrt(1 + nz * nz); h.nx = -sy / O; h.ny = sx / O; h.nz = nz / O;
  }
  // Every water surface at (x, z), top first. One layer on open water; three where the lip overhangs.
  layers(x: number, z: number, t: number) { const n = this.cross(x, z, t), out: Surface[] = []; for (let i = 0; i < n; i++) { const h = hits[i]; out.push({ y: h.y, nx: h.nx, ny: h.ny, nz: h.nz, u: h.u, v: h.v, w: h.w, turbulence: h.turbulence, col: h.col, l: h.l, tau: h.tau, td: h.td, wave: h.wave, up: h.up }); } return out; }
  // The same list with the heights alone, for whoever only looks where water is: a camera asks this for hundreds of places in one picture.
  sheets(x: number, z: number, t: number) { const n = this.cross(x, z, t, 2), out: { y: number }[] = []; for (let i = 0; i < n; i++) out.push({ y: hits[i].y }); return out; }
  // Open water, off the ends of the section. D: how far this water has been moved, f: how much the bumps follow that instead of x.
  flat(x: number, z: number, t: number, D: number, o = {} as Hit, f = 0) {
    const R = this.R, q = clear(bump), g = gain; let h = 0, b = 0; g.g = g.b = 0; if (R.on) { h = this.waves(x, x + D, z, t, f, q); gains(R, x, z, -1, -99, 1, 1, 1, 0, g); b = g.b; if (R.still) { h = g.g * h + boil(R, x, z, t, q); b *= q.calm; } else h *= g.g; }
    const sx = g.g * q.l + q.bl + b * q.rl, sz = g.g * q.z + q.bz + b * q.rz, n = Math.sqrt(1 + sx * sx + sz * sz); o.nx = -sx / n; o.ny = 1 / n; o.nz = -sz / n; o.dx = 0; o.dy = h; o.ry = b * q.rh; o.y = h + o.ry; o.du = o.u = g.g * q.u; o.dv = g.g * q.v + q.bv; o.ru = o.fu = o.fv = 0; o.rv = b * q.rv; o.v = o.dv + o.rv; o.dw = g.g * q.w; o.bw = q.bw; o.w = o.dw + o.bw;
    o.turbulence = 0; o.col = -1; o.l = 0; o.tau = -99; o.td = 1; o.wave = null; o.up = true; return o;
  }
  bottom(x: number, z: number) { return this.floor ? this.floor.height(x, z) : -this.def.bed * (this.def.made ? Math.min(this.s.size, 0.75 + 0.25 * this.s.size) : 1); /* made: twice the face, from 2 m on 3 m and half the face, or nobody would see the floor. The wave does not ask for it */ } // height of the ground. Give the field a SeaFloor (src/floor.js) as .floor for the surveyed one
  // Surface seen from height y: the sheet directly under a body, plus any roof above it.
  // Metres of foam drawn on the outside of a surface found by layers() or contact(). Nothing floats on it: the surface itself is the water. See src/slab.js.
  foamOver(s: Surface, z: number) { const w = this.wave(s.wave!); return w.limit > 2 ? foamOn(this.def.slab, w.L, w.seed, s.td, s.tau, s.col, z) : 0; }
  contact(x: number, y: number, z: number, t: number, slack = 0.5) {
    const L = this.layers(x, z, t), r = roofOf(L, L.length, y), s = L[underOf(L, L.length, y + slack, r)]; s.depth = s.y - this.bottom(x, z); return { surface: s, roof: r < 0 ? null : L[r], layers: L, inside: r >= 0 };
  }
  // contact() for many bodies at one instant, without an object per result. points is x, y, z, x, y, z, ...; out gets CONTACT.stride numbers for each, laid out as in CONTACT.
  // roof is the height of the roof, or Infinity in the open. Points that share z are cheaper when they follow one another.
  // flow, if given, gets FLOW.stride more numbers for each: speed along the wave (w) and turbulence.
  contactMany(points: ArrayLike<number>, t: number, out = new Float64Array(Math.floor(points.length / 3) * CONTACT.stride), count = Math.floor(points.length / 3), slack = 0.5, flow: Float64Array | null = null) {
    if (count * 3 > points.length || count * CONTACT.stride > out.length || flow && count * FLOW.stride > flow.length) throw new RangeError('contactMany: array too short for ' + count + ' points');
    for (let i = 0, o = 0; i < count; i++, o += CONTACT.stride) {
      const y = points[i * 3 + 1], n = this.cross(points[i * 3], points[i * 3 + 2], t, 1), r = roofOf(hits, n, y), h = hits[underOf(hits, n, y + slack, r)]; this.whole(h);
      out[o] = h.y; out[o + 1] = h.nx; out[o + 2] = h.ny; out[o + 3] = h.u; out[o + 4] = h.v; out[o + 5] = r < 0 ? Infinity : hits[r].y; out[o + 6] = h.tau; out[o + 7] = h.col; out[o + 8] = h.nz; out[o + 9] = h.y - this.bottom(points[i * 3], points[i * 3 + 2]); if (flow) { flow[i * 2] = h.w; flow[i * 2 + 1] = h.turbulence; }
    }
    return out;
  }
  // The two questions of contactMany() that need no more than heights, for whoever scans the water for a crest or looks for a roof: the topmost surface at each point, into the place of y in out and nothing else; and the lowest roof over a point, Infinity in the open.
  tops(points: ArrayLike<number>, t: number, out: Float64Array<ArrayBuffer>, count: number) { for (let i = 0; i < count; i++) { const n = this.cross(points[i * 3], points[i * 3 + 2], t, 2); out[i * CONTACT.stride] = hits[underOf(hits, n, Infinity, -1)].y; } return out; }
  roofAt(x: number, y: number, z: number, t: number) { const n = this.cross(x, z, t, 2), r = roofOf(hits, n, y); return r < 0 ? Infinity : hits[r].y; }
  // The water at any point: velocity u v w and turbulence (rms, m/s), depth below the surface above it, and bed, the height of the sea floor there.
  // In the air (above the water, or inside the barrel) air is true, velocities are 0 and depth is minus the height above the water below. o.brief: air, depth and bed are all that is wanted, and the velocities stay 0.
  water(x: number, y: number, z: number, t: number, o = {} as Water) {
    // Water starts at each upward sheet and ends at each downward one. Counting them stays right where drawn sheets cross, as they do for a moment while the tube closes.
    const n = this.cross(x, z, t, 2), { w, j } = this.strip(x, z, t), brief = o.brief; let k = -1, sheets = 0; while (k + 1 < n && hits[k + 1].y >= y) sheets += hits[++k].up ? 1 : -1;
    const air = sheets <= 0; if (air) while (k + 1 < n && (sheets += hits[++k].up ? 1 : -1) <= 0); else while (!hits[k].up) k--; // k: the surface of the water that the point is in, or of the next water below it
    const L = w.L, A = j.life > 0 ? j.amp / j.life / j.thin : 1, X = (x - j.xr - j.shift) / L, S = this.atlas.sections; o.bed = L * A * mix(bedAt(S[this.ia], X), bedAt(S[this.ib], X), j.m);
    o.air = air; o.depth = hits[k].y - y; o.u = o.v = o.w = o.turbulence = 0;
    // The bumps carry the water under them along and fade with depth, each kind at the rate of its average length. Below them the flow is that of the smooth wave, taken where this water would be without them.
    if (air || brief) return o; const h = hits[k]; this.whole(h); const e = Math.exp(-this.R.k * o.depth), r = Math.exp(-TILE.decay * o.depth), a = clamp((y - o.bed) / Math.max(h.y - o.bed, 0.1), 0, 1); if (h.col >= 0) { this.slant(w, z, t); flowAt(outline(this, w, j, z, t, RAG, FAR, rowOf2), L, x - h.dx * e, Math.max(y - h.dy * e - h.ry * r, o.bed), tilt.fx, tilt.ft, o, tilt.k); o.u += h.gu * a; o.v += h.gv * a; } // gu gv: a wave that stands up over a ledge gets its water from the sides, one that sinks gives it back; within the slice nothing could bring it, and the flow found from the outline did not fit that outline
    o.u += h.du * e + h.ru * r + h.fu * a; o.v += h.dv * e + h.rv * r + h.fv * a; o.w += h.dw * e + h.bw; return o; // bw: a side wave is long, its water moves alike down to the sand
  }
}
// The most that the wave squeezes its water together: 4.5 times where it breaks. Water that is slower than the wave by this much cannot be squeezed more, though the solved crest, where water runs almost at C, has a narrow peak in it.
export const squeeze = (thin: number) => Math.min(4.5, 1 / Math.max(0.2, 1 - 0.8 * thin));
export function rowOf2(te: number, td: number) { return clamp(rowOf(te, td), 0, ROWS - 1.001); }
