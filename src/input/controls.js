// Thumbs in, intent out: picks the scheme, swaps hands, blends one scheme or assist setting into the next, and bounds the result.
import { bites, boatLaw } from './asks.js';
import { neutral, bound, KEYS, mix, wrap } from './intent.js'; import { SCHEMES, turned, flies } from './schemes.js'; import { Assist, PRESETS } from './assist.js'; import { ease } from './balance.js'; import { fit } from './fit.js'; import { plain, bend } from './touch.js';
// Over the top of the wave and out: the corner of the pad between the whole turn and the weight on the tail, as surfers kick out. 0 to 1. However hard he only turns, that is a turn. Measured round the pad, so a thumb on its outline, a key and a stick get there: far: how far out, of the way to the rim; from, to: degrees down from the side, between which it is whole and at the outer two nothing. Read here, before the help makes less of the weight
export const CORNER = { far: [0.7, 0.9], from: [26, 38], to: [58, 70] }; const part = (r, x) => ease((x - r[0]) / (r[1] - r[0]));
export function overOf(roll, fore) { const x = Math.abs(plain(roll)), y = -plain(fore), a = Math.atan2(y, x) * 180 / Math.PI; return part(CORNER.far, Math.hypot(x, y)) * part(CORNER.from, a) * (1 - part(CORNER.to, a)); }
// Where that corner is on the rim, for the pad to show: degrees from the top, on either side
export const RIM = [90 + CORNER.from[1], 90 + CORNER.to[0]];
export const BLEND = 0.25; // seconds from one scheme to another
export class Controls {
  constructor({ scheme = 'one', swap = false, stance = 1, rise = false, gas = true, moves = false, real = false } = {}) { this.real = real; this.grip = {}; this.intent = neutral(); this.prev = neutral(); this.memory = {}; this.t = 1; this.swap = swap; this.stance = stance; this.rise = rise; this.gas = gas; this.moves = moves; this.preset = 'expert'; this.scheme = scheme; this.assist = new Assist(this.dials()); }
  dials(o = this.own ?? PRESETS.expert) { const p = this.real && this.foil && o.foil ? { ...o, ...o.foil } : o, s = SCHEMES[this.scheme], f = this.real && s.tuned || s.assist, d = f ? f(p) : p; return this.real && !this.own ? { ...d, S: p.T } : d; }
  custom(d) { this.own = d; this.assist.set(this.dials()); }
  use({ scheme = this.scheme, assist } = {}, instant = false) { instant ||= !!this.rested; // nobody steers yet: there is nothing to glide from
    if (scheme !== this.scheme) { this.scheme = scheme; this.memory = {}; if (!instant) { Object.assign(this.prev, this.intent, { assist: this.prev.assist }); this.t = 0; } }
    if (assist) { this.preset = 'expert'; this.own = null; } this.assist.set(this.dials(), instant); if (instant) this.t = 1;
  }
  // From limp to standing: the thumbs take hold over the same quarter second, from neutral.
  wake() { neutral(this.prev); this.memory = {}; this.grip = {}; this.t = 0; }
  over(i, e) { const u = (this.turned ??= [{}, {}])[i]; u.on = e.on; u.x = e.x; u.y = -e.y; return u; }
  reset() { this.memory = {}; this.pull = null; this.grip = {}; this.t = 1; neutral(this.intent); this.foil = undefined; this.assist.finish(); this.rested = true; /* a change of board or scheme for the next ride does not begin from the thumbs and the help of the last */ }
  // rise: on a foil, thumb up flies higher. gas: thumb up is power in the wing. Both are switches on the test page; the schemes themselves are written the other way round.
  // ends: the two thumbs, left end first. held: the action is held down. c: { kind, heading, speed, stance, tack }. real: the ride is the one of src/ride/, see fit.js
  step(dt, ends, c, held = false) {
    this.rested = false; const S = SCHEMES[this.scheme], o = neutral(this.intent), flip = this.swap && !S.fixed, first = S.thumbs === 1 ? ends[0] : ends[flip ? 1 : 0], second = S.thumbs === 1 ? ends[1] : ends[flip ? 0 : 1], foil = flies(c.kind), T = turned(S, c.kind, this); // one thumb for all: turned round whole, so that he stands tall as he rises
    if (c.kind && this.foil !== foil) { const first = this.foil === undefined; this.foil = foil; this.assist.set(this.dials(), first); } // A foil has different balance gains
    const body = T.first ? this.over(0, first) : first, other = T.second ? this.over(1, second) : second;
    S.map(body, other, this.memory, c, dt, o); { const y = other.on && !c.pump?.separate ? this.memory.y : undefined; this.pull = y === undefined || y > other.y - 0.02 ? null : { i: flip ? 0 : 1, y: T.second ? -y : y }; } /* a pull that goes on though the thumb is at the side, for the pad to show */ if (T.height) o.fore = -o.fore; if (this.moves && S.moves) o.wingYaw = -o.wingYaw; /* the thumb moves the wing, not him: back on the pad is where its back end lies on the screen, and with the wing back he turns up into the wind, the other way */ if (c.flagged && c.kind === 'wing' && !S.fixed) { o.crouch = 0.45 - 0.45 * (S.power === 'both' ? (first.y + second.y) / 2 : second.y); o.wingYaw = 0; } // the wing hangs behind him: up is up, and strokes pump
    const A = this.asked ??= {}; A.roll = o.roll; A.fore = o.fore; A.crouch = o.crouch; A.sheet = o.sheet; A.wingYaw = o.wingYaw; A.look = o.look; // what the thumbs ask, before the help makes something else of it: for the hints
    let thumb = 0; if (this.real) { Object.assign(o.assist, this.assist.now); o.assist.R = S.skill ? S.skill(o.assist) : 1; const raw = o.roll, back = o.fore; thumb = raw; fit(bound(o), c, this.grip, dt, !!S.arms); if ((c.kind === 'surf' || c.kind === 'surffoil') && c.wave && this.scheme !== 'catch' && o.look === null && (o.assist.B >= 0.5 || c.kind === 'surf' && bites(c.asks)) /* the edge of a surfboard is the same thumb at every level */) { o.line = c.mode === 'tow' ? c.steers ? plain(raw) /* how far out beside the ski: src/play/ropeline.js */ : 0 : bites(c.asks) ? raw : bend(raw); if (bites(c.asks)) { o.asks = c.asks; o.waits = !!c.waits; } o.over = overOf(raw, back); if (c.kind === 'surffoil') { if (c.mode !== 'stand') this.grip.steered = false; else if (Math.abs(o.line) > 0.05) this.grip.steered = true; if (!this.grip.steered) o.line = null; else if (Math.abs(o.line) <= 0.05) o.line = 0; } /* on a foil a thumb that was never down asks for nothing: he glides on level; after a turn he comes back to a line that the wave carries */ } } // with help the thumb is the lean itself, whole and for as long as it is held, and he keeps his line when it is let go; on the rope nothing yet, or he lets go leaning over
    if (this.real && c.behind && !c.wave && o.assist.B >= 0.5) {
      // Explicit gains in the pocket pilot's test rig. Player input uses the law below.
      const u = plain(thumb);
      o.line = c.mode === 'stand' || c.steers ? u * Math.abs(u) : 0;
    } else if (this.real && c.behind && !c.wave && c.kind === 'surf' && c.mode === 'stand' && o.look === null && bites(c.asks)) {
      // A wake has no incoming swell direction. Use the selected edge law
      // (or its boat equivalent) and keep the same rail limit as on a break.
      o.line = thumb;
      o.asks = boatLaw(c.asks);
      o.waits = !!c.waits;
    }
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / BLEND); const f = ease(this.t); if (c.shoulder) c.shoulder.blend = f; if (c.pump) c.pump.blend = f; for (const k of KEYS) o[k] = mix(this.prev[k], o[k], f); if (o.look !== null && this.prev.look === null) o.look = wrap(c.heading + f * wrap(o.look - c.heading)); }
    o.riderCircle = o.asks === 'curve' && c.riderCircle === true;
    o.pressFirst = c.pressFirst === true && c.kind === 'surf' && bites(o.asks);
    const bite = c.kind === 'surf' && o.asks === 'bite';
    o.oneResponse = bite && c.oneResponse === true;
    o.smoothAim = bite && !o.oneResponse && c.smoothAim === true;
    o.action = held ? 1 : 0;
    this.assist.step(dt); Object.assign(o.assist, this.assist.now); return bound(o);
  }
}
