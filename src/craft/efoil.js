// The e-foil: the surf foil of src/ride/ with a heavier board and a propeller at the mast. Everything of the ride is the ride's own: hull, foil, legs, balance. New is one force, the thrust, at the place of the screw,
// and what the rider makes of it: he feels how hard it pushes and leans for it, and his reflexes were learned with the motor running.
import { Ride, learned as known } from '../ride/index.js'; import { learn, learnSteps, LEVEL, KNEEL } from '../ride/reflex.js'; import { G, clamp, smooth } from '../ride/math.js'; import { Motor, MOTORS } from './prop.js'; import { Controls } from '../input/controls.js';
import { REFS } from '../ride/reflex.js';
import { TUNED } from '../ride/rider.js';
import { EFOILS, sizeKey } from './efoil-size.js';
export { EFOILS };
const THROUGH = { at: 0.11 /* m behind the mast, the disc */, up: 0.10 /* m over the fuselage */ }; // the disc of the screw, from the mast and the fuselage
// Only the rider's estimates lag, never the throttle. Times in seconds, rise in multiples of the support speed.
export const HAND = { knows: 0.25, feels: 0.3, rise: 1.2 };
const proneInput = request => clamp(request / 0.2, -1.7, 1.7);
// Deck contact estimates in metres relative to the stance centre. Front sole forward, rear knee aft.
// The rear shin trails along the board. The patch widens to two soles as he extends.
const PLANT = { front: 0.30, rear: -0.14, across: 0.04, half: 0.07, lifted: 0.62 };
export function efoilOf(g) {
  const id = typeof g === 'string' ? g : g?.set, set = sizeKey(id);
  return { ...EFOILS[set], ...(typeof g === 'object' ? g : null), set };
}
export class EFoil extends Ride {
  constructor(o) { const { trained = true, later = false } = o, own = efoilOf(o.gear); super({ ...o, kind: 'surffoil', gear: own, trained: false, later: true }); this.gear.motor = own.motor; this.motor = new Motor(MOTORS[own.motor]); this.trigger = this.push1 = 0; this.gives = this.takes = 0; this.lessons = !trained;
    const f = this.foil, d = f.f.mast, x = f.mastX - THROUGH.at, y = f.at[1] + THROUGH.up; this.screw = [x, y];
    this.lever = this.deck - y; if (trained) { const t = learn(this, EFoil), own = L => Object.assign(L.map(e => ({ ...e, at: e.at.map(a => Float64Array.from(a)) })), { rise: (L).rise * HAND.rise, foot: (L).foot, low: (L).low, ...((L).cross && { cross: own((L).cross) }) }); this.table = own(t); this.stances = [this.table, this.table.cross].flatMap(L => (L || []).flatMap(e => e.at)); } if (!later) this.reset({}); }
  *resetting(o) { this.motor?.reset(); this.disarmed = o?.start === 'swim'; this.pressure = [0, 0];
    this.contact.fill(0);
    this.expected = this.command = this.feedback = this.feed = this.normal = this.along = this.across = this.shiftWant = this.shiftCan = 0;
    this.dragNow = this.plantX = this.wish = this.pending = this.trigger = this.push1 = this.gives = this.takes = 0; this.stand0(0); if (o?.speed > 2 && (o.start === 'stand' || o.start === 'kneel' || o.start === 'ride')) { this.trigger = 0.45; this.motor.n = Math.min(this.motor.m.top, o.speed / (0.8 * this.motor.m.D * this.motor.m.J0)); this.gives = this.takes = 150; } /* who starts under way has the motor running */ return yield* super.resetting(o); }
  // The screw: along the board, at its own depth. While he learns, the motor always gives just what holds the speed: a steady run is one with the power on.
  thrusts(dt) {
    const { F, screw: [x, y], foil: f, sheet: S, vb: V, wb: W } = this, u = this.flow[2], h = S[3] - (S[0] * x + S[1] * y), D = this.motor.m.D, wet = clamp(0.5 + h / D, 0, 1);
    if (this.lessons) { const up = this.R[3] / Math.max(0.5, this.R[4]) /* nose up: along the water, not along the board */; const T = -(F[0] - up * F[1]) ; this.push(x, y, 0, T, 0, 0); this.gives = T; return; }
    const U = V[0] - W[2] * y - u[0];
    // The last solved reaction, before Ride clears the wrench for this step.
    this.normal = -this.T.feet[1]; this.along = -this.T.feet[0]; this.across = -this.T.feet[2];
    this.expected = this.motor.step(dt, this.trigger, U, wet, u[3], this.r.lag ?? TUNED.LAG);
    const T = this.motor.step(dt, this.trigger, U, wet, u[3]); this.gives += (T - this.gives) * Math.min(1, dt / HAND.knows);
    this.command = this.commandChange();
    this.push(x, y, 0, T, 0, 0);
  }
  expected = 0; command = 0; feedback = 0; feed = 0;
  normal = 0; along = 0; across = 0; shiftWant = 0; shiftCan = 0;
  // Simple first-order anticipation. He knows his own trigger. Estimate the
  // mean increment over his response time as half the gap from felt to forecast.
  // With zero here the same learned feedback alone drives the same physical ride.
  commandChange() { return 0.5 * (this.expected - this.gives); }
  anticipate(ask) {
    this.feedback = ask;
    const N = this.normal;
    if (!(N > 0) || !this.command) { this.feed = this.shiftWant = this.shiftCan = 0; return ask; }
    // The board must carry his share of the acceleration through the deck.
    // A lateral reaction already uses part of the grip available for that.
    const limit = Math.sqrt(Math.max(0, ((this.wax ?? 0.9) * N) ** 2 - this.across ** 2));
    const pull = clamp(this.along + this.command * this.mr / (this.mr + this.mb), -limit, limit);
    // Incremental nose-up moment at the screw plus shear at deck height.
    // How far forward would the normal reaction have to move to oppose it?
    this.shiftWant = (-this.screw[1] * this.command + this.deck * (pull - this.along)) / N;
    const delta = this.shiftCan = clamp(this.shiftWant, this.supportX(false) - this.u[0], this.supportX(true) - this.u[0]);
    // The weight has to move with that pressure and lean into the acceleration.
    // Apply the existing fore-aft gains to that target change (lean, pressure).
    // A positive target can first require unloading the front foot to move forward.
    const lean = Math.atan2(pull, N) - Math.atan2(this.along, N), c = this.refs;
    this.feed = delta + Math.max(0.7, this.skill) * (c[REFS + 4] * (delta / this.legNow + lean) + c[REFS + 8] * delta);
    return ask + this.feed;
  }
  // A push low down lifts the nose, the more so the harder it is over the drag: he puts his weight forward for it, as he would lean into a pull. All his trained stances move forward by it.
  stand0(to) { const d = to - (this.leant_ || 0); if (!this.stances || !d) return; this.leant_ = to; const done = new Set(); for (const a of this.stances) if (!done.has(a)) { done.add(a); a[8] += d; } }
  fall(why) {
    super.fall(why);
    // Release the drive at separation. The screw keeps its angular momentum and freewheels in the flow.
    this.disarmed = true; this.pending = this.wish = this.trigger = this.asked.sheet = this.motor.watts = 0;
    this.order = null;
    this.info.request = this.info.trigger = this.info.watts = 0; this.info.cut = 1;
  }
  get planting() { return this.mode === 'popup' && this.fromMount === 'prone' && !this.down; }
  get standingUp() { return this.mode === 'popup' && this.fromMount === 'kneel' && !this.down; }
  get knee() { return this.mode === 'kneel' ? 1 : this.standingUp ? 1 - smooth(KNEEL, PLANT.lifted, this.ell) : 0; }
  // Match the hand stroke to the shared transfer at UP (0.55 s in rider.ts).
  get rise() { return this.planting ? this.since * 0.8 / 0.55 : super.rise; }
  legAt(crouch) { return this.planting ? KNEEL : super.legAt(crouch); }
  get deed() {
    if (this.disarmed || this.bailing) return null;
    if (this.mode === 'prone') return this.pending < 2 ? 'stand' : null;
    if (this.planting || this.mode === 'kneel') return this.pending ? null : 'stand';
    return super.deed;
  }
  tidy(i) {
    const o = super.tidy(i);
    if (o.deed === 'stand') { this.order = null; if (this.deed === 'stand') this.pending++; }
    this.wish = o.sheet = this.disarmed ? 0 : o.sheet;
    return o;
  }
  press1(I) {
    // Only consume a tap when the underlying support can actually change. No timeout.
    if (!this.order && this.pending && super.deed === 'stand') { this.pending--; this.order = 'stand'; }
    super.press1(I);
  }
  soles(o) {
    super.soles(o);
    const k = this.planting ? 1 : this.knee;
    if (!k) return o;
    const p = PLANT, x = this.org[0] + this.footBase + (this.planting ? this.plantAt() : this.plantX);
    for (let i = 0; i < 2; i++) {
      const a = o[i];
      a[0] += k * (x + (i ? p.rear - 0.40 : p.front) - a[0]);
      a[1] += k * (this.deck - a[1]);
      a[2] += k * (this.stance * (i ? p.across : -p.across) - a[2]);
    }
    return o;
  }
  plantAt() { return clamp(this.u[0], 0, 0.24); } // gather the foot under the weight, within a step of cruise trim
  supportX(front) {
    const x = front ? this.reach : -this.reach;
    const end = this.gear.board.length / 2 - 0.06;
    return clamp(this.shift + x + this.knee * ((front ? PLANT.front : PLANT.rear) - x), -end - this.footBase, end - this.footBase);
  }
  // Centres across the deck at the rear (0) and front (1), half contact
  // widths in metres. The planted stance opens to two feet across the deck.
  supportSide(p) { return (1 - 2 * this.knee) * this.stance * PLANT.across * (2 * p - 1); }
  supportHalf() { return 0.13 + this.knee * (PLANT.half - 0.13); }
  limitSupport() {
    const k = this.knee;
    // A planted foot and knee cannot shuffle. The leg solve uses this same pressure point for both bodies.
    if (k) { this.shift = this.plantX; this.tread = this.treadWas = 0; }
    const u = this.u, back = this.supportX(false), front = this.supportX(true);
    this.pressure[0] = u[0]; this.pressure[1] = u[1];
    u[0] = clamp(u[0], back, front);
    const mid = this.supportSide((u[0] - back) / (front - back)), half = this.supportHalf();
    u[1] = clamp(u[1], mid - half, mid + half);
  }
  // Leg forces F use a basis that tilts with the rider. Coulomb friction acts
  // in the deck plane. kin.c contains the same three axes in board coordinates.
  contact = [0, 0, 0];
  footContact(F, top) {
    const [a, b, c] = this.stem.c, ask = this.contact, z = this.slide;
    for (let i = 0; i < 3; i++) ask[i] = a[i] * F[0] + b[i] * F[1] + c[i] * F[2];
    const [x, y, side] = ask, shear = Math.hypot(x, side), grip = (this.wax ?? 0.9) * y;
    if (y <= 0) F.fill(0);
    if (y > 0 && shear > grip) {
      const q = grip / shear;
      for (let i = 0; i < 3; i++) {
        const d = this.stem.c[i];
        F[i] = d[1] * y + q * (d[0] * x + d[2] * side);
      }
      // Respect leg strength even when limiting shear removes an opposing force.
      if (F[0] <= 0) F.fill(0);
      else if (F[0] > top) { const scale = top / F[0]; for (let i = 0; i < 3; i++) F[i] *= scale; }
      z[0] += (shear - grip) / this.mr * this.h;
      z[1] += z[0] * this.h;
    } else { z[0] = 0; z[1] *= 1 - 2 * this.h; }
    return F[0];
  }
  // In his reckoning (rider.js) thrust and drag cancel, as he learned it. What the thrust is over or under the drag he adds, in g; `short` is the place for it there: what he feels besides.
  sub(I) {
    if (this.lessons) return super.sub(I);
    this.rests = 1; // lying, he grips the rail and the remote
    this.trigger = this.disarmed ? 0 : this.wish;
    const planted = this.upright(), planting = this.planting;
    this.push1 = (this.gives - this.takes) * this.lever / (this.mr * G);
    const fwd = clamp(this.push1, -0.3, 0.3), fore = I.fore;
    // Match every stance lookup in reflex(), including its first unscheduled
    // sample after the hands let go. They already carry this same felt drive.
    if (this.n % this.every === 0 || (planted && !this.recalled)) this.stand0(planted ? fwd : 0);
    // The hand transfer uses grip(), with its own reach and rate. Feed it the
    // prediction from the preceding substep through the usual prone weight input.
    if (!planted) {
      this.feedback = fore * 0.2 + fwd;
      this.feed = this.command * this.lever / (this.mr * G);
      I.fore = proneInput(this.feedback + this.feed);
    }
    this.short = clamp((this.gives - this.takes) / this.weight, -0.4, 0.4);
    super.sub(I); I.fore = fore;
    // The completed hand transfer puts weight on the low supports. Preserve positions, velocities and spin.
    if (planting && this.mode === 'stand') { this.mode = 'kneel'; this.fromMount = 'kneel'; this.plantX = this.plantAt(); this.limitSupport(); }
    // Project the solved external push onto the surface tangent. This includes
    // the screw and the reaction of the added water, and excludes the rider
    // and gravity. Express that residual along the shaft as in the trim solve.
    const f = this.T.f, p = this.pushed, c = Math.cos(this.face), s = Math.sin(this.face);
    const net = ((p[0] * f[0] + p[2] * f[2]) * c + p[1] * s) * this.weight;
    const drag = this.dragNow = this.motor.thrust - net / Math.max(0.5, c * Math.hypot(this.R[0], this.R[6]) + s * this.R[3]);
    this.takes += (drag - this.takes) * this.h / HAND.feels;
  }
  note() {
    super.note();
    const m = this.motor, o = this.info;
    if (m) {
      o.thrust = m.thrust; o.watts = m.watts; o.rpm = m.n * 60; o.screw = m.wet; o.battery = 1 - m.used / (m.m.Wh * 3600);
      o.trigger = this.trigger; o.request = this.wish; o.cut = +this.disarmed;
      o.oneKnee = +(this.planting || this.mode === 'kneel'); o.stepping = +this.standingUp;
    }
    return o;
  }
}
export const createEFoil = o => new EFoil(o);
export function* practise({ gear }) { const r = new EFoil({ gear, ocean: LEVEL, trained: false, later: true }); yield* learnSteps(r, EFoil); }
export { known };
// ---- as a craft (run.js): the left thumb is the trigger, the right one the same as on the surf foil, with the same Controls between thumb and body
export class EFoilCraft {
  static PADS = [{ name: 'Power', left: '', right: '', up: '', down: 'Off', bar: 'trigger' }, { name: 'Balance', left: 'Left', right: 'Right', up: 'Nose down', down: 'Nose up' }];
  static CHOICE = { x: 'Balance', y: 'Power', names: [], whole: true }; // the hand remote is held in the left or in the right hand
  constructor({ ocean, air, gear = 'beginner', stance = 1 }) { this.make = () => { this.ride = new EFoil({ kind: 'surffoil', gear, ocean, air, stance });
    this.ride.hull.waveDrag = { at: [0, 0, 0], force: [0, 0, 0] };
    this.hands = new Controls({ scheme: 'one', assist: 'expert', real: true }); this.info = this.ride.info; }; this.make(); this.told = { kind: 'surffoil', heading: 0, speed: 0, stance, tack: 1, wave: null }; }
  // A new ride each time: one that is used again keeps traces of the last outing, some micrometres, and a replay has to be the same to the last bit
  begin(s) { this.make(); this.ride.reset({ ...s, start: 'prone', speed: 0 }); this.over = ''; this.stood = 0; this.full = false; }
  // What he could have done, for the card after the fall: full power just after he stood up lifts the board before he stands firm, and he goes over the nose, off the tail or out of the water
  get lesson() { return this.full && this.stood > 0 && this.stood < 6 && ['nose', 'launch', 'tail'].includes(this.over) ? 'Less power until he stands steady.' : ''; }
  get names() { const r = this.ride; return { stand: r.mode === 'prone' && !r.pending ? 'One knee' : 'Stand up' }; }
  helps(detail = false) {
    const r = this.ride;
    if (this.over || r.disarmed) return [];
    const at = r.footBase, y = r.deck - r.org[1], raw = (r.motor.thrust - r.dragNow) * r.lever / (r.mr * G);
    const offset = (word, h, v) => ({ word, at: [at, y + h, 0], v: [2.5 * v, 0, 0], how: Math.abs(v) / 0.3 });
    const a = [offset('push now', 0.30, raw), offset('push felt', 0.54, r.push1)];
    if (Math.abs(r.push1) > 0.3) a.push(offset('shift limit', 0.78, clamp(r.push1, -0.3, 0.3)));
    // Signed requests in metres, displayed at the same scale as felt push.
    // The reflex drives a lagged actuator. Show the command terms separately
    // from its eventual pressure request and the actual plant constraints.
    if (detail) {
      const planted = r.upright(), feedback = r.feedback - (planted ? r.shift : 0);
      a.push(offset('feedback', 1.02, feedback), offset('feedforward', 1.26, r.feed));
      if (planted) a.push(offset('trim used', 1.98, r.leant_ || 0));
      else {
        const asked = feedback + r.feed, used = 0.2 * proneInput(asked);
        if (Math.abs(asked - used) > 1e-9) a.push(offset('hand limit', 1.50, used));
      }
      // Same origin along the pod and same 2 m per weight as the screw.
      // Offset the two estimates above the shaft. Only the screw is a force.
      const estimate = (word, y, t) => ({
        word, at: [r.screw[0] - r.org[0], r.screw[1] - r.org[1] + y, 0],
        v: [2 * t / r.weight, 0, 0], how: 6 * Math.abs(t) / r.weight
      });
      a.push(estimate('thrust felt', 0.14, r.gives), estimate('thrust +' + Math.round(1000 * (r.r.lag ?? TUNED.LAG)) + ' ms', 0.28, r.expected));
    }
    if (r.upright()) {
      if (detail && r.shiftCan !== r.shiftWant) a.push(offset('reach asked', 1.50, r.shiftWant), offset('reach limit', 1.74, r.shiftCan));
      const point = (word, h, v) => ({ word, at: [at + r.shift, y + h, 0], v: [v[0] - r.shift, 0, v[1]], how: 1 });
      const limited = r.pressure[0] !== r.u[0] || r.pressure[1] !== r.u[1];
      if (detail || limited) a.push(point('pressure asked', 0.15, r.pressure), point('pressure used', 0.02, r.u));
      if (!detail) return a;
      a.push(point('rear limit', 0.06, [r.supportX(false), 0]), point('front limit', 0.06, [r.supportX(true), 0]));
      const [x, n, z] = r.contact, grip = (r.wax ?? 0.9) * n, shear = Math.hypot(x, z);
      if (n > 0 && shear > grip) a.push({ word: 'grip asked', at: [at + r.u[0], y + 0.10, r.u[1]], v: [-2 * x / r.weight, 0, -2 * z / r.weight], how: 1 }, { word: 'grip limit', at: [at + r.u[0], y, r.u[1]], v: [-2 * x * grip / (shear * r.weight), 0, -2 * z * grip / (shear * r.weight)], how: 1 });
    }
    return a;
  }
  // At the actual screw, not the rider's delayed estimate. Split deck-normal load at the
  // two support patches to preserve the resultant and its pitch and roll moments.
  forces() {
    const r = this.ride, W = r.weight, T = r.motor.thrust, lift = r.info.liftShare || 0;
    if (this.over || r.disarmed || r.mode === 'swim' || r.mode === 'mount') return [];
    const a = [
      { word: 'screw', at: [r.screw[0] - r.org[0], r.screw[1] - r.org[1], 0], v: [2 * T / W, 0, 0], how: 6 * Math.abs(T) / W, force: true },
      { word: 'foil', at: [r.foilX, -r.gear.foil.mast, 0], v: [0, 2 * lift, 0], how: 2 * Math.abs(lift), force: true }
    ];
    // Hull accumulates moments about the craft centre of mass. Help marks
    // start at the board origin, with the same axes and scale as the screw.
    const drag = r.hull.waveDrag;
    if (drag) {
      const f = Math.hypot(...drag.force);
      if (f > 0) a.push({ word: 'wave drag', at: drag.at.map((x, i) => x - r.org[i]), v: drag.force.map(x => 2 * x / W), how: 6 * f / W, force: true });
    }
    if (r.upright() && r.N > 0) {
      const back = r.supportX(false), front = r.supportX(true), p = (r.u[0] - back) / (front - back), z = r.supportSide(0);
      a.push({ word: 'deck shear', at: [r.footBase + r.u[0], r.deck - r.org[1], r.u[1]], v: [2 * r.T.feet[0] / W, 0, 2 * r.T.feet[2] / W], how: 2 * Math.hypot(r.T.feet[0], r.T.feet[2]) / W, force: true });
      for (const lead of [true, false]) {
        const f = r.T.feet[1] * (lead ? p : 1 - p) / W;
        a.push({ word: lead ? 'front foot' : 'rear support', at: [r.footBase + (lead ? front : back), r.deck - r.org[1], r.u[1] + 2 * z * (lead ? p - 1 : p)], v: [0, 2 * f, 0], how: 2 * Math.abs(f), force: true });
      }
    }
    return a;
  }
  get deed() { return this.ride.deed; } get at() { return this.ride.X; }
  step(t, dt, [left, right], deed, _help) {
    const R = this.ride, c = this.told; c.heading = R.headingNow(); c.speed = R.info.speed || 0; c.water = R.info.waterSpeed; c.mode = R.mode; c.carries = R.info.carries;
    const I = this.hands.step(dt, [right, left], c), up = R.mode === 'stand';
    I.sheet = R.disarmed ? 0 : clamp(left.y, 0, 1); I.deed = deed;
    R.step(t, dt, I);
    if (up) { this.stood += dt; this.full = I.sheet > 0.85; } else if (R.mode === 'prone') this.stood = 0;
    if (R.disarmed) I.sheet = 0;
    if (!this.over && R.shown() === 'fallen') this.over = R.info.reason || 'water';
  }
  pose(o) { return this.ride.pose((o.board ? o : Object.assign(o, blank()))); }
}
const v3 = () => [0, 0, 0], blank = () => ({ board: { p: v3(), q: [0, 0, 0, 1], deck: v3() }, rider: { com: v3(), lean: 0, crouch: 0, twist: 0, feet: [v3(), v3()] }, wing: null, mode: 'prone' });
