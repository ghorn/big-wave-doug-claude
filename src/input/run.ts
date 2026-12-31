// One ride from start to fall, without a page: thumbs, scheme, ride, task and measures on one clock. The page and the simulated pilots both use this.
import { Controls } from './controls.js'; import { TASKS, setup, Measures, type Board, type TaskMemory, type TaskState, type Start, type Sea, type Air } from './tasks.js'; import { SCHEMES, type About } from './schemes.js'; import { clamp, wrap, type Intent } from './intent.js'; import { tackOf } from './fit.js'; import { plain } from './fell.js';
import type { Settings } from './controls.js';
import type { Ends } from './touch.js';
// What the pages here need of a ride. p, q, com, feet: places and turns (x y z w) in the world
export interface Pose { board: { p: number[]; q: number[] }; rider: { com: number[]; lean: number; crouch: number; twist: number; feet: number[][] }; wing: { p: number[]; q: number[]; sheet: number } | null; mode: string }
export interface Ride { info: { speed: number; margin: number; reason: string }; reset(s?: Start): unknown; step(t: number, dt: number, intent: Intent): unknown; pose(out?: Partial<Pose>): unknown }
export interface Options { kind?: Board; gear?: unknown; ocean: Sea; air?: Air; stance?: number }
type Make = (o: Options) => Ride;
export const TICK = 1 / 120;
export const headingOf = (q: ArrayLike<number>) => Math.atan2(2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])); // where the nose points, to starboard of +x
export const bankOf = (q: ArrayLike<number>) => Math.atan2(2 * (q[1] * q[2] + q[3] * q[0]), 1 - 2 * (q[0] * q[0] + q[2] * q[2]));
// over: why it ended. won: when the task was done, s. left: what the page keeps of a frame's time for the next one
export interface Run { make: Make; kind: Board; task: string; stance: number; gear: unknown; controls: Controls; measures: Measures; pose: Pose; world: ReturnType<typeof setup>; ride: Ride; t: number; over: string | null; won: number | null; memory: TaskMemory; progress: number; turned: number; heading: number; height: number; slow: number; left?: number; c?: About; s?: TaskState }
export class Run {
  // make(options) -> a ride with the shared interface, here createRide of the stand-in or of src/ride/
  constructor(make: Make, { kind = 'surf', scheme = 'one', assist = 'learn', task = 'stand', swap = false, stance = 1, rise = false, gas = true, real = false, gear, controls }: Settings & { kind?: Board; task?: string; gear?: unknown; controls?: Controls } = {}) {
    this.make = make; this.kind = kind; this.task = task; this.stance = stance; this.gear = gear; this.controls = controls ?? new Controls({ scheme, assist, swap, stance, rise, gas, real }); this.measures = new Measures(); this.pose = {} as Pose; this.build(); this.restart();
  }
  build() { this.world = setup(this.kind, this.task); this.ride = this.make({ kind: this.kind, gear: this.gear, ocean: this.world.ocean, air: this.world.air, stance: this.stance }); }
  set(o: Settings & { kind?: Board; task?: string }) { const again = ('kind' in o && o.kind !== this.kind) || ('task' in o && o.task !== this.task) || ('stance' in o && o.stance !== this.stance); for (const k of ['kind', 'task', 'stance'] as 'kind'[]) if (k in o) this[k] = o[k]!; if ('stance' in o) this.controls.stance = o.stance!; if ('swap' in o) this.controls.swap = o.swap!; if ('rise' in o) this.controls.rise = o.rise!; if ('gas' in o) this.controls.gas = o.gas!;
    if (!SCHEMES[o.scheme ?? this.controls.scheme].kinds.includes(this.kind)) throw new RangeError('that scheme does not fit this board'); if ('scheme' in o || 'assist' in o) this.controls.use(o, again); if (again) { this.measures = new Measures(); this.build(); this.restart(); } }
  restart() { this.t = 0; this.over = null; this.won = null; this.memory = {}; this.progress = 0; this.controls.reset(); this.ride.reset({ ...this.world.start }); this.measures.start(); this.look(); this.turned = 0; }
  look() { this.ride.pose(this.pose); const p = this.pose.board.p, h = headingOf(this.pose.board.q); this.turned = (this.turned ?? 0) + wrap(h - (this.heading ?? h)); this.heading = h; this.height = p[1] - this.world.ocean.contact(p[0], p[1], p[2], this.t).surface.y; }
  get about(): About { const c = this.c ??= {} as About; c.kind = this.kind; c.heading = this.heading; c.speed = this.ride.info.speed; c.stance = this.stance; c.tack = this.kind === 'wing' ? tackOf(this.pose, this.heading, c.tack) : 1; return c; } // what a scheme may know
  step(ends: Ends, dt = TICK, held = false) { return this.over ? this : this.advance(this.controls.step(dt, ends, this.about, held), ends, dt); }
  // The same with an intent made elsewhere, by createInput()
  advance(intent: Intent, ends: Ends, dt = TICK) {
    if (this.over) return this; const i = this.ride.info; this.ride.step(this.t, dt, intent); this.t += dt; this.look(); this.measures.step(dt, ends, i, intent);
    const s = this.s ??= {} as TaskState; Object.assign(s, { t: this.t, heading: this.heading, turned: this.turned, speed: i.speed, height: this.height, margin: i.margin, kind: this.kind });
    if (this.won === null) { this.progress = clamp(TASKS[this.task].step(this.memory, s, dt) || 0, 0, 1); if (this.progress >= 1) { this.won = this.t; this.measures.finish(this.t); } }
    this.slow = i.speed < (this.kind === 'wing' ? -1 : 1.6) ? (this.slow || 0) + dt : 0; const why = this.pose.mode === 'fallen' || this.pose.mode === 'swim' || (i.margin <= 0 && plain(i.reason)) ? plain(i.reason) || 'fell' : this.slow > 1 ? 'too slow, sank' : null; if (why) { this.over = why; this.measures.fall(why); }
    return this;
  }
}
