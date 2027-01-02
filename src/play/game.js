import { waveSide } from './directions.js';
// The game without a screen: which wave, when to start, the fixed clock of the ride, what ends it, and what comes next. Runs in Node (tests/play/). It reads the ocean and never writes to it.
import { simClock } from '../doing.js';
import { Controls } from '../input/controls.js';
import { gearFor } from './parts.js';
import { numberOf, wayOf, waitsOf, riderCircleOf, pressFirstOf, smoothAimOf, oneResponseOf, returnOf, followShouldersOf, separatePumpOf, lawOf, HILL } from '../input/asks.js';
import { CONTACT } from '../field.js'; import { beside, eases, stands, thumbOf } from './ropeline.js'; import { balance } from '../input/assist.js'; import { flies } from '../input/schemes.js'; import { createBones, GROUND, hash } from './bones.js'; import { DEEDS, can, lies, flagged } from '../input/deed.js'; const LIE = { under: 7, secs: 1.5 }; import { RUN, runIn, LIFT, lifts, Scout, PADDLE, carried, TRY, MOST, DEEP, LONGER, reach, footOf, firstOf } from './spots.js'; import { EVERY, Moments, keep, put } from './moments.js'; import { createBail, requestAirBail, TOSSED, lesser, knows, measure, stateOf, seaOf } from './bail.js'; import { createFetch } from './fetch.js'; import { createLineup } from './lineup.js'; import { Hers } from './hers.js'; import { createRide, createOcean, fallen, heading, neutral, suggest, takes, FACE, practise } from './parts.js';
import { readRail } from './grip.js';
import { clearFall, liveFall, observeFall, forgetFall, keepBalance } from './bailview.js';
import { HELD } from './held.js';
import { HEAD, HIPL, HIPR, NECK, WAIST } from './rag.js';
import { HandTrace } from './handtrace.js';
const CALM = { wind: 12, under: 2.5, secs: 30 }; // knots, as the menu's warning; m/s over the ground; s. Below that wind nobody who had been that slow for 8 s flew again, pumping or not (docs/CONTROLS.md)
const SWIMS = { under: 2.5, secs: 2 }; // m/s over the ground, s
export const STEP = 1 / 120, LONGEST = 0.1, DRIFT = { after: 2.5, deep: 0.7, steps: 4, longest: 4.2 / 30 }; // DRIFT: s after he hit the water, metres of water over his chest, small steps in one long one, and LONGEST while he goes by those. Seconds. A frame that took longer than LONGEST slows the game down instead of skipping: the ride itself always sees the same small steps
const OVER = { by: 0.05, jump: 0.2, secs: 0.4, air: 0.25, white: 0.3 }; // sizes of the wave that he is behind its crest, and s on end that he stands there, his board on the water (m above it at most) and that water not white: he has gone out over the back on his feet, and that ends the ride well. jump: seen this far behind it all at once, he did not go over it: in broken water the highest place jumps from hump to hump
const UPHILL = 1.3, TURNED = new Set(['launch', 'flip', 'swept', 'rail', 'nose', 'slip']); // rad off straight in from where on he points at the crest and no longer along the wave; what then ends the ride is the wave's doing
const QUIET = { last: 1.5 }, LEAN = 3; /* asks, from the end */ const THUMBS = ['roll', 'fore', 'crouch', 'twist', 'hip', 'sheet', 'wingYaw', 'wingTilt', 'action', 'deed', 'hand', 'hers' /* her own buttons, hers.js */, 'over'], DIALS = ['G', 'B', 'H', 'S', 'R'], NT = THUMBS.length, ACT = THUMBS.indexOf('action'), DEED = THUMBS.indexOf('deed');
// He ran straight to the beach on the flat in front of the wave: more than by (sizes of the wave) in front of its crest, the nose within nose rad of straight in, for long s on end; and the ride was over within ago s of it.
// Measured on 35 (Turn, towed, with help): sent down with the thumb and then let run, 43 of 52 rides at Sunset, Rincon and Steamer Lane had it, and no ride there or at Mavericks, Jaws and Waimea in which the thumb was never pushed.
const CLING = { from: 0.2, off: 0.3, gap: 0.3, long: 2.5, ago: 1, early: 12 }; // a thumb held along the wave: this much of what it can ask for (half of the pad is 0.24; from there on letting go makes the rides longer, at a third of the pad, 0.14, it does not), not weighed up or down by more than off as well (who wants out over the back does that); let go for no longer than gap s; long s on end, and up to ago s before the end; and only in a ride shorter than early s: later he may well have meant it
export const FLAT = { by: 1.1, nose: 25 * Math.PI / 180, long: 2.5, ago: 6 };
const OURS = new Set(['state', 'paused', 'skis', 'tried', 'left', 'shown', 'onState', 'makeRide', 'film', 'watch', 'scope']); // what is not the ride's, and stays as it is when an earlier moment comes back
export const FINE = 4096; // parts of one: so finely the controls are given to the ride
export const FIELDS = [...THUMBS, ...DIALS, 'asks', 'look', 'line']; // asks: what the thumb asks for, its place in WAYS (src/input/asks.js); one row of the log per step. look is not a number while no heading is held, line while the ride is steered by lean
const NEAR = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]], newIntent = () => neutral({}), TOLD = () => ({ heading: 0, speed: 0, stance: 1, tack: 1, down: undefined }), ROWS = Math.round(240 / STEP), V3 = () => [0, 0, 0];
const newPose = () => ({ board: { p: V3(), q: [0, 0, 0, 1], deck: V3() }, rider: { com: V3(), lean: 0, crouch: 0, twist: 0, feet: [V3(), V3()] }, wing: null, mode: 'stand' }), copyV = (a, b) => { for (let i = 0; i < b.length; i++) a[i] = b[i]; };
const blendV = (o, a, b, f) => { for (let i = 0; i < o.length; i++) o[i] = a[i] + (b[i] - a[i]) * f; }, blendQ = (o, a, b, f) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; let l = 0; for (let i = 0; i < 4; i++) { o[i] = a[i] * (1 - f) + s * b[i] * f; l += o[i] * o[i]; } l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) o[i] /= l; };
function copyPose(a, b) { copyV(a.board.p, b.board.p); copyV(a.board.q, b.board.q); copyV(a.board.deck, b.board.deck); copyV(a.rider.com, b.rider.com); a.hug = b.hug; a.rider.lean = b.rider.lean; a.rider.crouch = b.rider.crouch; a.rider.twist = b.rider.twist; a.rider.glide = b.rider.glide; a.rider.lead = b.rider.lead; a.rider.front = b.rider.front; a.rider.holds = b.rider.holds; if (b.rider.arms) copyV(a.rider.arms ||= [0, 0, 0], b.rider.arms); if (b.rider.feel) copyV(a.rider.feel ||= new Array(12).fill(0), b.rider.feel); if (b.rider.rope) copyV(a.rider.rope ||= [0, 0, 0], b.rider.rope); a.rider.touch = b.rider.touch ? [...b.rider.touch] : null; copyV(a.rider.feet[0], b.rider.feet[0]); copyV(a.rider.feet[1], b.rider.feet[1]); if (b.wing) { a.wing = a.spare ||= { p: V3(), q: [0, 0, 0, 1], sheet: 0 }; copyV(a.wing.p, b.wing.p); copyV(a.wing.q, b.wing.q); a.wing.sheet = b.wing.sheet; } else a.wing = null; a.mode = b.mode; a.cord = b.cord; if (b.rider.hers) copyV(a.rider.hers ||= new Array(b.rider.hers.length).fill(0), b.rider.hers); else a.rider.hers = null; }
function blendPose(o, a, b, f) { copyPose(o, b); blendV(o.board.p, a.board.p, b.board.p, f); blendV(o.board.deck, a.board.deck, b.board.deck, f); blendQ(o.board.q, a.board.q, b.board.q, f); blendV(o.rider.com, a.rider.com, b.rider.com, f); if (o.rider.touch) for (let i = 0; i < 3; i++) o.rider.touch[i] += o.rider.com[i] - b.rider.com[i]; /* his hand goes with him */ for (const k of ['lean', 'crouch', 'twist']) o.rider[k] = a.rider[k] + (b.rider[k] - a.rider[k]) * f; if (a.rider.arms && b.rider.arms) blendV(o.rider.arms, a.rider.arms, b.rider.arms, f); blendV(o.rider.feet[0], a.rider.feet[0], b.rider.feet[0], f); blendV(o.rider.feet[1], a.rider.feet[1], b.rider.feet[1], f); if (a.wing && b.wing) { blendV(o.wing.p, a.wing.p, b.wing.p, f); blendQ(o.wing.q, a.wing.q, b.wing.q, f); } }

