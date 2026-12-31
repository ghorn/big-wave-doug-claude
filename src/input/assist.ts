// The four dials that share the work between the rider's reflexes and the thumbs, and presets for them.
// All run from 0 to 1, 1 the most help. G reflexes (on the ride of src/ride/: how much of the small bumps is taken away, and how far he refuses a lean that his speed cannot carry; his reflexes are whole there at every setting), B holds the bank, H holds the foil height, S trims the wing.
// T is S for the ride of src/ride/: measured there, 0.5 to 0.6 lets the thumb use its whole travel.
// foil: what is different on the foils of src/ride/. With the surfboard's Expert he was down after 2 s there whatever the thumb did, so there he has some help.
import { mix, type Dial, type Help } from './intent.js'; import { ease } from './balance.js';
// foil: what a dial is on a board with a foil
export interface Preset extends Help { name: string; line: string; T: number; foil?: Partial<Help> & { T?: number; line?: string } }
export const PRESETS: Record<string, Preset> = {
  learn: { name: 'Learn', line: 'He balances by himself, you only steer', G: 1, B: 1, H: 1, S: 0.6, T: 0.6 },
  ride: { name: 'Helped', line: 'He leans no harder than the water can hold', G: 0.625, B: 0.6, H: 0.5, S: 0.3, T: 0.5, foil: { G: 1, B: 1, H: 1, S: 0.6, T: 0.6, line: 'He balances by himself, you only steer' } },
  raw: { name: 'Raw', line: 'Nearly every bump, and little help to steer', G: 0.125, B: 0, H: 0.2, S: 0, T: 0.3, foil: { G: 0.35, B: 0.3 } },
  expert: { name: 'Expert', line: 'How hard he leans is up to you', G: 0, B: 0, H: 0, S: 0, T: 0, foil: { G: 0.35, B: 0.3, H: 0.2, T: 0.3, line: 'Lean and height are mostly up to you' } }
};
// What the ride really gets of a preset, as Controls.dials() has it: on a foil its own numbers, and the wing's trim from T
export const helpOf = (id: string | undefined, foil: boolean): Partial<Preset> & { S: number } => { const o: Preset | undefined = PRESETS[id!]; return o ? { ...o, ...(foil && o.foil), S: o.T } : { S: 0.6 }; };
export const OFFERED = ['ride', 'expert']; // the two a player can choose (user, 30 Dec: "only two actual modes"). Learn is what everybody has until he stands on the wave (src/play/game.js, SAME); Raw is only for rides of older releases
// A surfboard on a wave has one level, Expert, and nothing to choose (user, 31 Dec: develop only that one until it is right). Until he stands everybody has full help there, and it is gone .55 s later (src/play/game.js, SAME). own: who rides lying down with help of their own. Foils, the wing, the boat's wake and open water keep the two
export const oneLevel = (kind: string, wave: boolean, own = false) => kind === 'surf' && wave && !own;
export const presetsFor = (kind: string) => OFFERED.map(id => ({ id, ...PRESETS[id], ...(kind === 'surf' ? {} : PRESETS[id].foil) })); // as they are on a board
export const DIALS: Dial[] = ['G', 'B', 'H', 'S'];
export const gainOf = (G: number): number => 0.4 + 1.6 * G; // the reflex gain of the balance law: Learn 2, Ride 1.4, Raw 0.6, Expert 0.4. Above 1 he stands by himself
export const FADE = 1; // seconds from one setting to another
export interface Assist { now: Help; from: Help; to: Help; t: number }
export class Assist {
  constructor(d: Help = PRESETS.learn) { this.now = {} as Help; this.from = {} as Help; this.to = {} as Help; this.t = 1; for (const k of DIALS) this.now[k] = this.from[k] = this.to[k] = d[k]; }
  set(d: Help, instant = false) { let same = true; for (const k of DIALS) { same &&= this.to[k] === d[k]; } if (same && !instant) return; for (const k of DIALS) { this.from[k] = this.now[k]; this.to[k] = d[k]; if (instant) this.now[k] = d[k]; } this.t = instant ? 1 : 0; }
  finish() { this.t = 1; Object.assign(this.now, this.to); }
  step(dt: number): Help { if (this.t < 1) { this.t = Math.min(1, this.t + dt / FADE); const f = ease(this.t); for (const k of DIALS) this.now[k] = this.t < 1 ? mix(this.from[k], this.to[k], f) : this.to[k]; } return this.now; }
}
