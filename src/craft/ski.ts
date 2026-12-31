// The jet ski, driven. A hull of panels (hull.js) with a man on it, an engine, a pump and a nozzle that turns. It steers only while water comes out of the nozzle. Everything else, planing, hops, a nose that digs in, rolling over, comes from the panels.
import { Hull } from './hull.js'; import { Man } from './man.js'; import { G, RHO, AIR, clamp, smooth, matrix } from '../ride/math.js'; import { oceanFor } from '../ride/ocean.js';
import type { Help } from './helpmarks.js';
import type { CraftInfo, Pose, Setting, Start, Thumb } from './run.js';
import type { Deed } from '../ride/index.js';
import type { Air, Field, Ocean } from '../ride/ocean.js';
export interface SkiPose extends Pose { steer: number; throttle: number; sits: number[]; bucket: number }
export interface SkiCraft extends Record<'turn' | 'rpm' | 'bars' | 'gas' | 'wetIn' | 'thrust' | 'hits' | 'up' | 'jet' | 't0' | 'far' | 'age' | 'bucket' | 'airIn' | 'U' | 'load' | 'hit' | 'own' | 'stood', number> { ocean: Ocean; free: Ocean; air: Air; set: typeof SKIS.usual; info: CraftInfo; hull: Hull; to: number[]; man: Man | null; over: string }
const half = (x: number) => 0.575 * (x > 0 ? Math.max(0.0004, 1 - (x / 1.6) ** 3.1) ** 0.62 : 1 - 0.07 * (x / 1.6) ** 2), edge = (x: number) => 0.235 + 0.205 * Math.max(0, (x + 0.2) / 1.8) ** 1.7, keel = (x: number) => -0.245 + 0.60 * Math.max(0, (x - 0.25) / 1.35) ** 2.3; // the lines of the ski as it is drawn (src/play/ski.js): half its breadth, the edge of the deck, the keel
const top = (x: number) => x < 0.3 ? 0.70 : 0.955 - 0.40 * Math.max(0, (x - 0.46) / 1.14) ** 1.25;
const ring = (x: number) => { const W = half(x), E = edge(x), K = Math.min(keel(x), E - 0.05), C = Math.min(K + 0.19 * W / 0.575 + 0.03, E - 0.045), T = Math.max(top(x) * (x < -1.05 ? 0 : 1), E + 0.03), n = Math.min(0.18, 0.5 * W), s = [[0, K], [0.4 * W, K + 0.42 * (C - K)], [0.8 * W, C - 0.012], [0.9 * W, C], [0.965 * W, C + 0.5 * (E - C)], [W, E], [0.6 * W + 0.4 * n, E + 0.02], [n, E + 0.03], [0.9 * n, T], [0, T]]; return [...s.map(([z, y]) => [x, y, z]), ...s.slice(1, -1).reverse().map(([z, y]) => [x, y, -z])]; };
export const SKIS = {
  // docs/VEHICLES.md. Mass with half a tank; the pump: area of the nozzle, m2; speed of its jet at full power, m/s; watts in the jet; most: N it can push before it cavitates; turns: rad of the nozzle; back: share of the jet that the bucket turns forward
  usual: { mass: 345, inertia: [36, 300, 285], at: [-0.22, 0.02, 0], jet: { at: [-1.70, -0.10, 0], area: 0.0057, watts: 45000, most: 2600, turns: 20 * Math.PI / 180, back: 0.45, chokes: 0.7, sticks: 0.0006 /* m2 [A] */, up: 0.45, down: 1.25, intake: [-0.75, -0.22, 0] } },
};
// The driver: his mass, where his middle is when he sits still, how far he shifts it. body: he swings about 1.6 times a second on legs, arms and back, half damped (people on a shaking seat: 1.5 to 2 along and across, legs softer than a stiff back's 4 to 6) [A]; grip: what hands and knees can pull, N along, up, across [A, near the pull of two hands]; legs: 7 times his weight
export const DRIVER = { mass: 80, own: [4.5, 4, 4.5], at: [-0.28, 0.95, 0], fore: 0.34, side: 0.30, stands: 0.2, body: { k: [8000, 8000, 8000], c: [900, 850, 900], fast: 1.0, grip: [900, 700, 600], press: 0.5, reach: [0.40, 0.42, 0.36], sink: 0.12, legs: 7 * 80 * G } };
export const KEEPS = { turn: 0.3, roll: 0.2, rate: 0.35, from: 0.35, hard: 2.2 }; // what he does by himself, with `help`, inside the same reach: leans into the turn as far as the bars are turned, keeps upright, a little, and stands against its rolling as fast as it rolls; and from 20 degrees on he hangs himself out on the high side
const BARS = 0.18, SIT = [-0.42, 0.74, 0]; // s in which his hands follow the thumb; the hips on the seat
export class SkiCraft {
  static PADS = [{ name: 'Steering', left: 'Left', right: 'Right', up: 'Lean forward', down: 'Lean back' }, { name: 'Throttle', left: 'Lean left', right: 'Lean right', up: 'Gas', down: 'Reverse' }];
  static CHOICE = { x: 'Steer', y: 'Gas', names: ['Steering and gas', 'Lean'] }; // which thumb has it is the driver's choice; the lean that lay there goes to the other one
  constructor({ ocean, air, field, gear = 'usual' }: Setting) { this.ocean = ocean; this.free = field ? oceanFor(field as unknown as Field) : ocean; this.air = air; this.set = (SKIS as Record<string, typeof SKIS.usual>)[gear] || SKIS.usual; this.info = { speed: 0 }; this.far = 8.5; this.make(); }
  make() {
    const S = this.set, X = [-1.6, -1.25, -0.9, -0.5, -0.1, 0.25, 0.55, 0.85, 1.1, 1.3, 1.48, 1.58]; this.hull = new Hull({ rings: X.map(ring), mass: S.mass, inertia: S.inertia, at: S.at, beam: 1.15, long: 3.2, rider: { ...DRIVER }, rough: 0.0032, looks: { x: [-1.5, -0.6, 0.3, 1.0, 1.6], z: [-0.5, 0, 0.5], y: -0.05 }, keel: [[-1.5, -0.22, 0], [0, -0.245, 0], [1.2, 0.05, 0]], probes: [{ p: [1.0, 0.75, 0], area: 0.5 }, { p: [-0.25, 1.15, 0], area: 0.55, man: true }, { p: [-1.2, 0.5, 0], area: 0.5 }] }, this);
    this.turn = 0; this.to = [...DRIVER.at]; this.rpm = 0; this.bars = 0; this.gas = 0; this.man = null; this.over = ''; this.wetIn = 1; this.thrust = 0; this.hits = 0; this.up = 0; this.jet = 0; this.t0 = 0; this.stood = 0;
  }
  // What he does by himself, for helpmarks.js: arrows as large as twice the way of his weight
  helps() { const T = this.to; return this.man ? [] : [{ word: 'his balance', at: [T[0], T[1] + 0.75, T[2]], v: [0, 0, 2.5 * DRIVER.side * this.own], how: Math.abs(this.own) }]; }
  // Seen with "Controls at work": the push of the jet as it is on the hull; 4 m of arrow are the weight of ski and rider
  forces(): Help[] { const J = this.set.jet, a = this.bars * J.turns, T = this.thrust, k = this.bucket ? -J.back : 1, W = this.hull.mass * G, v = [4 * T * k * Math.cos(a) / W, 0, -4 * Math.max(0, T) * (this.bucket ? 0.5 : 1) * Math.sin(a) / W]; return this.man ? [] : [{ word: 'jet', at: J.at, v, how: 1.5 * Math.hypot(...v), force: true }]; }
  begin(s: Start) { this.make(); this.own = 0; this.hull.place({ ...s, sinks: 0.02 }); this.age = 0; this.step(s.t, 0, [{ x: 0, y: 0 }, { x: 0, y: 0 }], null); }
  get deed() { return null; } get at() { return this.man ? this.man.p : this.hull.X; } get bails() { return !this.man; }
  // Thrust: the pump moves rho A v of water a second and lets it go at v, the ski runs into it at U. The engine puts so many watts into the jet: watts = 1/2 rho A v (v2 - U2). At full power and low speed the pump cavitates and gives no more than `most`
  pump(U: number, wet: number, air: number) { const J = this.set.jet, rho = RHO * wet * (1 - air) ** 2; if (rho < 1) return 0; const P = this.rpm ** 3 * J.watts, a = J.area * RHO, V = Math.max(0, U), E = V * V * (1 - J.chokes * (1 - this.rpm) ** 2); let v = Math.max(1, V) + 6; for (let i = 0; i < 12; i++) { const f = 0.5 * a * v * (v * v - E) - P, g = 0.5 * a * (3 * v * v - E); v = Math.max(Math.sqrt(E), v - f / g); } this.jet = v; return Math.min(J.most * this.rpm ** 2, a * v * (v - V)) * rho / RHO; } // chokes: a screw that hardly turns stands in the way of the water that runs through: it leaves slower than it came in, and that brakes
  step(t: number, dt: number, [left, right]: Thumb[], deed: Deed | null, help = 1) {
    const H = this.hull, J = this.set.jet, n = 4, h = dt / n; if (dt > 0) this.age += dt; if (!(this.turn++ & 1) || !dt) H.look(t); /* the water is asked every other tick, 60 times a second; its sheets move on by themselves in between */
    this.bars += (left.x - this.bars) * (1 - Math.exp(-dt / BARS)); const gas = this.man ? 0 : Math.max(0, right.y), rev = this.man ? 0 : Math.max(0, -right.y); this.gas = Math.max(gas, 0.75 * rev); this.bucket = rev > 0.02 ? 1 : 0;
    // the intake: under the hull, before the pump
    { const p = H.world(J.intake), w = this.ocean.water(p[0], p[1], p[2], t, H.out), wet = clamp(0.5 - w.d / 0.12, 0, 1); this.wetIn += (wet - this.wetIn) * (1 - Math.exp(-dt / 0.05)); this.airIn = w.air || 0; }
    { const idle = 0.16, want = Math.max(idle, idle + (1 - idle) * this.gas ** 0.6), dry = 1 - this.wetIn; this.rpm += (want - this.rpm) * (1 - Math.exp(-dt / ((want > this.rpm ? J.up : J.down) / 2.3 * (1 - 0.6 * dry)))); if (this.man && this.age > 1) this.rpm *= Math.exp(-dt / 0.3); } // the lanyard stops the engine once he is off
    if (!this.man) { // how he moves: where the thumbs say, and with the turn as any driver does, for whoever sits straight up in a turn is thrown out of it
      const D = DRIVER, roll = Math.atan2(-H.R[5], H.R[4]), own = help * (KEEPS.turn * this.bars * smooth(2, 7, H.Vo[0]) - KEEPS.roll * roll - KEEPS.rate * H.W[0] - KEEPS.hard * Math.sign(roll) * Math.max(0, Math.abs(roll) - KEEPS.from)), lean = clamp(right.x + own, -1, 1); this.own = lean - clamp(right.x, -1, 1); const T = this.to; T[0] = D.at[0] + D.fore * left.y; this.stood += (smooth(0.05, 0.4, this.up) - this.stood) * (dt ? 1 - Math.exp(-dt / (this.up ? 0.08 : 0.5)) : 0); /* in the air he stands up on his legs, by as much of `stands` as she has flown long, and has all of it to land with; then he sits down again */ T[1] = D.at[1] + D.stands * this.stood - 0.10 * Math.abs(left.y) - 0.08 * Math.abs(lean); T[2] = D.side * lean; }
    for (let i = 0; i < n; i++) {
      H.clear(); H.water(h); if (i === 0) { const p = J.intake, w = H.speed(p, H.t3), u = H.look0[7].u; this.U = w[0] - u[0]; this.thrust = this.pump(this.U, this.wetIn, this.airIn); }
      { const p = J.intake; H.push(p[0], p[1], p[2], -0.5 * RHO * this.wetIn * (1 - this.airIn) * J.sticks * this.U * Math.abs(this.U), 0, 0); } // what sticks out under her: the grate of the intake, the plate behind it, the sponsons
      const a = this.bars * J.turns, T = this.thrust, k = this.bucket ? -J.back : 1; H.push(J.at[0], J.at[1], J.at[2], T * k * Math.cos(a), 0, -Math.max(0, T) * (this.bucket ? 0.5 : 1) * Math.sin(a)); // nozzle to starboard: the jet leaves to starboard, the stern goes to port, the bow to starboard. The bucket turns part of it forward
      { const w = H.wind, v = H.Vo, x = w[0] - v[0], y = w[1] - v[1], z = w[2] - v[2], l = Math.hypot(x, y, z), k = 0.5 * AIR * l; H.push(0, 0.75, 0, k * 0.62 * x, k * 1.6 * y, k * 1.5 * z); } if (h > 0) { const went = this.man ? '' : H.hold(this.to, h, { ...DRIVER.body, sink: DRIVER.body.sink + Math.max(0, (H.aim?.[1] ?? this.to[1]) - DRIVER.at[1]) /* down to the seat */ }); H.move(h); this.check(went); }
      if (this.man && h > 0) this.man.step(t + i * h, h, this.free);
    }
    if (deed === 'bail' && !this.man) this.off('bail', 1.5); this.note(dt);
  }
  // Off when his hold is gone (Hull.hold), when the ski lies on its side past what anybody can sit, or when water strikes him harder than he can hold
  check(went: string) {
    if (this.man) return; const H = this.hull, b = H.probes[1], S = H.S; this.load = Math.hypot(...S!) / (DRIVER.mass * G); if (this.age < 0.4) return;
    const why = H.R[4] < -0.15 ? 'flip' : went ? (b.f ? b.f * Math.hypot(b.u[0] - H.Vo[0], b.u[1] - H.Vo[1], b.u[2] - H.Vo[2]) : 0) > 600 ? 'swept' : { up: 'launch', down: 'legs', side: 'rail', fore: 'nose', back: 'tail' }[went] : ''; if (why) this.off(why);
  }
  off(why: string, jump = 0) { const o = this.hull.leave(); if (jump) { const R = this.hull.R, s = this.hull.look0[7].n[2] > 0 ? 1 : -1; o.v[0] += jump * R[2] * s; o.v[1] += jump; o.v[2] += jump * R[8] * s; } this.man = new Man({ mass: DRIVER.mass, ...o }); this.over = why; this.age = 0; }
  note(dt: number) { const H = this.hull, I = this.info; I.speed = Math.hypot(this.man ? this.man.v[0] : H.V[0], this.man ? this.man.v[2] : H.V[2]); I.rpm = 7600 * this.rpm; I.trigger = this.gas; I.thrust = this.thrust; I.load = this.load; I.wet = H.wetArea; if (H.wetArea < 0.02) this.up += dt; else { if (this.up > 0.1) { this.hits++; this.hit = Math.max(0, -H.V[1]); } this.up = 0; } I.air = this.up; I.hits = this.hits; I.hit = this.hit || 0; I.pitch = Math.asin(clamp(H.R[3], -1, 1)); I.roll = Math.atan2(-H.R[5], H.R[4]); }
  pose(o: Partial<SkiPose>) { const H = this.hull, p = H.world([0, 0, 0]); o.p = p; o.q = [...H.q]; o.mode = this.man ? 'swim' : 'drive'; o.steer = this.bars; o.throttle = this.gas; const c = this.man ? [...this.man.p] : H.world(H.r); o.rider = { com: c }; o.sits = [H.r[0] - DRIVER.at[0], H.r[1] - DRIVER.at[1], H.r[2] - DRIVER.at[2]]; o.bucket = this.bucket; return o; }
}
export { SIT };