// Who lies for the whole ride (gear.lies) never stands up: he rides from the moment the plan has him on the wave, or lets the rope go.
const waits = (R, mode, P, t) => mode === 'tow' || mode === 'prone' && !(R.gear?.lies && (P?.start?.start !== 'prone' || t > P.release));
// Which way a start goes over the ground: through the water where the nose points, and with the water that carries him. On a face that is some 9 degrees more toward the shore than his nose, and the ski on its longer way in has to drive there, or he comes in high and slow
const wayOver = (field, s, t) => { const f = [0, 0], o = field.contactMany([s.x, s.y ?? 1e3, s.z], t, new Float64Array(CONTACT.stride), 1, 0.5, f), C = CONTACT, x = Math.cos(s.heading), z = Math.sin(s.heading), y = -(o[C.nx] * x + o[C.nz] * z) / Math.max(0.2, o[C.ny]), l = Math.hypot(1, y), u = o[C.u], w = f[0], a = (u * x + o[C.v] * y + w * z) / l, q = Math.max(0, Math.sqrt(Math.max(0, a * a - u * u - o[C.v] ** 2 - w * w + s.speed ** 2)) - a) / l; return Math.atan2(w + q * z, u + q * x); };
const letGo = (P, t, later = 0) => t > P.release + later - 1e-6 && Math.floor((t - P.release) * 4 + 1e-6) % 2 === 0; // in short presses, as a player would
const GUST = { wait: 60, secs: 30, step: 2 }; // s
import { pocket, pocketOf, looks, felt, travel, START as BEHIND, GONE, HULL } from './pocket.js'; import { hitch } from './wakeboat.js'; // the wave behind a boat
export const SCOPE_STEPS = 2;
const ROW_TIME = STEP * SCOPE_STEPS, RAIL_EASE = 1 - Math.exp(-ROW_TIME / 0.1);
// Only the isolated tow validator has no replay or rewind. Keep its Float32
// row, since quantisation belongs to the control path even without a tape.
const VALIDATE = Symbol('tow trial');
export class Game {
  hands = new HandTrace();
  lifts = new Map();
  get pumpMode() {
    if (!this.count || this.count > ROWS) return undefined;
    return separatePumpOf(this.log[this.count * FIELDS.length - LEAN]);
  }
  get shoulderMode() {
    if (!this.count || this.count > ROWS) return undefined;
    return followShouldersOf(this.log[this.count * FIELDS.length - LEAN]);
  }
  get returnMode() {
    if (!this.count || this.count > ROWS) return undefined;
    return returnOf(this.log[this.count * FIELDS.length - LEAN]);
  }
  keptLifts(n) {
    return Array.from(this.lifts).filter(([row]) => row < n);
  }
  // Only primitive observations travel through keep/put. Neither the rider
  // nor his film is rewound to decide an exit.
  flightReason = '';
  flightCause = '';
  get inFlight() { return !!this.flightReason; }
  replayAirBail(b) {
    if (this.replay?.bail === this.count && requestAirBail(b)) this.off = this.count;
  }
  get canAirBail() { return this.inFlight && !!this.body?.flight && !this.body.flight.move; }
  rodeFront = false;
  landing = false;
  quietExit = 0;
  landedAhead = 0;
  tossedFor = 0;
  verdict = 'bail';
  satClean = false;
  sitAtFall = false;
  washing = false;
  rollX = 0;
  rollZ = 0;
  tumbled = false;
  watchingFeet = false;
  exitLoss = '';
  get awaitingFinish() { return this.bailExit === 'pending' || this.state === 'over' && (this.washing || !!this.watchingFeet); }
  // The score has confirmed a catch. An unloaded rider at the standing
  // finish may still land it. Observe the ordinary ride after stop. No
  // extra steering, time on the card, or change to the recorded end.
  watchStandingExit() {
    const R = this.ride;
    this.watchingFeet = this.state === 'over' && !this.wait && this.reason === 'end' && this.cause === 'end' &&
      !this.satClean && !('open' in this.field) && !this.field.table && !!R?.seats && R.mode === 'stand' && R.lastN === 0;
  }
  watchFeet(R) {
    // A loaded standing sample settles the exit for good. Even if he
    // flips later that is a separate fall. A momentary impulse inside
    // a step that ends in the water did not put him back on his feet.
    // A launch may be deliberate. There is no separate landing body
    // here to prove otherwise. Require the solver's own balance loss.
    if (R.mode === 'swim' && R.reason === 'lost balance') this.exitLoss = R.why();
    // Same outer bound as a bail for a missing observation on skip.
    // Unresolved evidence never reverses the original decision.
    this.watchingFeet = R.mode === 'stand' && R.lastN === 0 && !('open' in this.field) && this.wait < this.field.s.period;
  }
  // Count a sustained underwater tumble. Yaw around vertical, aerial
  // rotations, ordinary diving and rocking back and forth do not qualify.
  watchTumble() {
    const b = this.body;
    if (!b || b.done || b.bed || b.u >= 1.65) { this.washing = false; return; }
    const r = b.body;
    if (b.hit < 0 || !(r.depth(NECK) > 0) || !((r.at[0].rough ?? 0) >= HELD.wave || r.roofed())) {
      this.rollX = this.rollZ = 0;
      return;
    }
    const { I, L } = r, w = r.spin();
    r.I = I; r.L = L;
    this.rollX += w[0] * this.span;
    this.rollZ += w[2] * this.span;
    if (this.rollX ** 2 + this.rollZ ** 2 >= Math.PI ** 2) {
      this.tumbled = true;
      this.washing = false;
    }
  }
  get bailExit() {
    return this.state === 'over' && (this.reason === 'bail' || this.reason === 'launch') ? this.verdict : null;
  }
  get canSitDown() {
    const R = this.ride;
    return this.state === 'ride' && this.begun && this.mode === 'stand' && !this.field.table &&
      R?.mode === 'stand' && R.deed === 'sit' && !R.dry && !!R.info.wetted && R.info.height <= OVER.air;
  }
  // Ahead of the *planned* crest at his own z, in wave scales. After
  // departure the board and its last sight can both be on the other side.
  aheadOfWave(p) {
    const f = this.field, P = this.plan, size = this.ocean.size;
    if (!P || P.open || 'open' in f || f.table || P.wave == null || !size || !f.owner) return NaN;
    // Read the local crest and wave identity together. The neighbouring
    // strip cannot establish the approach or settle a landing for this wave.
    const { w, j } = f.owner(p[0], p[2], this.t);
    return w.i === P.wave ? (p[0] - j.crest) / size : NaN;
  }
  beginExit() {
    const b = this.body;
    this.verdict = 'bail';
    this.tumbled = false;
    this.rollX = this.rollZ = 0;
    this.washing = !!b && this.reason !== 'bail' && this.reason !== 'launch' && !this.falls?.gentle &&
      ['swept', 'under', 'rail', 'slip', 'flip'].includes(this.cause || this.reason) &&
      ((b.body.at[0].rough ?? 0) >= HELD.wave || b.body.roofed() || this.cause === 'swept' || this.cause === 'under');
    this.landing = false;
    this.tossedFor = this.quietExit = 0;
    if (!b || !this.rodeFront || b.saw.kind !== 'surf' || b.saw.mode !== 'stand' ||
        (this.reason !== 'bail' && this.reason !== 'launch')) return;
    if (Number.isFinite(this.aheadOfWave(b.com))) this.verdict = 'pending';
  }
  judgeExit() {
    const b = this.body, bones = this.bones;
    if (!b || !bones || b.taken || b.bed || b.times || b.curls || bones.list.length ||
        Object.values(bones.top).some(load => load >= 1)) return 'bail';
    const r = b.body;
    if (r.roofed() || r.at[0].rough >= TOSSED) return 'bail';
    // Fail closed if the simulation lost contact data. A full wave
    // period without a landing cannot establish an exit on this wave.
    if (!Number.isFinite(b.deep + b.u + b.hit) || 'open' in this.field) return 'bail';
    if (b.hit < 0) return !b.done && b.u < this.field.s.period ? 'pending' : 'bail';
    const ahead = this.aheadOfWave(b.com);
    if (!(ahead < -OVER.by)) return 'bail';
    // First splash sets the side. Wait for the body too. A skimming foot
    // or hand by itself cannot qualify him.
    if (!this.landing) {
      this.landedAhead = ahead;
      this.landing = [HIPR, HIPL, WAIST, NECK, HEAD].some(i => r.depth(i) > 0);
      if (!this.landing) return b.done ? 'bail' : 'pending';
    }
    // spin() writes scratch inertia and momentum. Leave both as found.
    const { I, L } = r, speed = Math.hypot(...r.spin());
    r.I = I; r.L = L;
    // At his own moving position, check both the surface over him and
    // the submerged turbulence the rag actually felt (rms m/s). A folded
    // lip is not quiet water. A dive can still be going down in clear water.
    const layers = this.field.layers(b.com[0], b.com[2], this.t);
    if (layers.length !== 1 || !layers[0].up) return 'bail';
    const churn = Math.max(layers[0].turbulence, r.at[0].rough ?? 0);
    const turning = speed >= 2.5; // same quiet spin as rag recovery, rad/s
    const hurled = r.hurled();
    // Only continuous loss of control counts. Swimming turns don't add up.
    this.tossedFor = turning || hurled || churn >= HELD.wave ? this.tossedFor + this.span : 0;
    if (this.tossedFor >= HELD.gulp) return 'bail';
    const calm = !turning && !hurled && churn <= HELD.calm && !(r.foam > OVER.white) && r.under > -0.4;
    this.quietExit = calm ? this.quietExit + this.span : 0;
    // Hold the over-back margin throughout and finish at least as far
    // behind the tracked crest as at entry. No need to swim back up first.
    if (this.quietExit >= OVER.secs && ahead <= this.landedAhead) return 'win';
    return b.done ? 'bail' : 'pending';
  }
  // Only when skipping the fall. The same ticks and damage checks run
  // as in live play, with no elapsed display time or guessed landing.
  resolveBailExit() {
    while (this.awaitingFinish) this.tick(null);
    return this.bailExit;
  }

  towGame;
  // Also in the finder job key. Keep the current ride and its rewind intact.
  steering(law, hill, scheme, riderCircle = false) {
    const c = this.choice;
    if (c.kind !== 'surf' || c.law === law && c.hill === hill && c.scheme === scheme && c.riderCircle === riderCircle) return;
    Object.assign(c, { law, hill, scheme, riderCircle });
    this.next = this.job = null;
  }

  approach(P, had) {
    if (!P.runs || !RUN.on) return P;
    return runIn(P, this.runs(P.bare || P, had), (x, z, t) => this.scout.height(x, z, t), (s, t) => wayOver(this.field, s, t));
  }

  // Separate ride, same live controls, quantisation, release and end checks.
  // Keep the scout's original candidate for ranking, next-wave search and replay.
  *towTrial(candidate) {
    const c = this.choice, P = this.approach(candidate, !!this.plan);
    const probe = this.probe = { P, t: P.t }, film = this.film?.();
    yield;
    const g = this.towGame ??= new Game({ field: this.field, air: this.air }, VALIDATE);
    if (g.choice.gear !== c.gear || g.choice.parts !== c.parts || g.choice.stance !== c.stance) g.ride = null;
    g.choice = { ...c };
    g.plan = P;
    yield* g.placing(P.start, P.t, true);
    g.go('ride');
    const controls = new Controls({ scheme: c.scheme ?? 'one', real: true, assist: 'expert' });
    const asks = lawOf(c.law)?.id ?? 'bite', waits = c.hill ?? HILL, off = { x: 0, y: 0, on: false };
    const input = { update(dt, ctx) {
      return controls.step(dt, [off, off], { ...ctx, kind: 'surf', asks, waits, riderCircle: c.riderCircle,
        heading: ctx.heading, speed: ctx.speed, stance: ctx.stance }, false);
    } };
    const secs = P.secs ?? TRY.secs;
    let up = 0, top = 0, last = 0, first = NaN;
    while (g.t < P.release + 6 && up < secs) {
      g.tick(input);
      probe.t = g.t;
      if (g.state !== 'ride' || up > 1 && last < 0.6 * top) break;
      if (g.begun && g.mode === 'stand') {
        up += STEP;
        last = g.ride.info.speed || 0;
        top ||= last;
        if (film) { film.push(g.t, g.b); first ||= g.t; }
      }
      yield;
    }
    if (film && first && g.state === 'ride' && up >= secs - STEP) {
      while (g.state === 'ride' && film.on(P, g.t)) {
        g.tick(input);
        if (g.state === 'ride') film.push(g.t, g.b);
        film.did();
        yield;
      }
      candidate.film = film.done(P, first, g.t, fallen(g.mode));
    }
    return { stood: up, kept: top ? last / top : 0 };
  }

