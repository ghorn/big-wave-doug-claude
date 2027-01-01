// The e-foil: the surf foil of src/ride/ with a heavier board and a propeller at the mast. Everything of the ride is the ride's own: hull, foil, legs, balance. New is one force, the thrust, at the place of the screw,
// and what the rider makes of it: he feels how hard it pushes and leans for it, and his reflexes were learned with the motor running.
import { Ride, learned as known } from '../ride/index.js'; import { learn, learnSteps, LEVEL, KNEEL } from '../ride/reflex.js'; import { G, RHO, clamp, smooth } from '../ride/math.js'; import { Motor, MOTORS } from './prop.js'; import { Controls } from '../input/controls.js';
export const EFOILS = {
  // docs/VEHICLES.md. The battery lies in the board; its mass is in the board's
  easy: { board: { length: 1.75, beam: 0.76, nose: 0.09, tail: 0.02, thick: 0.15, mass: 24, tailWide: 0.8, low: 0.4 }, foil: { area: 0.17, aspect: 6, stab: 0.034, arm: 0.65, mast: 0.75, chord: 0.12, thick: 0.018, drag: 0.0012, mass: 7 }, motor: 'efoil' },
};
const THROUGH = { at: 0.11 /* m behind the mast, the disc */, up: 0.10 /* m over the fuselage */ }; // the disc of the screw, from the mast and the fuselage
// Only the rider's estimates lag, never the throttle. Times in seconds, rise in multiples of the support speed.
export const HAND = { knows: 0.25, feels: 0.3, rise: 1.2 };
// Deck contact estimates in metres relative to the stance centre. Front sole forward, rear knee aft.
// The rear shin trails along the board. The patch widens to two soles as he extends.
const PLANT = { front: 0.30, rear: -0.14, across: 0.04, half: 0.07, lifted: 0.62 };
export const efoilOf = g => { const s = (EFOILS)[(typeof g === 'string' ? g : g?.set)] || EFOILS.easy; return { set: 'easy', ...s, ...(typeof g === 'object' ? g : null) }; };
export class EFoil extends Ride {
  constructor(o) { const { trained = true, later = false } = o, own = efoilOf(o.gear); super({ ...o, kind: 'surffoil', gear: own, trained: false, later: true }); this.gear.motor = own.motor; this.motor = new Motor(MOTORS[own.motor]); this.trigger = this.push1 = 0; this.short2 = this.gives = this.takes = 0; this.lessons = !trained;
    const f = this.foil, d = f.f.mast, x = f.mastX - THROUGH.at, y = f.at[1] + THROUGH.up, apply = f.apply.bind(f); this.screw = [x, y]; this.volume = this.hull.volume * RHO * G;
    f.apply = (k, dt) => { apply(k, dt); this.thrusts(dt); };
    this.lever = this.deck - y; if (trained) { const t = learn(this, EFoil), own = L => Object.assign(L.map(e => ({ ...e, at: e.at.map(a => Float64Array.from(a)) })), { rise: (L).rise * HAND.rise, foot: (L).foot, low: (L).low, ...((L).cross && { cross: own((L).cross) }) }); this.table = own(t); this.stances = [this.table, this.table.cross].flatMap(L => (L || []).flatMap(e => e.at)); } if (!later) this.reset({}); }
  *resetting(o) { this.motor?.reset(); this.disarmed = o?.start === 'swim'; this.pressure = [0, 0]; this.dragNow = this.plantX = this.wish = this.pending = this.trigger = this.push1 = this.short2 = this.gives = this.takes = 0; this.stand0(0); if (o?.speed > 2 && (o.start === 'stand' || o.start === 'kneel' || o.start === 'ride')) { this.trigger = 0.45; this.motor.n = Math.min(this.motor.m.top, o.speed / (0.8 * this.motor.m.D * this.motor.m.J0)); this.gives = this.takes = 150; } /* who starts under way has the motor running */ return yield* super.resetting(o); }
  // The screw: along the board, at its own depth. While he learns, the motor always gives just what holds the speed: a steady run is one with the power on.
  thrusts(dt) {
    const { F, screw: [x, y], foil: f, sheet: S, vb: V, wb: W } = this, u = this.flow[2], h = S[3] - (S[0] * x + S[1] * y), D = this.motor.m.D, wet = clamp(0.5 + h / D, 0, 1);
    if (this.lessons) { const up = this.R[3] / Math.max(0.5, this.R[4]) /* nose up: along the water, not along the board */; const T = -(F[0] - up * F[1]) ; this.push(x, y, 0, T, 0, 0); this.gives = T; return; }
    const U = V[0] - W[2] * y - u[0], T = this.motor.step(dt, this.trigger, U, wet, u[3]); const drag = this.dragNow = -F[0] + F[1] * (this.R[3] / Math.max(0.5, this.R[4]) - Math.tan(this.face || 0)); this.takes += (clamp(drag, 0, 2000) - this.takes) * Math.min(1, dt / HAND.feels); this.gives += (T - this.gives) * Math.min(1, dt / HAND.knows); this.push(x, y, 0, T, 0, 0);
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
    const d = super.deed; return d === 'lie' && this.volume < this.weight ? null : d;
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
    return this.shift + x + this.knee * ((front ? PLANT.front : PLANT.rear) - x);
  }
  limitSupport() {
    const k = this.knee;
    if (!k) return;
    // A planted foot and knee cannot shuffle. The leg solve uses this same pressure point for both bodies.
    this.shift = this.plantX; this.tread = this.treadWas = 0;
    const u = this.u, p = PLANT, back = this.supportX(false), front = this.supportX(true);
    this.pressure[0] = u[0]; this.pressure[1] = u[1];
    u[0] = clamp(u[0], back, front);
    const mid = -k * this.stance * p.across * (2 * (u[0] - back) / (front - back) - 1), half = this.side + k * (p.half - this.side);
    u[1] = clamp(u[1], mid - half, mid + half);
  }
  // In his reckoning (rider.js) thrust and drag cancel, as he learned it. What the thrust is over or under the drag he adds, in g; `short` is the place for it there: what he feels besides.
  sub(I) {
    if (this.lessons) return super.sub(I); this.rests = 1; /* he has a motor: lying, his hands hold the rail and the remote and do not paddle */ if (this.volume >= this.weight) this.bad.slow = 0; /* a board that floats him carries him standing still too */
    this.trigger = this.disarmed ? 0 : this.wish;
    const planted = this.upright(), planting = this.planting;
    this.push1 = (this.gives - this.takes) * this.lever / (this.mr * G);
    const fwd = clamp(this.push1, -0.3, 0.3), fore = I.fore;
    if (this.n % this.every === 0) this.stand0(planted ? fwd : 0);
    if (!planted) I.fore = clamp(fore + fwd / 0.2, -1.7, 1.7);
    const M = (this.mr + this.mb) * G, more = clamp((this.gives - this.takes) / M, -0.4, 0.4), was = this.short2 + more;
    this.short = was; super.sub(I); I.fore = fore;
    // The completed hand transfer puts weight on the low supports. Preserve positions, velocities and spin.
    if (planting && this.mode === 'stand') { this.mode = 'kneel'; this.fromMount = 'kneel'; this.plantX = this.plantAt(); this.limitSupport(); }
    this.short2 = this.upright() ? clamp(this.short2 + (this.short - was) + more * this.h, -0.2, 0.2) : 0;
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
  constructor({ ocean, air, gear = 'easy', stance = 1 }) { this.make = () => { this.ride = new EFoil({ kind: 'surffoil', gear, ocean, air, stance }); this.hands = new Controls({ scheme: 'one', assist: 'expert', real: true }); this.info = this.ride.info; }; this.make(); this.told = { kind: 'surffoil', heading: 0, speed: 0, stance, tack: 1, wave: null }; }
  // A new ride each time: one that is used again keeps traces of the last outing, some micrometres, and a replay has to be the same to the last bit
  begin(s) { this.make(); this.ride.reset({ ...s, start: 'prone', speed: 0 }); this.over = ''; this.stood = 0; this.full = false; }
  // What he could have done, for the card after the fall: full power just after he stood up lifts the board before he stands firm, and he goes over the nose, off the tail or out of the water
  get lesson() { return this.full && this.stood > 0 && this.stood < 6 && ['nose', 'launch', 'tail'].includes(this.over) ? 'Less power until he stands steady.' : ''; }
  get names() { const r = this.ride; return { stand: r.mode === 'prone' && !r.pending ? 'One knee' : 'Stand up' }; }
  helps() {
    const r = this.ride;
    if (this.over || r.disarmed) return [];
    const at = r.footBase, y = r.deck - r.org[1], raw = (r.motor.thrust - r.dragNow) * r.lever / (r.mr * G);
    const offset = (word, h, v) => ({ word, at: [at, y + h, 0], v: [2.5 * v, 0, 0], how: Math.abs(v) / 0.3 });
    const a = [offset('push now', 0.30, raw), offset('push felt', 0.54, r.push1)];
    if (Math.abs(r.push1) > 0.3) a.push(offset('shift limit', 0.78, clamp(r.push1, -0.3, 0.3)));
    if (r.knee && (r.u[0] !== r.pressure[0] || r.u[1] !== r.pressure[1])) {
      const point = (word, h, v) => ({ word, at: [at + r.shift, y + h, 0], v: [v[0] - r.shift, 0, v[1]], how: 1 });
      a.push(point('pressure asked', 0.15, r.pressure), point('pressure used', 0.02, r.u));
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
    if (r.knee && r.N > 0) {
      const back = r.supportX(false), front = r.supportX(true), p = (r.u[0] - back) / (front - back), z = r.knee * r.stance * PLANT.across;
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
