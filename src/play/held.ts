// Held under after a fall: how long, how deep, what goes over him, and what is to be heard of it down there. Numbers only; it reads the water and where he is in it (as drawn, so it does not matter which part of the game moves him) and changes neither.
//   const held = new Held();   each frame: held.step(dt, { over, hips, q, field, t });   held.secs, held.deep, held.churn, held.near, held.text;   for (const e of held.events) e.name === 'bubble' ? sound.bubble(e.hz, e.strength) : sound.event(e.name, e.strength)
// Accounts of hold-downs at Mavericks and Nazare tell of 10 to 30 s, of a second wave going over before he is up, of blackness and of not knowing which way is up. How long it lasts is the water's doing: src/play/bail.js.
//   Sourced: a bubble of radius r rings at 3.26 / r Hz (r in m), and higher under pressure, by the root of 1 + depth / 10 (Minnaert 1933).
//   Estimated: his heart, 130 beats a minute from the fright and slower the longer he holds his breath, down to 85 (divers' hearts slow down; nobody has measured this one); how loud all of it is.
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const HELD = { gulp: 0.7, least: 3, ahead: 18, wave: 0.6, calm: 0.25, still: 2.5, again: 1 }; // s: a face out of the water for less than this is no breath; s under that are worth a word; m to either side of him where the next wave is listened for; rms m/s of white water over him that is a wave, and what is none; s without it before the next one counts; s under that are worth a word when he has only just been held down for long
export const ring = (r: number, deep = 0) => 3.26 / r * Math.sqrt(1 + Math.max(0, deep) / 10);
export const pulse = (secs: number) => 130 - 45 * ss(2, 14, secs); // beats a minute
export class Held {
  constructor() { this.events = []; this.w = {} as Water; this.reset(); }
  // secs: how long he has been without air; last: how long it was, once he has it again; waves: how many went over him since the one that took him; churn: how rough the water round him is, 0 to 1; near: white water over him or close by, 0 to 1
  reset() { this.later = false; this.secs = this.last = this.waves = this.deep = this.churn = this.near = this.out = this.clear = this.beat = this.air = this.hits = this.tick = this.goal = this.blow = 0; this.rand = 7; this.events.length = 0; }
  get under() { return this.secs - this.out; } // the same without the moment his face is out and it is not known yet whether that is a breath
  dice() { return (this.rand = this.rand * 16807 % 2147483647) / 2147483647; }
  over(F: Under, x: number, y: number, z: number, t: number) { const w = F.water(x, y, z, t, this.w); let most = w.turbulence || 0; if (w.air) return 0; const top = y + w.depth; for (const k of [0.5, 0.9]) most = Math.max(most, F.water(x, y + (top - y) * k, z, t, this.w).turbulence || 0); return most; } // the roughest water between here and the surface
  step(dt: number, { over, hips, q, field, t, rough = 0, rush = 1 }: Look) { // rough: how the water tears at him, rms m/s, if his body knows; rush: how many times faster than life time runs: his heart and the water at his ears do not
    this.events.length = 0; if (!over || !hips || field.open) { if (!over) this.reset(); return this; } if (!(dt > 0)) return this;
    const [a, b, c1, d] = q || [0, 0, 0, 1], H = [hips[0] + 0.62 * 2 * (a * b - c1 * d), hips[1] + 0.62 * (1 - 2 * (a * a + c1 * c1)), hips[2] + 0.62 * 2 * (b * c1 + a * d)], c = hips, w = field.water(H[0], H[1], H[2], t, this.w), wet = w.air ? field.roofAt(H[0], H[1], H[2], t) < 1e9 : w.depth > 0.06, f = 1 - Math.exp(-dt / 0.25); // H: his face. A hollow inside the roller is no air to breathe
    if (wet) { if (!this.secs) this.last = this.waves = this.hits = this.clear = 0; this.secs += dt; this.out = 0; } else if (this.secs) { this.out += dt; if (this.out < HELD.gulp) this.secs += dt; else { if (this.under > HELD.least) { this.last = this.under; this.later = true; this.events.push({ name: 'gasp', strength: clamp(this.secs / 12, 0.35, 1) }); } this.secs = 0; } }
    if (!this.secs) { this.deep = this.churn = this.near = 0; return this; }
    this.deep += ((wet ? w.depth : 0) - this.deep) * f; this.churn += (Math.max(ss(0, 1.8, wet ? w.turbulence || 0 : 0), wet ? ss(0.4, 2.2, rough) : 0) - this.churn) * f; this.near += (this.goal - this.near) * f;
    if ((this.tick -= dt) <= 0) { const gone = 0.2 - this.tick; this.tick = 0.2; /* five looks a second: each costs as much as a few of the ride's steps */ const here = this.over(field, c[0], c[1], c[2], t), by = Math.max(this.over(field, c[0] + HELD.ahead, c[1], c[2], t), this.over(field, c[0] - HELD.ahead, c[1], c[2], t));
      this.goal = Math.max(ss(0, 1.8, here), 0.55 * ss(0, 1.8, by)); if (here > HELD.wave) { if (!this.hits || this.clear > HELD.still) this.waves = this.hits++; this.clear = 0; } else if (here < HELD.calm) this.clear += gone; }
    // Two beats of the heart, heard from within, louder the longer he is without air
    const b0 = this.beat; this.beat += dt / rush * pulse(this.secs) / 60; const loud = 0.12 + 0.5 * ss(2, 10, this.secs); if (Math.floor(this.beat) > Math.floor(b0)) this.events.push({ name: 'heart', strength: loud }); if (Math.floor(this.beat - 0.3) > Math.floor(b0 - 0.3)) this.events.push({ name: 'heart', strength: 0.6 * loud });
    if ((this.blow -= dt / rush * this.churn) < 0) { this.blow = 0.35 + 0.9 * this.dice(); this.events.push({ name: 'thud', strength: this.churn * (0.35 + 0.65 * this.dice()) }); } // an eddy hits him
    this.air -= dt / rush * (1.5 + 16 * this.churn + 14 * Math.exp(-this.secs / 1.2)); if (this.air < 0) { this.air = 0.4 + 1.2 * this.dice(); const r = 0.0025 + 0.011 * this.dice() ** 2; this.events.push({ name: 'bubble', strength: 0.25 + 0.75 * this.dice(), hz: ring(r, this.deep) }); }
    return this;
  }
  // The quiet line: the seconds under, and when he has air again, how long it was. It stays until he goes on
  get text() { const s = this.under >= (this.later ? HELD.again : HELD.least) ? this.under : 0, n = this.waves; return s ? `Under ${Math.floor(s)} s` : this.last && !this.secs ? `Under for ${Math.round(this.last)} s${n ? n === 1 ? ', a second wave went over' : `, ${n} more waves went over` : ''}` : ''; }
}
import type { Water } from '../field.js';
// What is to be heard of it: a bubble has its own note
type Heard = { name: 'bubble'; strength: number; hz: number } | { name: 'gasp' | 'heart' | 'thud'; strength: number };
// The water as far as this file asks of it. The open sea has no roof, but nobody is held under there
interface Under { open?: boolean; water(x: number, y: number, z: number, t: number, o: Water): Water; roofAt(x: number, y: number, z: number, t: number): number }
interface Look { over: boolean; hips: ArrayLike<number> | null; q?: number[] | null; field: Under; t: number; rough?: number; rush?: number }
export interface Held extends Record<'secs' | 'last' | 'waves' | 'deep' | 'churn' | 'near' | 'out' | 'clear' | 'beat' | 'air' | 'hits' | 'tick' | 'goal' | 'rand' | 'blow', number> { events: Heard[]; w: Water; later: boolean }
