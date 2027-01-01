// The four dials that share the work between the rider's reflexes and the thumbs, and presets for them.
// All run from 0 to 1, 1 the most help. G reflexes (on the ride of src/ride/: how much of the small bumps is taken away, and how far he refuses a lean that his speed cannot carry; his reflexes are whole there at every setting), B holds the bank, H holds the foil height, S trims the wing.
// T is S for the ride of src/ride/: measured there, 0.5 to 0.6 lets the thumb use its whole travel.
// foil: what is different on the foils of src/ride/. With the surfboard's Expert he was down after 2 s there whatever the thumb did, so there he has some help.
import { mix } from './intent.js'; import { ease } from './balance.js';
export const PRESETS = {
  expert: { name: 'Expert', line: 'How hard he leans is up to you', G: 0, B: 0, H: 0, S: 0, T: 0, foil: { G: 0.35, B: 0.3, H: 0.2, T: 0.3, line: 'Lean and height are mostly up to you' } }
};
// One balance setup. Foils use their own Expert gains throughout the run.
// Individual dials remain available to controller experiments.
export function balance(foil) {
  const p = PRESETS.expert, f = foil ? p.foil : undefined;
  return { G: f?.G ?? p.G, B: f?.B ?? p.B, H: f?.H ?? p.H, S: f?.T ?? p.T };
}
export const presetsFor = kind => [{ id: 'expert', ...PRESETS.expert, ...(kind === 'surf' ? {} : PRESETS.expert.foil) }];
export const DIALS = ['G', 'B', 'H', 'S'];
export const gainOf = G => 0.4 + 1.6 * G; // the reflex gain of the balance law: Expert 0.4 on a surfboard. Above 1 he stands by himself
export const FADE = 1; // seconds from one setting to another
export class Assist {
  constructor(d = PRESETS.expert) { this.now = {}; this.from = {}; this.to = {}; this.t = 1; for (const k of DIALS) this.now[k] = this.from[k] = this.to[k] = d[k]; }
  set(d, instant = false) { let same = true; for (const k of DIALS) { same &&= this.to[k] === d[k]; } if (same && !instant) return; for (const k of DIALS) { this.from[k] = this.now[k]; this.to[k] = d[k]; if (instant) this.now[k] = d[k]; } this.t = instant ? 1 : 0; }
  finish() { this.t = 1; Object.assign(this.now, this.to); }
  step(dt) { if (this.t < 1) { this.t = Math.min(1, this.t + dt / FADE); const f = ease(this.t); for (const k of DIALS) this.now[k] = this.t < 1 ? mix(this.from[k], this.to[k], f) : this.to[k]; } return this.now; }
}
