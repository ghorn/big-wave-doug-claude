// The e-foil: the surf foil of src/ride/ with a heavier board and a propeller at the mast. Everything of the ride is the ride's own: hull, foil, legs, balance. New is one force, the thrust, at the place of the screw,
// and what the rider makes of it: he feels how hard it pushes and leans for it, and his reflexes were learned with the motor running.
import { Ride, learned as known } from '../ride/index.js'; import { learn, learnSteps, LEVEL } from '../ride/reflex.js'; import { G, RHO, clamp, smooth } from '../ride/math.js'; import { Motor, MOTORS } from './prop.js'; import { Controls } from '../input/controls.js';
import type { Deed, Intent, Info, Mode, Options, Pose, Start as Begins } from '../ride/index.js';
import type { Table, Trained } from '../ride/reflex.js';
import type { About } from '../input/schemes.js';
import type { End } from '../input/touch.js';
import type { Help } from './helpmarks.js';
import type { CraftInfo, Setting, Start, Thumb } from './run.js';
import type { Parts, Gear } from '../ride/gear.js';
type Set = typeof EFOILS.easy & { set: string };
interface EOptions extends Omit<Options, 'kind' | 'gear'> { kind?: string; gear?: string | Partial<Set> }
export interface EFoil extends Record<'trigger' | 'eased' | 'push1' | 'short2' | 'gives' | 'takes' | 'volume' | 'lever', number> { motor: Motor; lessons: boolean; screw: number[]; stances?: Float64Array[]; leant_?: number; wish?: number; gear: Gear & { motor: string }; info: Info & Partial<Record<'thrust' | 'watts' | 'rpm' | 'screw' | 'battery' | 'trigger', number>> }
export interface EFoilCraft { make(): void; ride: EFoil; hands: Controls; help?: number; info: EFoil['info'] & CraftInfo; told: Record<string, unknown>; over: string; stood: number; full: boolean }
export const EFOILS = {
  // docs/VEHICLES.md. The battery lies in the board; its mass is in the board's
  easy: { board: { length: 1.75, beam: 0.76, nose: 0.09, tail: 0.02, thick: 0.15, mass: 24, tailWide: 0.8, low: 0.4 }, foil: { area: 0.17, aspect: 6, stab: 0.034, arm: 0.65, mast: 0.75, chord: 0.12, thick: 0.018, drag: 0.0012, mass: 7 }, motor: 'efoil' },
};
const THROUGH = { at: 0.11 /* m behind the mast, the disc */, up: 0.10 /* m over the fuselage */ }; // the disc of the screw, from the mast and the fuselage
// How he deals with the motor. knows: s in which he feels a change of the thrust; feels: and of the drag. squeeze: share of the trigger per s: the controllers of real ones ramp up softly too. loose: and as it is let go: they take 0.4 to 1 s from full to nothing. steps: m, so far forward he can put his weight against a push at the foot of the mast, and with help he presses the trigger no harder than that.
// low: with help, lying or kneeling he presses it no further than to the first, and to the second once he planes: more lifts the nose off the water before he is on his feet. rise: he keeps the board on the water up to so many times the least speed at which the foil carries him. stands: m/s from which on he is offered to stand up, with help: at 3 he fell in 10 of 20 starts, at 5 in 2, at 6 in none; makers give 20 km/h for the take-off. All chosen by trials
export const HAND = { knows: 0.25, feels: 0.3, squeeze: 0.8, loose: 1.6, steps: 0.28, soft: 0.05, low: [0.5, 1], rise: 1.2, stands: 5.5 };
export const efoilOf = (g: string | Partial<Set> | null | undefined) => { const s = (EFOILS as Record<string, typeof EFOILS.easy>)[(typeof g === 'string' ? g : g?.set)!] || EFOILS.easy; return { set: 'easy', ...s, ...(typeof g === 'object' ? g : null) }; };
export class EFoil extends Ride {
  constructor(o: EOptions) { const { trained = true, later = false } = o, own = efoilOf(o.gear); super({ ...o, kind: 'surffoil', gear: own as Parts, trained: false, later: true }); this.gear.motor = own.motor; this.motor = new Motor(MOTORS[own.motor as 'efoil']); this.trigger = this.push1 = 0; this.short2 = this.gives = this.takes = 0; this.lessons = !trained;
    const f = this.foil!, d = f.f.mast, x = f.mastX - THROUGH.at, y = f.at[1] + THROUGH.up, apply = f.apply.bind(f); this.screw = [x, y]; this.volume = this.hull.volume * RHO * G;
    f.apply = (k: Ride, dt: number) => { apply(k, dt); this.thrusts(dt); };
    this.lever = this.deck - y; if (trained) { const t = learn(this, EFoil as unknown as typeof Ride), own = (L: Table | Trained[]): Table => Object.assign(L.map(e => ({ ...e, at: e.at.map(a => Float64Array.from(a)) })), { rise: (L as Table).rise! * HAND.rise, foot: (L as Table).foot, low: (L as Table).low, ...((L as Table).cross && { cross: own((L as Table).cross!) }) }); this.table = own(t); this.stances = [this.table, this.table!.cross].flatMap(L => (L || []).flatMap(e => e.at)); } if (!later) this.reset({}); }
  *resetting(o: Begins | undefined) { this.motor?.reset(); this.trigger = this.eased = this.short2 = this.gives = this.takes = 0; this.stand0(0); if (o?.speed! > 2 && (o!.start === 'stand' || o!.start === 'kneel' || o!.start === 'ride')) { this.trigger = 0.45; this.motor.n = Math.min(this.motor.m.top, o!.speed! / (0.8 * this.motor.m.D * this.motor.m.J0)); this.gives = this.takes = 150; } /* who starts under way has the motor running */ return yield* super.resetting(o); }
  // The screw: along the board, at its own depth. While he learns, the motor always gives just what holds the speed: a steady run is one with the power on.
  thrusts(dt: number) {
    const { F, screw: [x, y], foil: f, sheet: S, vb: V, wb: W } = this, u = this.flow[2], h = S[3] - (S[0] * x + S[1] * y), D = this.motor.m.D, wet = clamp(0.5 + h / D, 0, 1);
    if (this.lessons) { const up = this.R[3] / Math.max(0.5, this.R[4]) /* nose up: along the water, not along the board */; const T = -(F[0] - up * F[1]) ; this.push(x, y, 0, T, 0, 0); this.gives = T; return; }
    const U = V[0] - W[2] * y - u[0], T = this.motor.step(dt, this.trigger, U, wet, u[3]); const drag = -F[0] + F[1] * (this.R[3] / Math.max(0.5, this.R[4]) - Math.tan(this.face || 0)); this.takes += (clamp(drag, 0, 2000) - this.takes) * Math.min(1, dt / HAND.feels); this.gives += (T - this.gives) * Math.min(1, dt / HAND.knows); this.push(x, y, 0, T, 0, 0);
  }
  // A push low down lifts the nose, the more so the harder it is over the drag: he puts his weight forward for it, as he would lean into a pull. All his trained stances move forward by it.
  stand0(to: number) { const d = to - (this.leant_ || 0); if (!this.stances || !d) return; this.leant_ = to; const done = new Set(); for (const a of this.stances) if (!done.has(a)) { done.add(a); a[8] += d; } }
  tidy(i: Partial<Intent>) { const o = super.tidy(i); this.wish = Number.isFinite(i?.sheet) ? clamp(i!.sheet!, 0, 1) : 0; return o; }
  // In his reckoning (rider.js) thrust and drag cancel, as he learned it. What the thrust is over or under the drag he adds, in g; `short` is the place for it there: what he feels besides.
  sub(I: Intent) {
    if (this.lessons) return super.sub(I); this.rests = 1; /* he has a motor: lying, his hands hold the rail and the remote and do not paddle */ if (this.volume >= this.weight) this.bad.slow = 0; /* a board that floats him carries him standing still too */
    { const low = this.mode === 'stand' ? 1 : this.mode === 'swim' || this.mode === 'mount' ? 0 : 1 - I.assist.G * (1 - HAND.low[0] - (HAND.low[1] - HAND.low[0]) * smooth(2, 4, this.U || 0)), to = Math.min(this.wish || 0, low); const most = HAND.steps * I.assist.G + 9 * (1 - I.assist.G), way = 1 - 2 * smooth(most - HAND.soft, most + HAND.soft, this.push1), go = HAND.squeeze * this.h; this.eased = 0.5 * (1 - way) * smooth(0, 0.1, to); const next = Math.max(0, this.trigger + go * way); this.trigger = next > to ? Math.max(to, Math.min(next, this.trigger - HAND.loose * this.h)) : next; /* the push grows under his feet: he squeezes slower, holds, lets go a little, all by how much it is */ }
    this.push1 = (this.gives - this.takes) * this.lever / (this.mr * G); const fwd = clamp(this.push1, -0.3, 0.3), fore = I.fore; if (this.n % this.every === 0) this.stand0(this.mode === 'stand' ? fwd : 0); if (this.mode !== 'stand') I.fore = clamp(fore + fwd / 0.2, -1.7, 1.7);
    const M = (this.mr + this.mb) * G, more = clamp((this.gives - this.takes) / M, -0.4, 0.4), was = this.short2 + more; this.short = was; super.sub(I); I.fore = fore; this.short2 = (this.short2 + (this.short - was) + more * this.h) * (this.mode === 'stand' ? 1 : 0); this.short2 = clamp(this.short2, -0.2, 0.2);
  }
  get deed() { const d = super.deed; return d === 'stand' && this.mode === 'prone' && (this.U || 0) < HAND.stands * (this.asked?.assist.G ?? 1) ? null : d === 'lie' && this.volume < this.weight ? null : d; }
  note() { super.note(); const m = this.motor; if (m) { this.info.thrust = m.thrust; this.info.watts = m.watts; this.info.rpm = m.n * 60; this.info.screw = m.wet; this.info.battery = 1 - m.used / (m.m.Wh * 3600); this.info.trigger = this.trigger; } return this.info; }
}
export const createEFoil = (o: EOptions) => new EFoil(o);
export function* practise({ gear }: { gear: string }) { const r = new EFoil({ gear, ocean: LEVEL, trained: false, later: true }); yield* learnSteps(r, EFoil as unknown as typeof Ride); }
export { known };
// ---- as a craft (run.js): the left thumb is the trigger, the right one the same as on the surf foil, with the same Controls between thumb and body
export class EFoilCraft {
  static PADS = [{ name: 'Power', left: '', right: '', up: '', down: 'Off', bar: 'trigger' }, { name: 'Balance', left: 'Left', right: 'Right', up: 'Nose down', down: 'Nose up' }];
  static CHOICE = { x: 'Balance', y: 'Power', names: [], whole: true }; // the hand remote is held in the left or in the right hand
  constructor({ ocean, air, gear = 'easy', stance = 1 }: Setting) { this.make = () => { this.ride = new EFoil({ kind: 'surffoil', gear, ocean, air, stance }); this.hands = new Controls({ scheme: 'one', assist: 'ride', real: true }); this.help = undefined; this.info = this.ride.info as EFoilCraft['info']; }; this.make(); this.told = { kind: 'surffoil', heading: 0, speed: 0, stance, tack: 1, wave: null }; }
  // A new ride each time: one that is used again keeps traces of the last outing, some micrometres, and a replay has to be the same to the last bit
  begin(s: Start) { this.make(); this.ride.reset({ ...s, start: 'prone', speed: 0 }); this.over = ''; this.stood = 0; this.full = false; }
  // What he could have done, for the card after the fall: full power just after he stood up lifts the board before he stands firm, and he goes over the nose, off the tail or out of the water
  get lesson() { return this.full && this.stood > 0 && this.stood < 6 && ['nose', 'launch', 'tail'].includes(this.over) ? 'Less power until he stands steady.' : ''; }
  // What he does by himself, for helpmarks.js: his weight forward against the push of the screw, and the trigger he does not press as far as the thumb asks
  helps() { const R = this.ride, m = clamp(R.push1 || 0, -0.4, 0.4); return this.over || R.mode !== 'stand' ? [] : [{ word: 'leans into the push', at: [0, 1.15, 0], v: [2.5 * m, 0, 0], how: Math.abs(m) / HAND.steps }, { word: 'eases the power', at: [-0.3, -0.35, 0], v: [-1.2 * R.eased, 0, 0], how: 2 * R.eased }]; }
  // Seen with "Controls at work": the screw's push and what the foil carries; 2 m of arrow are the weight of board and rider
  forces(): Help[] { const R = this.ride, W = R.weight; return this.over || R.mode === 'swim' || R.mode === 'mount' ? [] : [{ word: 'screw', at: [R.screw[0] - R.org[0], R.screw[1] - R.org[1], 0], v: [2 * R.gives / W, 0, 0], how: 6 * Math.abs(R.gives) / W, force: true }, { word: 'foil', at: [R.foilX, -R.gear.foil!.mast, 0], v: [0, 2 * (R.info.liftShare || 0), 0], how: 2 * Math.abs(R.info.liftShare || 0), force: true }]; }
  get deed() { return this.ride.deed; } get at() { return this.ride.X; }
  step(t: number, dt: number, [left, right]: Thumb[], deed: Deed | null, help: number) {
    const R = this.ride, c = this.told; c.heading = R.headingNow(); c.speed = R.info.speed || 0; c.water = R.info.waterSpeed; c.mode = R.mode; c.carries = R.info.carries; if (help !== this.help) { this.help = help; this.hands.use({ assist: help >= 0.5 ? 'ride' : 'expert' }, true); }
    const I = this.hands.step(dt, [right as End, left as End], c as unknown as About); I.sheet = clamp(left.y, 0, 1); I.deed = deed; const up = R.mode === 'stand'; R.step(t, dt, I); if (up) this.stood += dt; else if (R.mode === 'prone') this.stood = 0; if (up) this.full = I.sheet > 0.85; if (!this.over && R.shown() === 'fallen') this.over = R.info.reason || 'water';
  }
  pose(o: Partial<Pose>) { return this.ride.pose((o.board ? o : Object.assign(o, blank())) as Pose); }
}
const v3 = () => [0, 0, 0], blank = () => ({ board: { p: v3(), q: [0, 0, 0, 1], deck: v3() }, rider: { com: v3(), lean: 0, crouch: 0, twist: 0, feet: [v3(), v3()] }, wing: null, mode: 'prone' });