  // Plain numbers travel with keep()/put() on rewind.
  railTips = 0;
  railRaw = 0;
  railCue = 0;
  previousRail = 0;
  // The picture interpolates one physics step behind. Resolve half-row ties
  // exactly as Scope.at does, without requiring the scope to be open.
  railAt(t) {
    if (this.count % SCOPE_STEPS) return this.previousRail;
    const row = Math.round((t - (this.t - this.count * STEP)) * (1 / ROW_TIME));
    return row < this.count / SCOPE_STEPS ? this.previousRail : this.railCue;
  }
  scope = null;
  get watch() { return this.scope; }
  set watch(value) {
    if (value === this.scope) return;
    if (this.scope) forgetFall(this.scope);
    this.scope = value;
    value?.resetMotion?.();
    value?.reattach?.();
    if (value) observeFall(value, () => this.state === 'over' || this.inFlight ? this.body : null);
  }
  // states: home (choosing) > ready (on the spot, waiting for a tap) > ride (paddling and towing included) > over. paused is separate.
  constructor({ field, air, makeRide = createRide, onState = () => {} }, role) { this.makeRide = makeRide; this.taught = new Set(); this.onState = onState; this.state = 'home'; this.paused = false; this.rope_ = {}; /* where beside the ski he is on his way to: aside() */ this.choice = { kind: 'surf', start: 'prone', stance: 1, aid: 'expert' }; this.helps = []; this.scout = new Scout(field); this.blow = [0, 0]; this.a = newPose(); this.b = newPose(); this.pose = newPose(); this.vel = V3(); this.hold = newIntent(); this.log = new Float32Array(role === VALIDATE ? 0 : ROWS * FIELDS.length); this.row = new Float32Array(FIELDS.length); this.tell = TOLD(); this.wind = V3(); this.away = null; this.s = {}; this.t = 0; this.left = 0; this.span = STEP; this.idle = 0; this.replay = null; this.body = null; this.falls = {}; this.was = {}; this.skis = false; /* somebody waits in the channel with a ski */ this.fetch = this.gave = this.eye = null; this.watch = null; /* gave: the ski whose driver has given up. It is still there, and for him it is as if none came */ this.moments = new Moments(); this.her = new Hers(); this.use(field, air); }
  // After every change of place, size or wind.
  use(field, air) { this.towGame = undefined; clearFall(this.watch); this.watch?.resetMotion?.(); this.field = field; this.come = true; /* he has just come to this place */ this.air = air; this.scout.use(field); this.ocean = createOcean(field); this.sea = seaOf(this.ocean, field); this.body = null; this.ride = this.tester = null; this.moments.clear(); this.plan = this.next = null; this.job = null; if ('board' in this.choice) this.set({}); }
  // o.board: a key of BOARDS_OF(kind) in src/ride/quiver.js, or null for the one that suits the wave, chosen anew after every change. Without it, or with a gear of its own (a replay), o.gear counts as before.
  set(o) { this.towGame = undefined; Object.assign(this.choice, o, { aid: 'expert' }); if ('board' in this.choice && !('gear' in o)) this.choice.gear = this.fits(); this.ride = this.tester = null; this.moments.clear(); this.next = null; this.job = null; }
  // Which gear that is, for the choice as it stands.
  fits(o = {}) { const c = { ...this.choice, ...o }, F = this.field; return c.board && takes(c.kind, c.board, c.start) ? c.board : suggest({ kind: c.kind, place: F.key, height: F.open ? 0 : (FACE[F.key] || 0.4) * F.def.scale * F.s.size, start: c.start, aid: c.aid, wind: Math.abs(F.s?.wind) || 0 }); }
  go(s) { if (this.state !== s) { this.state = s; this.onState(s); } }
  // Works on the next start for at most ms milliseconds. True when it is known.
  think(ms = 2, now = () => performance.now()) { if (this.next) return true; const end = now() + ms; if (!this.learn(ms, now)) return false; if (!this.job) { const was = this.plan && !this.plan.open ? this.plan.wave : undefined, first = this.field.open || this.plan?.open ? undefined : firstOf(this.field, this.choice, was), same = first ? first - 1 : was; this.job = this.scout.plan(this.plan ? Math.max(this.plan.t, this.plan.open ? this.t : 0) : Math.max(first && this.come ? 0 : this.t /* the first waves of a visit are those at the beginning of its sea, however long he looked at the title: place() sets the clock */, 2 * this.scout.period), this.choice.kind, this.choice.start, same, { trial: (P, known) => this.trial(P, known), strokes: this.choice.kind === 'surf' && this.choice.start === 'prone' && this.choice.gear /* the board he strokes on, paddles.js */, wish: waveSide(this.field.key, this.choice.side, this.choice.sidePhase, was), secs: this.choice.gear === 'boogie' ? LONGER.child : this.choice.kind === 'surf' && LONGER[this.field.key]?.[this.choice.start] || TRY.secs, deep: this.choice.deep && this.choice.kind === 'surf' && this.choice.start === 'tow' && DEEP[this.field.key] || 0 }); } do { const r = this.job.next(); if (r.done) { this.next = this.face(r.value); this.job = null; return true; } } while (now() < end); return false; }
  // Rides a start once without a thumb, a little at a time, on a rider of its own, so that no player is put where the wave drops him. Returns how long he stood and how much of his speed he kept.
  // The first time on a gear he has to be trained on it (src/ride/reflex.js), seconds of work on a slow device: in small pieces, at most ms of it, with 0 only asked. True when he can ride it. lesson: how far he is, or null.
  learn(ms = 2, now = () => performance.now()) {
    if (this.makeRide !== createRide) return true; const { kind, gear, parts } = this.choice, key = kind + ' ' + gear + (parts ? JSON.stringify(parts) : ''); if (this.taught.has(key)) return true; if (ms <= 0) return false; if (this.study?.key !== key) this.study = { key, job: practise({ kind, gear: parts || gear }), at: 0, of: 0 }; const S = this.study, end = now() + ms;
    do { const r = S.job.next(); if (r.done) { this.taught.add(key); this.study = null; return true; } S.at = r.value.at; S.of = r.value.of; } while (now() < end); return false;
  }
  get lesson() { const S = this.study; return S && S.of ? { part: S.at / S.of, text: `Learning to balance, speed ${Math.min(S.of, S.at + 1)} of ${S.of}` } : null; }
  // How far the search for the next start is: a share of the most it can take, and in words. It may be over long before.
  get search() { const { waves, tries, wave } = this.scout.seen; return wave ? { part: 0.4 + 0.6 * tries / TRY.most, text: `Finding your wave: trying start ${Math.min(tries + 1, TRY.most)} of at most ${TRY.most}` } : { part: 0.4 * waves / MOST, text: `Finding your wave: looking at wave ${waves + 1} of at most ${MOST}` }; }
  // Of that search, for the quiet line of the loading screen: the clock of the start that is being ridden now
  get tries() { const p = this.probe; return p && this.scout.seen.wave ? simClock(p.t - p.P.t, p.P.wave) : ''; }
  *trial(P, known = false) {
    if (this.choice.kind === 'surf' && !P.open && !P.behind && P.start.start === 'tow' &&
        this.makeRide === createRide && !gearFor('surf', this.choice.parts || this.choice.gear).lies)
      return yield* this.towTrial(P);
    const c = this.choice; if (this.tried !== c.gear) { this.tester = null; this.tried = c.gear; } const R = this.tester ||= this.makeRide({ kind: c.kind, gear: c.parts || c.gear, ocean: this.ocean, air: this.air, stance: c.stance }), I = this.calm ||= newIntent(), pose = this.look ||= newPose(); const probe = this.probe = { P, t: P.t }; let t = P.t, up = 0, top = 0, last = 0, stood = NaN, down = false; const film = this.film?.() /* while the page loads show.js keeps what is ridden here, for the title */; I.crouch = Math.fround(0.4); const gains = balance(flies(c.kind)); for (const k of ['G', 'B', 'H', 'S']) I.assist[k] = Math.fround(gains[k]); /* Trial starts use the same gains as live controls from the first stroke. */ I.roll = 0; I.line = c.kind === 'surf' ? 0 : null; /* as the controls give it with no thumb, in the log's own numbers */ yield; { const at = { ...P.start, heading: heading(P.start.heading), t }; if (R.resetting) yield* R.resetting(at); else R.reset(at); } R.pose(pose); let m = pose.mode;
    if (P.paddle && !known) { // first only his strokes: when has he got the wave? That is the moment to stand up, and the plan's
      let got = NaN; while (t < P.breaks + 1) { I.action = 0; R.step(t, STEP, I); t += STEP; probe.t = t; R.pose(pose); if (pose.mode !== 'prone') break; if (carried(R, P)) { got = t; break; } yield; }
      if (!(got > 0)) return { stood: 0, kept: 0 }; P.release = got + P.late; return yield* this.trial(P, true);
    }
    for (let n = 1; t < P.release + (P.paddle ? 3 + PADDLE.secs : 6) && up < (P.secs ?? TRY.secs); n++) { if (P.paddle && m === 'stand') { I.line = P.dir * PADDLE.line; I.roll = P.dir * PADDLE.lean; } I.action = (m === 'tow' || m === 'prone') && letGo(P, t) ? 1 : 0; R.step(t, STEP, I); t += STEP; probe.t = t; R.pose(pose); m = pose.mode; if (film && m === 'stand') { film.push(t, pose); stood = Math.min(t, stood || t); } down = fallen(m); if (down || !P.paddle && up > 1 && last < 0.6 * top) break; if (!waits(R, m, P, t) && R.mode !== 'popup') { up += STEP; last = R.info.speed || 0; top ||= last; } yield; }
    if (film && stood && !down && up >= (P.secs ?? TRY.secs) - STEP) { while (!down && film.on(P, t)) { I.action = 0; R.step(t, STEP, I); t += STEP; probe.t = t; R.pose(pose); down = fallen(pose.mode); if (!down) film.push(t, pose); film.did(); yield; } P.film = film.done(P, stood, t, down); }
    return { stood: up, kept: top ? last / top : 0 };
  }
  // On flat water with the wing he waits for wind, as a surfer does: of the next GUST.wait s he takes the moment with the strongest mean wind over the GUST.secs s after it. The wind stays as it is.
  gust(P) {
    const s = P.start, n = Math.round(GUST.secs / GUST.step), v = [], W = [0, 0, 0]; for (let i = 0; i < (GUST.wait + GUST.secs) / GUST.step; i++) { this.air(s.x, s.y + 3, s.z, P.t + i * GUST.step, W); v.push(Math.hypot(W[0], W[2])); }
    let sum = 0, best = 0, at = 0; for (let i = 0; i < v.length; i++) { sum += v[i] - (i >= n ? v[i - n] : 0); if (i >= n - 1 && sum > best + 1e-6) { best = sum; at = i - n + 1; } } if (at) { P.t = P.release = P.t + at * GUST.step; s.y = this.scout.height(s.x, s.z, P.t); }
  }
  face(P) { if (P.behind) return P; if (P.open && P.start) { const s = P.start; if (this.choice.kind === 'wing') this.gust(P); this.air(s.x, s.y + 3, s.z, P.t, this.wind); s.heading = this.choice.kind === 'wing' ? reach(this.wind, this.away) : Math.PI / 2; } return P; }
  // How many s earlier he takes the rope to steer on it: 0 on a fast wave for a board that was not shown to hold there: docs/TOW.md
  runs(P, had) { const c = this.choice; return P.start.speed > RUN.fast && (c.gear !== RUN.sure || c.parts) ? 0 : had ? RUN.next : RUN.secs; }
  // Puts the rider at the start of the next wave, or of the same one again, and waits.
  ready(again = false) { const had = !!this.plan; this.replay = null; this.helps = []; if (!again || !this.plan) { this.think(1e9); this.plan = this.next; this.next = null; this.come = false; } this.plan = this.approach(this.plan, had); this.place(this.plan.start, this.plan.t); this.go('ready'); return this.plan; }
  place(s, t) {
    const setup = this.placing(s, t);
    while (!setup.next().done) {}
  }
  *placing(s, t, incremental = false) {
    this.sitAtFall = this.satClean = this.rodeFront = false;
    this.watchingFeet = false;
    this.exitLoss = '';
    this.verdict = 'bail';
    this.previousRail = this.railTips = this.railRaw = this.railCue = 0;
    const c = this.choice; this.warm(); clearFall(this.watch); this.watch?.resetMotion?.(); this.body = this.bones = this.fetch = this.gave = this.lineup = null; /* nothing of the last ride: what the controls are told, what the thumbs held, what only a body surfer's pose has */ Object.assign(this.tell, TOLD()); Object.assign(this.hold, newIntent(), { deed: null }); Object.assign(this.hold.assist, balance(flies(this.choice.kind))); this.a.rider.glide = this.a.rider.lead = undefined; this.moments.clear(); this.rope_.t = -9; this.rope_.to = 0; this.her.reset(); this.a.rider.hers = this.b.rider.hers = null; this.ride.extBoard?.fill(0); this.t = this.from = this.shown = t; /* a new ride: the camera must not see the jump in time */ this.left = 0; this.span = STEP; this.adrift = this.lull = 0; this.side = 0; this.gybed = -99; this.drew = 0; this.metres = this.uphill = this.leapt = this.leaned = this.thumb = this.fast = this.pace = 0; this.stranded = null; this.sitting = false; this.ripe = NaN; this.flat = this.ran = 0; this.ranAt = this.clungAt = -99; this.clung = 0; this.past = -1; this.behind = false; this.cause = ''; this.lieAt = null; this.hands = new HandTrace(); this.lifts.clear(); this.count = 0; this.top = 0; this.idle = 0; this.reason = this.flightReason = this.flightCause = ''; this.off = null; this.begun = false; this.length = 0; if (c.kind === 'wing' && this.air) { this.air(s.x, s.y + 3, s.z, t, this.wind); c.stance = footOf(this.wind, s.heading); this.ride.stance = c.stance; } const boat = this.field.table ? this.field : null; if (boat) boat.runsBy(t, BEHIND.lead); this.left_ = 0; const at = { ...s, heading: heading(s.heading), t, wave: boat ? 0 : (this.field).C, ...(boat && { y: undefined }) }; this.held = c.kind === 'wing' ? this.settled(at) : null; if (incremental) yield* this.ride.resetting(at); else this.ride.reset(at); if (boat && s.start === 'tow') hitch(this.ride, boat, t); this.ride.pose(this.a); copyPose(this.b, this.a); blendPose(this.pose, this.a, this.b, 1); this.holdWing(); this.vel[0] = Math.cos(s.heading) * s.speed; this.vel[1] = 0; this.vel[2] = Math.sin(s.heading) * s.speed; this.mode = this.pose.mode;
  }
  // A ride begins with the wing where the rider is, and his arms bring it out in the first half second. Only what is drawn: it is out from the start, and goes over into the true one.
  settled(at) { const R = this.ride, I = neutral({}), p = newPose(); R.reset(at); for (let i = 0; i < 60; i++) R.step(at.t + i * STEP, STEP, I); R.pose(p); return p.wing && !fallen(p.mode) ? { p: p.wing.p.map((v, i) => v - p.rider.com[i]), q: [...p.wing.q] } : null; }
  holdWing() { const h = this.held, w = this.pose.wing, c = this.pose.rider.com, f = Math.min(1, this.count * STEP / 0.6); if (!h || !w || f >= 1) return; const k = f * f * (3 - 2 * f); for (let i = 0; i < 3; i++) w.p[i] = c[i] + h.p[i] + (w.p[i] - c[i] - h.p[i]) * k; blendQ(w.q, h.q, [...w.q], k); }
  // The first ride on a gear takes a while to make, so the page asks for it early, behind the menu.
  warm() { const c = this.choice; if (!this.ride) { this.ride = this.makeRide({ kind: c.kind, gear: c.parts || c.gear, ocean: this.ocean, air: this.air, stance: c.stance }); this.ride.handsOver = true; /* he jumps here, in bail.js, once */ } return this.ride; }
  // What the big button may offer. Nobody who lies for good is told to stand up.
  // He fell soon after he turned round with the wing, and slowly: null, or how much he had pulled since, 0 to 1
  slowTurn() { const s = this.t - this.gybed; return this.choice.kind === 'wing' && s < 5 && this.pace < 5.5 ? this.drew / Math.max(s, STEP) : null; }
  // On the long rope the button to let go is quiet until the wave has him, and in the last QUIET.last s before the usual moment it no longer is: who lets go in the first seconds loses the wave early. Once lit it stays lit, for lifted() may go back
  get early() { const P = this.plan; if (!P || P.open || !this.ride?.tow?.rides) return false; if (!(this.t >= this.ripe)) this.ripe = this.t >= P.release - QUIET.last || this.lifted() ? this.t : NaN; return !(this.t >= this.ripe); }
  can() { if (this.inFlight) return { deed: null, bail: this.canAirBail, knows: true }; const R = this.ride, c = can(R, this.mode === 'prone' && R?.gear?.lies ? 'stand' : this.mode); /* Lying down is offered again only once he has been under LIE.under m/s for LIE.secs s: the speed that forbids it, 8 m/s, is crossed three times in a wave, and the button would change its word under the thumb. null: who starts standing need not wait */ if (this.state === 'over') { c.deed = this.sitsAfter() ? 'sit' : null; c.bail = false; return c; } if (this.mode === 'prone' && this.begun && R.sits && !R.hug) { c.deed = 'sit'; c.says = 'Sit up'; } /* the wave has left him on his belly: he sits up and waits for the next */ if (this.field.table && (c.deed === 'lie' || c.deed === 'sit')) c.deed = null; /* behind the boat the button that let go of the rope would become this one, and a second tap would end his ride */ if (c.deed !== 'lie') { this.lieAt = NaN; this.lying = false; } else if (this.lieAt !== null) { if (!(this.t >= this.lieAt) || R.info.speed > LIE.under && !this.lying) this.lieAt = this.t; if (this.t - this.lieAt < LIE.secs) c.deed = null; else this.lying = true; } if (c.deed === 'stand' && this.rises) c.deed = null; c.early = c.deed === 'letGo' && this.early; return c; }
  // What he does, for the controls: lying down for good he rides like one who stands.
  get does() { return this.begun && this.mode === 'prone' ? 'stand' : this.mode; }
  // From the middle of the ride he has just done: the same start, the same steps again without a picture, up to the time t; there it waits, and then the thumb has it. Exact, because the ride and the sea know nothing but these. Null when there is nothing to go back to.
  backTo(t) {
    const P = this.plan, F = FIELDS.length, most = Math.min(ROWS, this.state === 'over' ? this.stop : this.count) - 1, n = Math.round((t - P?.t) / STEP); if (!P || !(n > 0) || n > most) return null; this.watch?.trimAt?.(n);
    const lifts = new Map(this.keptLifts(n)), hands = this.hands.before(n);
    for (const row of this.lifts.keys()) if (row >= n) this.lifts.delete(row);
    const log = this.log.slice(0, n * F), bail = this.off;
    let near = this.ride && this.moments.before(n);
    // A mid-row snapshot made with inspection off has no pending stop.
    // Replay from the preceding complete row or a matching observer.
    const pending = this.watch?.aimStop;
    while (near && pending && near.n % SCOPE_STEPS && !near.m.all.includes(pending))
      near = this.moments.before(near.n - 1);
    if (near) this.put(near.m); else this.place(P.start, P.t); this.hands = hands; this.state = 'again'; this.replay = { log, bail, lifts }; while (this.count < n && this.state === 'again') this.tick(null); this.replay = null; if (this.state !== 'again') return null; if (!this.inFlight) this.moments.add(n, this.keep()); /* once more to the same place, as in a loop, and nothing has to be gone over */
    blendPose(this.pose, this.a, this.b, 1); this.holdWing(); this.shown = this.t; this.go('ready'); return P;
  }
  // From the start of P with the thumbs of log, n steps on, one for each next(), without a picture: into the middle of a ride that was never ridden here (scenes.js). True when he is still riding then; backTo(P.t + n * STEP) puts him there as often as wanted.
  *lead(P, log, n, lifts, hands) { this.replay = null; this.helps = []; this.plan = { ...P }; if (this.plan.until === null) this.plan.until = Infinity; this.next = this.job = null; this.place(P.start, P.t); if (hands) this.hands = hands.before(n); const said = this.onState; this.onState = () => {}; /* a fall on the way is nobody's fall */ try { this.state = 'again'; this.replay = { log, bail: null, lifts }; while (this.count < n && this.state === 'again') { this.tick(null); yield this.count / n; } } finally { this.replay = null; this.onState = said; } if (this.state !== 'again') return false; if (!this.inFlight) this.moments.add(n, this.keep()); this.log.fill(0, n * FIELDS.length, (n + 1) * FIELDS.length); this.count = n + 1; return true; }
  // The state of the ride as it is now, whole (moments.js), with the controls' own if they have parts; and back to it. Only while he rides: in a fall there is a body, which cannot be kept.
  keep() { const g = {}; for (const k of Object.keys(this)) if (typeof this[k] !== 'object' && !OURS.has(k)) g[k] = this[k]; const R = this.ride; return { g, held: this.held, wave: this.wave, off: this.off, stranded: this.stranded, lieAt: this.lieAt /* null at first, so not in g */, all: keep([R, this.rope_, this.her, this.a, this.b, this.vel, this.hold, this.tell, this.blow, this.gale, this.wave, this.was, this.row, this.count % SCOPE_STEPS ? this.watch?.aimStop : undefined, ...(this.parts || [])], [this.ocean, this.air, this.field, R.table, R.gear]) }; }
  put(m) { clearFall(this.watch); this.watch?.resetMotion?.(); this.body = this.fetch = this.gave = this.lineup = null; Object.assign(this, m.g); this.held = m.held; this.wave = m.wave; this.off = m.off; this.stranded = m.stranded; this.lieAt = m.lieAt; put(m.all); this.left = 0; this.span = STEP; this.shown = this.t; }
  start() { if (this.state === 'ready') this.go('ride'); }
  home() { this.sitAtFall = this.satClean = false; this.flightReason = this.flightCause = ''; clearFall(this.watch); this.watch?.resetMotion?.(); this.paused = false; this.fetch = this.gave = null; this.ride = null; this.plan = null; this.next = null; this.job = null; this.replay = null; this.go('home'); }
  pause(on = !this.paused) { if (this.state === 'ride' || !on) this.paused = on; }
  // Moves everything on by the time a frame took. input: { intent, update(dt, info, at) }; now: the page's clock in ms, so that each step gets the touches of its own moment. Returns how far the clock went.
  // Held down for long he, the board and the ski go by steps of LONG small ones: nobody sees more of a body that drifts deep in green water, and time that runs on quickly there (plunge.js) must not cost more than time that does not. Only what the sum itself knows decides it, never the picture or the camera: the same fall takes the same steps in the replay and in the film.
  get drifting() { return this.span > STEP; }
  drifts() { const B = this.body, w = this.ride?.wbs?.[3]; if (this.state !== 'over' || !B || !(B.hit > DRIFT.after) || this.lounging || this.fetch?.man) return false; return B.done || B.taken ? !!w?.ok && w.d < -DRIFT.deep : B.deep > DRIFT.deep && !B.bed; }
  advance(real, input, now = performance.now()) {
    if (this.paused || this.state !== 'ride' && this.state !== 'over') return 0; const from = this.shown ?? this.t; const still = this.state === 'over' && this.reason === 'shore' ? Math.exp(-(this.ashore += real || 0) / 0.3) : (this.ashore = 0, 1); /* on the beach the picture slows down and stops, or he would ride on up the sand */ this.left += Math.min(this.span > STEP ? DRIFT.longest : LONGEST, Math.max(0, real || 0)) * still; let n = 0; const was = this.state; while (this.left >= this.span - 1e-9) { this.left -= this.span; this.tick(input, now - 1000 * this.left); n++; if (this.state !== was) this.left %= this.span; /* he fell: that picture has enough to do, the tumble begins with the next. No step is left out, the clock only stands for them */ }
    { const f = Math.min(1, Math.max(0, this.left / this.span)); blendPose(this.pose, this.a, this.b, f); (this.fetch || this.gave)?.between(f); /* the ski with him */ } this.holdWing(); this.shown = Math.max(from, this.t - this.span + this.left);
    // atwork hides the plot canvas during a live fall. Advance only the
    // independent 3D marks here, at the very time Gear draws the body.
    if (this.watch && (this.state === 'over' || this.inFlight) && this.body) liveFall(this.watch, this.shown);
    return this.shown - from;
  }
  // The start planner and the live rider use the same release time. Only a rider
  // who stays prone needs the longer tow. Open water waits for the player's tap.
  nudge() {
    const P = this.plan, m = this.mode, lies = this.ride?.gear?.lies;
    if (!P || P.open || this.state !== 'ride' || m !== 'tow' && (m !== 'prone' || lies)) return false;
    return letGo(P, this.t, lies ? P.breaks + 2 - P.release : 0);
  }
  get rises() { return this.mode === 'prone' && !this.begun && !!this.plan && !this.plan.open; } // paddling for a wave: he will stand up by himself, so there is nothing to press
  // What the controls may know of the wave: which way it runs, how fast, and which side is still unbroken.
  // He is out over the back, or the ride ended with him on his feet some other way: the ride is counted, but he can still sit down on his board, for as long as he stands. Pressed too fast for it, he does it as soon as the board is slow enough
  sitsAfter() { return this.state === 'over' && this.reason === 'end' && this.mode === 'stand' && !!this.ride?.seats && !this.ride.lowers && !this.field.table && !this.sitting; }
  get lounging() { return this.choice.gear === 'lounger'; } // one who lies back on it has her hands free: hers.js
  run(P) { const w = this.wave ??= { dir: 0, speed: 0, open: 0 }; w.speed = P.crest; w.open = P.dir; return w; }
  tick(input, at) {
    const R = this.ride, I = this.hold, n = this.count, F = FIELDS.length, W = this.row, over = this.state === 'over', many = this.drifts() ? DRIFT.steps : 1, H = this.span = many * STEP, L = this.replay && this.replay.log, c = this.tell; let read = false; if (input?.parts) this.parts = input.parts; if (!over && !this.inFlight && this.log.length && n % EVERY === 0) this.moments.add(n, this.keep());
    if (this.choice.kind === 'wing') { const p = this.b.board.p, v = this.air(p[0], p[1] + 1.3, p[2], this.t, this.gale ||= V3()) || this.gale, m = this.blow, f = 1 - Math.exp(-STEP); if (n) { m[0] += (v[0] - m[0]) * f; m[1] += (v[2] - m[1]) * f; } else { m[0] = v[0]; m[1] = v[2]; } c.down = Math.hypot(m[0], m[1]) > 1 ? Math.atan2(m[1], m[0]) : NaN; c.tack = R.info.tack || c.tack; } // where the wind blows to, over the last second; also on the way back into a ride, where no thumb asks for it
    if (L) { if (!over && (n + 1) * F <= L.length) { for (let k = 0; k < F; k++) W[k] = L[n * F + k]; read = true; } }
    else if (input) { const q = this.b.board.q; c.heading = Math.atan2(2 * (q[0] * q[2] - q[1] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])); c.speed = R.info.speed || 0; if (this.choice.kind === 'wing') this.choice.stance = R.stance; /* he changed feet */ c.stance = this.choice.stance; c.water = R.info.waterSpeed; c.carries = R.info.carries; c.mode = this.does; c.flagged = flagged(R); c.wave = this.plan && !this.plan.open && (!this.plan.into || c.flagged) /* under the wing he needs its pull, and only then the wave drives him */ ? this.run(this.plan) : null; c.steers = !!R.tow && (R.tow.rides || !!this.field.table) && this.choice.kind === 'surf'; /* on a rope that is let go soon after, he only hangs */ c.behind = !!this.field.table && this.choice.kind === 'surf'; /* behind the boat it is open water, and still a wave he steers on: keeps() */ input.can?.(this.can()); const o = this.keeps(input.update(STEP, c, at) || input.intent); if (over && o.deed === 'sit' && this.sitsAfter()) this.sitting = true; this.thumb = input.ends ? Math.max(...input.ends.map(e => Math.abs(e.x) || 0)) : Math.abs(o.roll) || 0; /* the thumb itself: the controls cut the lean to what the speed carries */ const own = input.controls?.asked || o; if (this.begun && !over && own.roll * (this.plan?.dir || 0) > CLING.from && !(Math.abs(own.fore) > CLING.off)) { this.clung = this.t - this.clungAt < CLING.gap ? this.clung + STEP : STEP; this.clungAt = this.t; } if (!over) { for (let k = 0; k < NT; k++) W[k] = +o[THUMBS[k]] || 0; W[DEED] = Math.max(0, DEEDS.indexOf(o.deed ?? null)); for (let k = 0; k < DIALS.length; k++) W[NT + k] = o.assist ? +(o.assist[DIALS[k]] ?? (k > 3 ? 1 : 0)) || 0 : I.assist[DIALS[k]] ?? 1; const mode = input.thumbs?.returnMode;
      W[F - LEAN] = numberOf(o.asks, o.waits, o.riderCircle, o.pressFirst, o.smoothAim, mode ? mode==='even' : undefined, input.shoulder?.follow, input.pump?.separate, o.oneResponse); W[F - 2] = o.look ?? NaN; W[F - 1] = o.line ?? NaN; read = true; if (!W[ACT] && this.nudge()) W[ACT] = 1; } }
    if (read) for (let k = 0; k < F; k++) W[k] = Math.round(W[k] * FINE) / FINE + 0; // a hundredth of a pixel of the thumb's way: finer than any finger, and the code of the ride is a quarter as long
    if (read) { for (let k = 0; k < NT; k++) I[THUMBS[k]] = Number.isFinite(W[k]) ? W[k] : 0; I.deed = DEEDS[W[DEED]] ?? null; for (let k = 0; k < DIALS.length; k++) I.assist[DIALS[k]] = W[NT + k]; I.asks = wayOf(W[F - LEAN]); I.waits = waitsOf(W[F - LEAN]); I.riderCircle = riderCircleOf(W[F - LEAN]); I.pressFirst = pressFirstOf(W[F - LEAN]); I.smoothAim = smoothAimOf(W[F - LEAN]); I.oneResponse = oneResponseOf(W[F - LEAN]); I.look = Number.isFinite(W[F - 2]) ? W[F - 2] : null; I.line = Number.isFinite(W[F - 1]) ? W[F - 1] : null; } else { const asks = I.asks, waits = I.waits, riderCircle = I.riderCircle, pressFirst = I.pressFirst, smoothAim = I.smoothAim, oneResponse = I.oneResponse, held = over && this.choice.kind === 'surf' && this.mode === 'stand' && I.line !== null; neutral(I); Object.assign(I.assist, balance(flies(this.choice.kind))); if (held) { I.asks = asks; I.waits = waits; I.riderCircle = riderCircle; I.pressFirst = pressFirst; I.smoothAim = smoothAim; I.oneResponse = oneResponse; I.line = 0; } /* the ride is over and he still stands: as with the thumb let go, by the law he rode with. Without it he went on by the old rule for a line of his own, leaned on into his last turn and tipped over the rail in 40 of 50 rides over the back */ I.deed = null; for (let k = 0; k < NT; k++) W[k] = I[THUMBS[k]] || 0; for (let k = 0; k < DIALS.length; k++) W[NT + k] = I.assist[DIALS[k]] ?? 1; W[F - LEAN] = 0; W[F - 2] = W[F - 1] = NaN; }
    if (L && read) this.asked(I); if (!over && n < ROWS && this.log.length) {
      if (!L && input?.shoulder) this.hands.write(n, input.shoulder, input.pump);
      const event = this.replay?.lifts?.get(n);
      if (event) this.lifts.set(n,event);
      else if (!L && input?.thumbs && returnOf(W[F-LEAN]) !== undefined) {
        const j = input.thumbs.primary, a = input.thumbs.a[j].lift;
        if (a && a.part > 0 && a.part <= 1)
          this.lifts.set(n,[a.start * input.thumbs.flip[j], a.part]);
      }
      for (let k = 0; k < F; k++) this.log[n * F + k] = W[k];
    } // the ride is given the rounded 32 bit numbers, so that a replay is given exactly the same ones
    if (over) { if (this.sitting && this.mode === 'stand' && R.deed === 'sit') I.deed = 'sit'; this.wait += H; const deep = this.mode === 'swim' && R.wbs?.[3].ok && R.wbs[3].d < -0.8; if (this.wait > 4.2 && this.mode === 'swim' && !this.fetch && !deep) I.action = 1; /* held under he only wants up */ this.paddle(R, I); } // he swims to the board and climbs on, as long as the player looks on
    // While he is off the deck only his posture can change. The unmodified
    // input row above is replayable. Do not give the loose board any commands.
    if (this.inFlight) {
      if (I.deed === 'bail') requestAirBail(this.body);
      I.deed = null;
      I.action = 0;
    }
    // Read the offer before this step changes contact. A previous chance
    // to sit that has since gone away earns nothing on a later fall.
    const offered = !over && this.canSitDown && I.deed !== 'sit';
    const lowering = R.lowers;
    copyPose(this.a, this.b); measure(R, this.was); I.busy = this.lounging ? this.her.busy : 0; R.slack = many > 1 ? 2 : 1; if (R.tap !== this.watch?.tap) R.tap = this.watch?.tap; /* who looks on, see scope.js; again at each step, for an earlier moment that comes back brings the one of its time */ R.step(this.t, H, I); this.t += H; R.pose(this.b); if (this.body) this.carry(R); if (over && (this.fetch || this.gave)) this.ferry(R); for (let i = 0; i < 3; i++) this.vel[i] = (this.b.board.p[i] - this.a.board.p[i]) / H; if (this.lounging) { this.her.step(H, over ? 0 : I.hers, { vel: this.vel, begun: this.begun /* she comes with a full glass */, over: over || fallen(this.b.mode) }); this.her.write(this.b.rider); } this.count += many;
    // At 120 Hz the intervening step still shows the preceding 60 Hz
    // sample. Save it before dry contact can reset the live filter.
    if (this.count % SCOPE_STEPS) this.previousRail = this.railCue;
    if (over || R.mode !== 'stand' || R.tow || R.dry || !R.info.wetted) {
      this.railTips = this.railRaw = this.railCue = 0;
    } else if (this.count % SCOPE_STEPS === 0) {
      readRail(this, R, I, this.b.rider.feel?.[4] ?? 0, RAIL_EASE);
    }
    if (!over) this.watch?.take(this); const info = R.info; this.mode = this.b.mode;
    if (over) {
      if (this.verdict === 'pending') this.verdict = this.judgeExit();
      if (this.washing) this.watchTumble();
      if (this.watchingFeet) this.watchFeet(R);
      return;
    }
    if (this.inFlight) {
      const b = this.body;
      if (b.flight.landed || b.bed || b.done || b.taken) {
        const made = b.flight.made && !b.bed && !b.taken && !this.bones?.list.length;
        this.finishFall(made ? 'bail' : this.flightReason, made ? 'bail' : this.flightCause);
      } else this.replayAirBail(b);
      return;
    }
    // Confirm a real ride on the front before either kind of departure.
    if (!this.rodeFront && this.begun && R.mode === 'stand' && this.mode === 'stand' && this.choice.kind === 'surf' &&
        R.sight?.on && info.wetted && !R.dry && this.aheadOfWave(this.b.rider.com) > OVER.by) this.rodeFront = true;
    // A direct tap at separation is made after the last attached step.
    // Recreate the detached body first, just as for a live tap.
    if (this.replay?.bail === this.count && !fallen(this.mode)) return this.bail();
    this.top = Math.max(this.top, info.speed || 0); if (!this.begun && !(waits(R, this.mode, this.plan, this.t) || this.mode === 'kneel' || this.mode === 'swim')) { this.begun = true; this.since = this.t; } if (this.begun) { this.length = this.t - this.since; this.metres += Math.hypot(this.vel[0], this.vel[2]) * STEP; } this.pace += ((info.waterSpeed || 0) - this.pace) * STEP / 0.6; /* over the water, the last second or so */ { const S = R.sight; if (this.begun && this.mode === 'stand' && this.choice.kind === 'surf' && !this.plan?.open && S?.on && S.ahead > FLAT.by && Math.abs(R.headingNow()) < FLAT.nose) { this.flat += STEP; if (this.flat >= FLAT.long) { this.ran = this.flat; this.ranAt = this.t; } } else this.flat = 0; } this.stranded = this.begun && this.pace > 4 ? 0 : this.stranded !== null && this.pace < 2.5 ? this.stranded + STEP : this.stranded; /* s since the wave he had left him lying there */ if (info.tack) { if (this.side && info.tack !== this.side && this.pace > 4) { this.gybed = this.t; this.drew = 0; } this.side = info.tack; this.drew += I.sheet * STEP; } /* when the wing last changed sides under way, and how much he has pulled since */ this.fast = Math.max(info.speed || 0, this.fast * (1 - STEP)); { const q = this.b.board.q, off = Math.abs(Math.atan2(2 * (q[0] * q[2] - q[1] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2]))); this.uphill = off > UPHILL ? this.uphill + STEP : Math.max(0, this.uphill - STEP / 2); this.leapt = info.height > (this.choice.kind === 'surf' ? 0.25 : 1) ? 0.6 : Math.max(0, this.leapt - STEP); } this.leaned = Math.max(this.thumb, this.leaned * (1 - STEP)); // how far a thumb went sideways in the last second or so
    if (fallen(this.mode)) {
      this.sitAtFall = offered && (info.reason === 'slow' || R.reason === 'lost balance');
      return this.end(info.reason || 'water');
    }
    const p = this.b.board.p, slow = (info.waterSpeed || 0) < 1.4 && this.begun; this.idle = slow && this.choice.kind !== 'wing' ? this.idle + STEP : 0;
    // The displayed pose says sit halfway down. Wait for the completed
    // descent, with boat, shore and fall checks still in effect.
    const seated = lowering && R.mode === 'sit';
    if (!R.lowers && !seated) {
      if (this.idle > (lies(R) && !R.gear.lies.child ? 8 : 2.5)) /* lying he may wait for the wave and kick */ return this.end('end'); if (this.isOver(R)) return this.end('end', 'end'); if (this.leftBehind()) return this.end('end', 'behind');
    }
    if (this.hitsBoat()) { R.fall('boat'); R.pose(this.b); this.mode = this.b.mode; return this.end('boat'); } if (this.swims()) return this.end('end'); if (this.becalmed(info)) return this.end('end', 'calm'); if (this.begun && p[1] - this.field.bottom(p[0], p[2]) < 0.45) return this.end('shore');
    if (seated) {
      this.satClean = true;
      return this.end('end', 'end');
    }
  }
  // Whoever surfs with his body alone can swim on for ever: once the wave has gone from under him (glide 0) and he is this slow over the ground for this long, his ride is over. A lull on the wave is faster (docs/CONTROLS.md, "When a body surfer's ride is over")
  // The same with a wing in too little wind: with full help he does not even fall, and drifts for minutes. Only with full help: whoever rides without it may wait for a gust as long as he likes
  becalmed(info) { const slow = this.begun && this.hold.assist[DIALS[0]] >= 1 && this.choice.kind === 'wing' && this.mode === 'stand' && Math.abs(this.field.s?.wind ?? 99) < CALM.wind && (info.speed || 0) < CALM.under; this.lull = slow ? this.lull + STEP : 0; return this.lull > CALM.secs; }
  // Behind the boat, with the help of Learn or Helped: he keeps his place in the pocket by himself (pocket.js), and the thumb moves that place. It goes into the log like a thumb, so a replay needs nothing of this.
  // Behind the ski, with the same help: the thumb is a place beside it (ropeline.js). In the log like a thumb
  aside(o) { const R = this.ride, w = R.tow; if (!w?.rides || this.choice.kind !== 'surf' || !(o.assist?.B >= 0.5) || o.line == null || o.look !== null) return o; const q = this.beside_ = stands(this.rope_, R); if (!(this.t - (q.t ?? -9) < 0.1)) q.to = 0; q.t = this.t; const own = this.own_ ||= { assist: null }; Object.assign(own, o); own.assist = o.assist; this.wish = o.line * eases(this.plan.release - this.t, q); this.wished = this.t; own.line = beside(q, this.wish, STEP); own.roll = 0; return own; }
  // On the rope: does the wave have him already? From the water under his board and his own speed, never from the clock. For a word in time: nothing in the ride asks for it
  lifted() { const w = this.lift_ ||= { t: NaN, since: 0, slope: 0, rise: 0, at: [0, 0, 0], out: new Float64Array(16) }, P = this.plan; if (this.state !== 'ride' || !this.ride.tow || !P || P.open || !this.field.contactMany) { w.t = NaN; return false; } const b = this.b.board.p, v = this.vel, h = this.t - w.t, fresh = !(h >= 0 && h < 0.5); w.at[0] = b[0]; w.at[1] = b[1] + 0.3; w.at[2] = b[2]; this.field.contactMany(w.at, this.t, w.out, 1, 0.5); const C = CONTACT, s = (w.out[C.nx] * v[0] + w.out[C.nz] * v[2]) / (Math.hypot(v[0], v[2]) || 1) / (w.out[C.ny] || 1), k = fresh ? 1 : 1 - Math.exp(-h / LIFT.secs); w.slope += (s - w.slope) * k; w.rise += (w.out[C.v] - w.rise) * k; w.t = this.t; if (fresh || !lifts(v[0], P.crest, w.slope, w.rise)) w.since = this.t; return this.t - w.since > LIFT.holds; }
  // The same looked at from outside, in a replay: only for the gauge, the ride knows nothing of it. A line of just 0 from the start is a log from before there was a place beside the ski; on the way from one side to the other it is 0 for one step, and then his place is still looked at: left out, the ring stood still for that step
  asked(I) { const R = this.ride; if (!R.tow?.rides || this.choice.kind !== 'surf' || !(I.assist.B >= 0.5) || I.line === null || !I.line && !(Math.abs(this.t - (this.wished ?? -9)) < 0.1) || I.look !== null) return; const q = this.beside_ = stands(this.seen_ ||= {}, R); this.wish = thumbOf(q, I.line, STEP, Math.abs(this.t - q.t - STEP) < STEP / 2); q.t = this.wished = this.t; }
  // For the gauge on the rim: on the rope the dot is what the thumb asks for, and the arc how far out beside the ski he is. Near the end the lean he needs goes the other way, but that is the rope bringing him in, not the thumb
  get gauge() { const c = this.ride?.info.carve || null; if (!c || !this.ride.tow?.rides || this.t - (this.wished ?? -9) > 0.1) return c; const g = this.gauge_ ||= {}; g.got = this.beside_.off / this.beside_.out; g.full = 1; /* both are shares of the way out: how hard he could turn has no part in it, and it jumps as he goes from one rail to the other */ g.hold = null; g.ask = this.wish; g.least = this.beside_ === this.seen_ && !this.seen_.told; /* a replay, and he leans as far as he may: the thumb was so far out or further (thumbs.js knows more) */ return g; }
  keeps(o) { const F = this.field, R = this.ride; if (R.tow?.rides) return this.aside(o); if (!F.table || this.choice.kind !== 'surf' || !(o.assist?.B >= 0.5) || this.mode !== 'stand' && this.mode !== 'tow') return o; const p = F.inBoat(R.X[0], R.X[2], this.t, this.spot_ ||= [0, 0]), { c, s } = F.run, q = F.side, h = R.headingNow() - F.run.heading, w = this.who_ ||= {}; w.a = p[0]; w.e = p[1]; w.va = c * R.V[0] + s * R.V[2] - F.boat(this.t).v; w.ve = q * (c * R.V[2] - s * R.V[0]); w.heading = q * Math.atan2(Math.sin(h), Math.cos(h)); w.bank = q * (R.info.bank || 0); felt(w, travel(o.line || 0) * q, this.t - (w.t ?? this.t), pocketOf(R.gear.board, F.load)); if (R.tow) w.held = w.run = w.late = 0; /* on the rope the thumb is a place and no more: held on, it does not take him into the boat */ w.t = this.t; const own = this.own_ ||= { assist: null }; Object.assign(own, o); own.assist = o.assist; return pocket(own, w, q, pocketOf(R.gear.board, F.load)); }
  // s until the nose of his board meets the platform, if he goes on as he does now; 9 when he does not. For a word in time, nothing else
  nearsBoat() { const F = this.field, R = this.ride; if (!F.table || this.mode !== 'stand') return 9; const b = this.b.board.p, { c, s } = F.run, h = R.headingNow(), l = (R.gear.board?.length || 1.5) * 0.45, [a, e] = F.inBoat(b[0] + l * Math.cos(h), b[2] + l * Math.sin(h), this.t, this.spot_ ||= [0, 0]), va = c * R.V[0] + s * R.V[2] - F.boat(this.t).v, ve = F.side * (c * R.V[2] - s * R.V[0]), left = Math.max(0, HULL.back - a) / Math.max(0.05, va); return left < looks(F.load) && Math.abs(e + ve * left) < HULL.half + 0.3 ? left : 9; }
  // The nose of his board or he himself against the platform or the hull: nobody rides through a boat
  hitsBoat() { const F = this.field, R = this.ride; if (!F.table) return false; const b = this.b.board.p, m = this.b.rider.com, h = R.headingNow(), l = (R.gear.board?.length || 1.5) * 0.45, at = this.spot_ ||= [0, 0], hit = (x, z) => { F.inBoat(x, z, this.t, at); return at[0] > HULL.back && at[0] < HULL.front && Math.abs(at[1]) < HULL.half; }; return hit(b[0] + l * Math.cos(h), b[2] + l * Math.sin(h)) || hit(m[0], m[2]); }
  leftBehind() { const F = this.field; if (!F.table || !this.begun) return false; const [a, e] = F.inBoat(this.b.board.p[0], this.b.board.p[2], this.t, this.spot_ ||= [0, 0]); this.left_ = a < GONE.back || a > GONE.front || Math.abs(e) > GONE.out ? this.left_ + STEP : 0; return this.left_ > GONE.secs; }
  // Out over the back on his feet. past: s on end behind the crest, -1 until he has been in front of it (who starts from behind is still on his way in) and again after a jump.
  isOver(R) {
    const S = R.sight, sees = this.begun && this.choice.kind === 'surf' && (this.mode === 'stand' || this.mode === 'sit') && !this.plan?.open && S?.on, back = sees && S.ahead < -OVER.by, h = this.past;
    this.past = !sees ? Math.min(h, 0) : !back ? 0 : h < 0 || h === 0 && S.ahead < -OVER.jump && !this.behind ? -1 : R.info.height > OVER.air ? 0 : h + STEP; this.behind = back && this.past >= 0; if (!(this.past > OVER.secs)) return false; if (!(this.near().white > OVER.white)) return true; this.past = 0; return false;
  }
  // The water near him: how broken it is at most, 0 to 1, and how far it stands over his middle, m
  near() { const c = this.b.rider.com, b = this.b.board.p; let white = 0, over = 0; for (const [x, z] of NEAR) for (const s of this.field.layers(b[0] + x, b[2] + z, this.t)) if (Math.abs(s.y - c[1]) < 4) { white = Math.max(white, s.turbulence || 0); over = Math.max(over, s.y - c[1]); } return { white, over }; }
  swims() { const slow = this.begun && this.ride.gear?.lies?.body && this.b.rider.glide === 0 && Math.hypot(this.vel[0], this.vel[2]) < SWIMS.under; this.adrift = slow ? this.adrift + STEP : 0; return this.adrift > SWIMS.secs; }
  // What to say about it, beside the ride's own reason, which knows the body and not the wave: white water over him is that, whatever tipped him; without speed on a wave it has left him behind; whoever turned so far that he pointed at the crest was thrown by it, not by a landing or a lean; and water over him that is not white is no white water.
  get clinging() { return this.choice.kind === 'surf' && !this.plan?.open && this.clung > CLING.long && this.t - this.clungAt < CLING.ago && this.length < CLING.early; } // he held his thumb along the wave without a break until it was over: that takes him up and out over the back
  get flatly() { return this.ran > 0 && this.t - this.ranAt < FLAT.ago && !['shore', 'reef', 'bail', 'boat'].includes(this.reason); } // he ran straight on the flat until he had no speed left, whatever tipped him in the end
  causeOf(reason) {
    // On a tow he can be standing and riding long before the free-ride
    // clock starts. Only an actual catch before he left counts.
    const caught = (reason === 'nose' || reason === 'launch') && this.ride?.caughtNose;
    if (!this.begun) return caught ? 'pearl' : reason;
    if (reason === 'shore' || reason === 'reef' || reason === 'bail') return reason; const wave = !!this.plan && !this.plan.open, { white, over } = this.near();
    if (white > 0.3 && (reason === 'swept' || reason === 'legs' && this.leapt < 0.1 || over > 0.8 && white > 0.6)) return 'swept'; /* legs fold when the foam hits, too: no hard landing */
    if (caught) return 'pearl';
    if (wave && this.stranded > 3) return 'behind'; /* whichever wave tips him now, that one was not his */ if (wave && this.uphill > 0.15 && this.leapt < 0.1 && TURNED.has(reason)) return 'crest'; if (wave && (reason === 'end' || this.pace < 2)) return 'behind'; return reason === 'swept' ? 'under' : reason;
  }
  // He leaves the board on purpose, now. What he does then: bail.js. Nothing happens unless he is riding. move: one of MOVES, only to look at it from the console.
  bail(move = null) {
    if (this.inFlight) {
      if (this.state !== 'ride' || !requestAirBail(this.body)) return null;
      this.off = this.count;
      return this.body;
    }
    const R = this.ride; if (this.state !== 'ride' || !R || R.mode === 'swim' || R.lost) return null; measure(R, this.was); R.fall('bailed'); this.off = this.count; R.pose(this.b); this.asks = move; this.end('bail'); this.asks = null; return this.body; }
  // A jump that the ride made itself, for the held button, is in the log as that button: only bail() is told apart (off), or a replay would do it twice.
  // From here to the moment he floats he is no point any more but a body (rag.js), willed or not; the ride keeps the board and the leash and is told where he is.
  leave(willed) { const R = this.ride; if (!knows(R)) return; const { size = 1, gentle = false, rests = '' } = this.falls; this.bones = this.body = null; this.body = createBail({ state: stateOf(R, this.b, { stance: this.choice.kind === 'wing' ? R.stance : this.choice.stance, was: this.was, size, gentle, rests }), sea: this.sea, t: this.t, willed, move: this.asks, down: this.lee() }); { const P = this.plan || {}, B = this.body.saw; this.bones = createBones({ seed: hash(JSON.stringify(this.where || this.field.key), P.wave ?? 0, Math.round((P.t || 0) * 120), this.count), hard: GROUND[this.field.key] || 'reef', vest: B.vest > 100, gentle, mass: B.board || 6 }); } /* what breaks: it only looks (bones.js) */ this.feel(R); this.b.mode = this.mode = 'fallen'; }
  feel(R) { const B = this.body; R.tie = B.done || B.taken ? null : B.tie; /* where his ankle pulls on the leash */ if (R.extBoard && !R.gear.lies?.body) for (let i = 0; i < 3; i++) R.extBoard[i] = B.done ? 0 : B.back[i] / this.span; } // his feet and his bumps on the board, in its next step
  lee() { const c = this.b.rider.com, w = this.air(c[0], c[1] + 1, c[2], this.t, [0, 0, 0]) || [0, 0, 0], l = Math.hypot(w[0], w[2]); return l > 0.5 ? [w[0] / l, 0, w[2] / l] : null; } // where the wind blows to
  carry(R) { const B = this.body, b = this.b, g = R.gear.board, own = R.gear.lies?.body /* body surfing: the ride's hull is he himself and goes where he goes */; if (B.taken || B.done && (own || !this.tossed(R))) return; if (!R.leash) B.saw.leash = false; /* it broke: nothing pulls on his ankle any more, also when the next wave takes him */ this.bones.before(B.body);
    const from = B.leave && B.phase === 'push' ? this.a.board : null;
    B.step(this.t - this.span, this.span, own ? null : {
      p: (from || b.board).p, deck: (from || b.board).deck, q: (from || b.board).q,
      v: R.V, org: R.org, long: g.length, wide: g.beam,
      w: from ? [0, 1, 2].map(i => R.R[3 * i] * R.W[0] + R.R[3 * i + 1] * R.W[1] + R.R[3 * i + 2] * R.W[2]) : undefined,
      end: from ? b.board : undefined
    });
    if (!B.done) this.bones.after(B.body, this.span); this.feel(R); for (let i = 0; i < 3; i++) { if (own) { const d = B.com[i] - b.rider.com[i]; R.X[i] += d; b.board.p[i] += d; b.board.deck[i] += d; R.V[i] = R.Vr[i] = B.v[i]; R.Xr[i] += d; b.rider.com[i] = B.com[i]; } else R.Xr[i] = b.rider.com[i] = B.com[i]; R.Vr[i] = B.v[i]; } if (!B.done) b.mode = 'fallen'; }
  // White water over whoever swims there already: he is a body again. Not while he holds his board or the sled. Looked at 30 times a second.
  tossed(R) { if (this.span === STEP && this.count & 3 || R.mode !== 'swim' || R.hug || this.fetch?.man || this.reason === 'shore') return false; const c = this.b.rider.com, o = this.wash ||= {}; o.body = o.free = true; o.mild = !!this.falls.gentle; this.ocean.water(c[0], c[1], c[2], this.t, o); if (!(o.wet && o.rough > TOSSED * (o.mild ? 1 : lesser(c[1] - o.d - this.ocean.bed(c[0], c[2])))) && !(this.field.layers && this.field.layers(c[0], c[2], this.t).some(l => l.up === false && Math.abs(l.y - c[1]) < 3) /* the lip has him */)) return false; this.body.again(this.t - this.span, c.map((x, i) => x - R.Vr[i] * this.span) /* where he was before this step: the body takes it now */, R.Vr); return true; }
  // Every ride ends here and nowhere else: reason, length (s), metres and top (m/s) are then known.
  end(reason, cause) {
    // Freeze the cause at separation. Losing the board and landing in
    // the water are different events. Never spawn a second body on impact.
    const why = cause || this.causeOf(reason);
    if (fallen(this.b.mode)) {
      this.leave(reason === 'bail');
      const b = this.body, R = this.ride;
      if (b && R?.reason === 'lost balance') keepBalance(b, R, this.span);
      if (b && R && b.saw.kind === 'surf' && (b.saw.mode === 'stand' || b.saw.mode === 'tow') &&
          !R.info.wetted && b.saw.drop > 0 && why !== 'pearl' && why !== 'swept' &&
          (reason === 'rail' || reason === 'launch' || reason === 'legs' || reason === 'slip' || reason === 'flip')) {
        this.flightReason = reason;
        this.flightCause = why;
        b.flight = { landed: false, effort: 0, error: Infinity, made: false };
        this.replayAirBail(b);
        return;
      }
    }
    this.finishFall(reason, why);
  }
  finishFall(reason, cause) {
    this.flightReason = this.flightCause = '';
    this.reason = reason; this.stop = this.count; this.cause = cause; this.wait = 0; this.beginExit(); if (this.skis && this.choice.start === 'tow' && fallen(this.b.mode) && this.plan && !this.plan.open) this.fetch = createFetch(this.field, this.plan.dir || 1); this.go('over'); }
  // Lying on his board again he paddles back out to where he started (lineup.js), again and again.
  paddle(R, I) {
    R.rests = 0; const P = this.plan, m = this.mode; if (!P || P.open || this.fetch || this.choice.kind === 'wing' || R.gear.lies?.body || this.reason === 'shore' || this.body && !this.body.done && !this.body.taken) return;
    if (m !== 'prone') { if (this.lineup) R.extBoard.fill(0); if (m !== 'swim') return; } /* his arms are off it */ const L = this.lineup ||= createLineup(this.field, { x: P.start.x - 0.5 * this.scout.size - 8, z: P.start.z }, { reach: this.scout.reach });
    if (m === 'prone') L.step(this.span, this.t, R, this.b.board, I); else if (I.action && !L.swim(this.span, this.t, R, this.b.board)) I.action = 0;
  }
  // The ski and its sled (fetch.js). On the sled he goes where it goes. The moment he takes hold he slips the leash off: nobody is driven through white water with a board on his ankle. The board stays where it is and the sea takes it, and the hull pushes it aside if it lies in the way.
  ferry(R) { const B = this.body, b = this.b, c = b.rider.com, him = this.him ||= { p: V3(), floats: false, eye: null }; copyV(him.p, c); him.floats = this.mode === 'swim' && b.mode === 'swim' && (!B || B.done || B.taken) && this.wait > 3; him.eye = this.eye; him.board = R.gear.lies?.body ? null : b.board.p; const F = (this.fetch || this.gave).step(this.span, this.t, him); if (this.gave) { if (F.again && !R.hug) { F.back(); this.fetch = F; this.gave = null; R.extBoard?.fill(0); } return; } /* the driver sees him again: he comes, unless he has his board */ if (F.man) R.leash = false; /* washed off the sled he swims without a board */ if (F.p && b.mode !== 'prone' && !R.gear.lies?.body) this.nudged(R, F); /* also while it still hangs on his ankle: a ski does not drive through a board */ if (!F.man) { if (R.leash && (F.gives || b.mode === 'prone' && F.phase === 'post')) { F.off(F.gives || 'board'); this.gave = F; this.fetch = null; } /* the driver has lost him, or sees him stand, or on his own board: he swims to his board after all */ return; } for (let i = 0; i < 3; i++) { R.Vr[i] = (F.man[i] - c[i]) / this.span; R.Xr[i] = c[i] = F.man[i]; } b.mode = 'swim'; }
  // Ski and sled against the loose board: a push sideways, out of the hull (3.9 m behind the middle of the ski to 1.6 m before it), as a soft bumper gives it.
  nudged(R, F) { const p = this.b.board.p, q = this.b.board.q, c = Math.cos(F.h), s = Math.sin(F.h), E = R.extBoard, half = R.gear.board.length / 2, X = [1 - 2 * (q[1] * q[1] + q[2] * q[2]), 2 * (q[0] * q[2] - q[1] * q[3])]; let far = 0; const way = (p[2] - F.p[2]) * c - (p[0] - F.p[0]) * s < 0 ? -1 : 1; /* to the side on which the middle of the board lies, also when it lies across the ski */ if (!this.body || this.body.done || this.body.taken) E.fill(0); /* while he tumbles his own pull is in it, new in every step */ for (let k = -2; k <= 2; k++) { const x = p[0] + X[0] * half * k / 2 - F.p[0], z = p[2] + X[1] * half * k / 2 - F.p[2], a = x * c + z * s, l = z * c - x * s, d = 0.85 - way * l; if (a > -3.9 && a < 1.6 + 0.15 * Math.max(0, F.v) && d > far && Math.abs(p[1] - F.p[1]) < 1) far = d; } if (!far) return; const n = [-s * way, c * way], v = (R.V[0] - c * F.v) * n[0] + (R.V[2] - s * F.v) * n[1], top = 60 + 8 * Math.max(0, F.v), f = R.mb * Math.min(top, Math.max(0, top * far - 8 * v)); /* the faster the bow comes, the harder it throws the board aside */ E[0] += f * n[0]; E[2] += f * n[1]; }
  // ---- for looking into a ride again (never a test of right or wrong): the inputs of every step, with where it began ----
  // The laws he steered by in this ride, [[s from its start, id], ...], one more for each change on the way
  laws() { const F = FIELDS.length, n = Math.min(this.state === 'over' ? this.stop : this.count, ROWS), L = [];
    for (let i = 0; i < n; i++) {
      const value = this.log[i * F + F - LEAN], id = wayOf(value);
      const trial = riderCircleOf(value), pressure = pressFirstOf(value), smooth = smoothAimOf(value), even = !!returnOf(value), follow = !!followShouldersOf(value), pump = !!separatePumpOf(value), steady = oneResponseOf(value), last = L.at(-1);
      if (lawOf(id) && (last?.[1] !== id || !!last[2] !== trial || !!last[3] !== pressure || !!last[4] !== smooth || !!last[5] !== even || !!last[6] !== follow || !!last[7] !== pump || !!last[8] !== steady)) {
        const at = +(i * STEP).toFixed(1);
        L.push(steady ? [at, id, trial, pressure, smooth, even, follow, pump, true] : pump ? [at, id, trial, pressure, smooth, even, follow, true] : follow ? [at, id, trial, pressure, smooth, even, true] : even ? [at, id, trial, pressure, smooth, true] : smooth ? [at, id, trial, pressure, true] : pressure ? [at, id, trial, true] : trial ? [at, id, true] : [at, id]);
      }
    }
    return L;
  }
  record() { const F = FIELDS.length, n = Math.min(this.state === 'over' ? this.stop : this.count, ROWS), b = new Uint8Array(this.log.buffer, 0, n * F * 4); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return this.hands.keep({ fields: FIELDS, ...(this.lifts.size && { lifts: this.keptLifts(n) }), help: this.helps.map(h => [...h]), choice: { ...this.choice }, place: this.where, plan: { ...this.plan, breaks: this.plan?.breaks, start: { ...this.plan?.start } }, steps: n, bail: this.off, log: btoa(s) }, n); }
  play(r) { const s = atob(r.log), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); this.set(r.choice); this.plan = { ...r.plan }; if (this.plan.until === null) this.plan.until = Infinity; this.replay = { log: new Float32Array(b.buffer), bail: r.bail ?? null, lifts: new Map(r.lifts) }; this.place(this.plan.start, this.plan.t); const raw=HandTrace.of(r); if (raw) this.hands = raw.before(this.replay.log.length / FIELDS.length); this.helps = (r.help || []).map(h => [...h]); this.go('ready'); this.start(); }
}
