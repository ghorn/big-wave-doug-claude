// Thumbs in, intent out: picks the scheme, swaps hands, blends one scheme or assist setting into the next, and bounds the result.
import { neutral, bound, KEYS, mix, wrap } from './intent.js'; import { SCHEMES } from './schemes.js'; import { Assist, PRESETS } from './assist.js'; import { ease } from './balance.js'; import { fit } from './fit.js';
export const BLEND = 0.25; // seconds from one scheme to another
export class Controls {
  constructor({ scheme = 'one', assist = 'learn', swap = false, stance = 1, rise = true, gas = true, real = false } = {}) { this.real = real; this.grip = {}; this.intent = neutral(); this.prev = neutral(); this.memory = {}; this.t = 1; this.swap = swap; this.stance = stance; this.rise = rise; this.gas = gas; this.preset = assist; this.scheme = scheme; this.assist = new Assist(this.dials()); }
  dials() { const p = this.own ?? PRESETS[this.preset], s = SCHEMES[this.scheme], f = this.real && s.tuned || s.assist, d = f ? f(p) : p; return this.real && !this.own ? { ...d, S: p.T } : d; }
  custom(d) { this.own = d; this.assist.set(this.dials()); }
  use({ scheme = this.scheme, assist } = {}, instant = false) {
    if (scheme !== this.scheme) { this.scheme = scheme; this.memory = {}; if (!instant) { Object.assign(this.prev, this.intent, { assist: this.prev.assist }); this.t = 0; } }
    if (assist) { this.preset = assist; this.own = null; } this.assist.set(this.dials(), instant); if (instant) this.t = 1;
  }
  // From limp to standing: the thumbs take hold over the same quarter second, from neutral.
  wake() { neutral(this.prev); this.memory = {}; this.grip = {}; this.t = 0; }
  over(i, e) { const u = (this.turned ??= [{}, {}])[i]; u.on = e.on; u.x = e.x; u.y = -e.y; return u; }
  reset() { this.memory = {}; this.grip = {}; this.t = 1; }
  // rise: on a foil, thumb up flies higher. gas: thumb up is power in the wing. Both are switches on the test page; the schemes themselves are written the other way round.
  // ends: the two thumbs, left end first. held: the action is held down. c: { kind, heading, speed, stance, tack }. real: the ride is the one of src/ride/, see fit.js
  step(dt, ends, c, held = false) {
    const S = SCHEMES[this.scheme], o = neutral(this.intent), flip = this.swap && !S.fixed, first = S.thumbs === 1 ? ends[0] : ends[flip ? 1 : 0], second = S.thumbs === 1 ? ends[1] : ends[flip ? 0 : 1], foil = c.kind !== 'surf', rise = this.rise && foil, gas = this.gas && c.kind === 'wing' && S.power, whole = rise && S.thumbs === 1; // one thumb for all: turn it round whole, so that he stands tall as he rises
    const body = whole || gas === 'both' ? this.over(0, first) : first, other = gas ? this.over(1, second) : second;
    S.map(body, other, this.memory, c, dt, o); if ((rise && !whole) !== (gas === 'both')) o.fore = -o.fore;
    const A = this.asked ??= {}; A.roll = o.roll; A.fore = o.fore; A.crouch = o.crouch; A.sheet = o.sheet; A.look = o.look; // what the thumbs ask, before the help makes something else of it: for the hints
    if (this.real) { Object.assign(o.assist, this.assist.now); const raw = o.roll; fit(bound(o), c, this.grip, dt, !!S.arms); if (c.kind === 'surf' && c.wave && this.scheme !== 'catch' && o.look === null && o.assist.B >= 0.95) o.line = c.mode === 'tow' ? 0 : raw; } // with full help he is told where to go, not how far to lean; on the rope nothing yet, or he lets go leaning over
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / BLEND); const f = ease(this.t); for (const k of KEYS) o[k] = mix(this.prev[k], o[k], f); if (o.look !== null && this.prev.look === null) o.look = wrap(c.heading + f * wrap(o.look - c.heading)); }
    o.action = held ? 1 : 0;
    Object.assign(o.assist, this.assist.step(dt)); return bound(o);
  }
}
