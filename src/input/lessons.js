// The three lines of help for a scheme, and how the page knows that a line has been learned: by the player doing it, not by time.
import { SCHEMES } from './schemes.js';
const both = (m, x, at) => { if (x > at) m.r = true; if (x < -at) m.l = true; return !!(m.r && m.l); }, held = (m, on, dt, secs) => (m.t = on ? (m.t || 0) + dt : 0) >= secs;
const SKILL = {
  lean: (m, i, r) => both(m, r.heading - (m.h ??= r.heading), 0.12) || both(m.b ??= {}, i.roll, 0.3), fore: (m, i) => both(m, i.fore, 0.35), twist: (m, i, r, dt) => held(m, Math.abs(i.twist - 0.45 * i.roll) > 0.3, dt, 0.3),
  turns: (m, i, r) => { const s = i.roll > 0.3 ? 1 : i.roll < -0.3 ? -1 : 0; if (s && s !== m.s) { m.s = s; m.n = (m.n || 0) + 1; } return m.n >= 4; },
  height: (m, i, r) => { m.lo = Math.min(m.lo ?? 9, r.height); m.hi = Math.max(m.hi ?? -9, r.height); return both(m, i.fore, 0.2) && m.hi - m.lo > 0.15; },
  stroke: (m, i, r, dt) => { m.age = (m.age || 0) + dt; const s = i.crouch > 0.5 ? 1 : i.crouch < 0.25 ? -1 : 0; if (s && s !== m.s) { m.s = s; m.n = m.age < 0.7 ? (m.n || 0) + 1 : 0; m.age = 0; } return m.n >= 6; },
  power: (m, i, r, dt) => { if (held(m, i.sheet > 0.6, dt, 0.8)) m.full = true; return !!m.full && i.sheet < 0.3; }, pull: (m, i, r, dt) => held(m, i.sheet > 0.6, dt, 1.5), yaw: (m, i, r, dt) => held(m, Math.abs(i.wingYaw) > 0.3, dt, 0.4), tilt: (m, i, r, dt) => held(m, Math.abs(i.wingTilt) > 0.3, dt, 0.4),
  crouch: (m, i) => { if (i.crouch > 0.65) m.d = true; if (i.crouch < 0.12) m.u = true; return !!(m.d && m.u); }, look: (m, i, r) => { if (i.look === null) return false; const d = Math.abs(Math.atan2(Math.sin(i.look - r.heading), Math.cos(i.look - r.heading))); if (d > 0.3) m.far = true; return !!m.far && d < 0.12; },
  saves: (m, i, r) => r.measures.saves - (m.from ??= r.measures.saves) >= 3, hip: (m, i) => Math.abs(i.hip) > 0.9
};
SKILL.stroke2 = SKILL.stroke;
// The lines of a scheme in words for this board, these hands and this foil height setting; and the names of the left and right thumb.
export function lines(scheme, kind, { swap = false, rise = true, gas = true } = {}) { const S = SCHEMES[scheme], b = S.thumbs === 1 ? 'Your' : swap ? 'Right' : 'Left', o = swap ? 'Left' : 'Right', say = { B: b, O: o, b: b.toLowerCase(), o: o.toLowerCase(), U: rise ? 'higher' : 'lower', D: rise ? 'lower' : 'higher', P: gas ? 'up' : 'down', Q: gas ? 'down' : 'up' }; return S.teach[kind].map(t => t.replace(/\{(\w)\}/g, (_, k) => say[k])); }
export function padsFor(scheme, swap, gas = true) { const S = SCHEMES[scheme], p = S.pads.map(t => t.replace('{P}', gas ? 'up' : 'down')); return swap && !S.fixed && S.thumbs === 2 ? [p[1], p[0]] : p; }
export class Lessons {
  constructor(done = {}) { this.done = done; this.key = ''; this.m = []; }
  use(kind, scheme) { const key = kind + '/' + scheme; if (key === this.key) return; this.key = key; this.kind = kind; this.scheme = scheme; this.m = [{}, {}, {}]; this.done[key] ??= [false, false, false]; }
  // Returns true when a line was just learned.
  step(run, dt) { const d = this.done[this.key], names = SCHEMES[this.scheme].learn[this.kind]; let news = false; for (let k = 0; k < 3; k++) if (!d[k] && SKILL[names[k]](this.m[k], run.controls.intent, run, dt)) { d[k] = true; news = true; } return news; }
  get state() { return this.done[this.key]; } get mastered() { return this.state.every(Boolean); }
  forget() { this.done[this.key] = [false, false, false]; this.m = [{}, {}, {}]; }
  lines(o) { return lines(this.scheme, this.kind, o); }
}
