// A sheet of water running up a slope and standing still, as on the standing-wave machines: the simplest test stand for holding a line. Node only, no picture. docs/DITCH.md
//   import { Sheet, stand } from './sheet.mjs'; const F = new Sheet({ slopes: [[15, 1], [45, 4]] }), G = stand(F, { high: 0.3, heading: 60 });
// Seen from the shore it moves like a wave: the shape runs toward +x at speed, into level water that rests. Seen from the shape, water comes in level at that speed, up a round foot, up the slopes, over a round top and away on a level that is higher.
// It is the same all along z and at all times. No lip, no foam, no wind, no chop.
//   slopes  [[degrees, up to this height in m], ...], from the foot up. One entry: one constant slope
//   speed   m/s of the shape over the resting water. Must exceed sqrt(2 g top), or the water would not get over
//   round   m, radius of the foot and of the bends between the slopes. Tight is hard on him: straight up it he weighs 1 + speed^2 / (9.81 round) times as much. Left out: 2.5 g on top of his weight at the most, or as wide as there is room for
//   crest   m, radius of the top
//   deep    m of water ahead of the foot. Where the water is slower it is deeper, so that as much goes out as comes in
// What it does with the water: its speed along the slope falls with height as a body's does that is thrown uphill, v^2 = speed^2 - 2 g y (Bernoulli, open surface); the same speed all the way down to the bottom. That leaves out the pressure in the bends, where the water at the bottom would be slower than at the surface: right for deep much smaller than round, a guess otherwise.
import { WaveField, CONTACT, FLOW, G } from '../src/field.js'; import { atlas } from '../tests/helpers.mjs'; import { windFor } from '../src/wind.js'; import { Game } from '../src/play/game.js';
const STEP = 0.01, RAD = Math.PI / 180; // m between the points of the drawn line
export class Sheet extends WaveField {
  constructor({ slopes = [[45, 6]], speed, round, crest, deep = 1 } = {}) { super(atlas, 'ditch', { size: 1, sets: 0, rough: 0, lull: 0, wind: 0 }); const top = slopes.at(-1)[1], least = Math.sqrt(2 * G * top); speed ??= 1.3 * least; if (!(speed > least)) throw new RangeError(`sheet: water at ${speed} m/s does not get ${top} m up, that takes ${least.toFixed(1)}`);
    const most = Math.max(...slopes.map(q => q[0])) * RAD; round ??= Math.min(speed ** 2 / (2.5 * G), 0.55 * slopes[0][1] / (1 - Math.cos(slopes[0][0] * RAD)), 0.55 * top / (1 - Math.cos(most))); crest ??= Math.min(round, 0.25 * top / (1 - Math.cos(most)));
    Object.assign(this, { slopes, top, round, crest, deep, C: speed }); const X = [0], Y = [0], A = [0]; let x = 0, y = 0, a = 0;
    for (const [deg, up] of [...slopes, [0, top]]) { const to = deg * RAD, last = !deg, turn = Math.sign(to - a) * STEP / (last ? crest : round); // from the slope before, round the bend, then straight on
      while (Math.abs(to - a) > 1e-12) { const b = Math.abs(to - a) <= Math.abs(turn) ? to : a + turn, m = (a + b) / 2; x += STEP * Math.cos(m); y += STEP * Math.sin(m); a = b; X.push(x); Y.push(y); A.push(a); }
      const next = last ? -1 : slopes[slopes.findIndex(s => s[0] === deg && s[1] === up) + 1], end = last ? 0 : next ? up : up - crest * (1 - Math.cos(to)); if (!last && y > end + 1e-9) throw new RangeError(`sheet: no room for ${deg} degrees below ${up} m with bends of ${round.toFixed(1)} m`); while (y < end) { x += STEP * Math.cos(a); y += STEP * Math.sin(a); X.push(x); Y.push(y); A.push(a); } }
    this.line = [X, Y, A].map(a => Float64Array.from(a)); this.long = x; this.lip = y; }
  get stands() { return this.top * 2; } // how big it is to the rider's eyes
  foot(t) { return this.C * t; } // x where the slope begins; it rises toward -x
  // y and the angle from level, d m behind the foot
  rise(d) { const [X, Y, A] = this.line, n = X.length - 1; if (d <= 0) return [0, 0]; if (d >= X[n]) return [Y[n], 0]; let a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; X[m] <= d ? a = m : b = m; } const u = (d - X[a]) / (X[b] - X[a]); return [Y[a] + u * (Y[b] - Y[a]), A[a] + u * (A[b] - A[a])]; }
  // m behind the foot where the sheet has this height
  behind(y) { const [X, Y] = this.line; let i = 1; while (i < Y.length - 1 && Y[i] < y) i++; return X[i - 1] + (X[i] - X[i - 1]) * Math.min(1, Math.max(0, (y - Y[i - 1]) / (Y[i] - Y[i - 1] || 1))); }
  one(x, t) { const [y, a] = this.rise(this.foot(t) - x), v = Math.sqrt(this.C ** 2 - 2 * G * y), s = Math.sin(a), c = Math.cos(a); return { y, nx: s, ny: c, nz: 0, u: this.C - v * c, v: v * s, w: 0, turbulence: 0, col: 40, l: 0, tau: -20, td: 1e3, wave: 1, up: true, depth: this.deep * this.C / v / c }; }
  bottom(x, z, t = this.now) { const h = this.one(x, t ?? 0); return h.y - h.depth; } // it runs along with the shape, so it needs the time: that of the last question
  layers(x, z, t) { this.now = t; return [this.one(x, t)]; }
  contact(x, y, z, t) { const L = this.layers(x, z, t); return { surface: L[0], roof: null, layers: L, inside: false }; }
  contactMany(p, t, out = new Float64Array(Math.floor(p.length / 3) * CONTACT.stride), n = Math.floor(p.length / 3), slack = 0, flow = null) { this.now = t; for (let i = 0; i < n; i++) { const h = this.one(p[3 * i], t), o = i * CONTACT.stride; out[o + CONTACT.y] = h.y; out[o + CONTACT.nx] = h.nx; out[o + CONTACT.ny] = h.ny; out[o + CONTACT.nz] = 0; out[o + CONTACT.u] = h.u; out[o + CONTACT.v] = h.v; out[o + CONTACT.roof] = Infinity; out[o + CONTACT.tau] = h.tau; out[o + CONTACT.col] = h.col; out[o + CONTACT.depth] = h.depth; if (flow) flow[i * FLOW.stride] = flow[i * FLOW.stride + 1] = 0; } return out; }
  tops(p, t, out, n) { for (let i = 0; i < n; i++) out[i * CONTACT.stride] = this.one(p[3 * i], t).y; return out; }
  roofAt() { return Infinity; }
  water(x, y, z, t, o = {}) { this.now = t; const h = this.one(x, t); o.depth = h.y - y; o.air = o.depth < 0; o.bed = h.y - h.depth; o.u = o.air ? 0 : h.u; o.v = o.air ? 0 : h.v; o.w = o.turbulence = 0; return o; }
}
// The game with him on it, ready to be driven with G.advance(). high: where, 0 foot, 1 top. heading: degrees, 0 straight down toward the level water, 90 along the slope to his right. speed: m/s through the water; the water carries him besides. ahead: m of level water before the foot, instead of high: there he starts with the shape's own speed, falls back and comes up the round foot by himself
export function stand(F, { high = 0.3, ahead, heading = 60, speed, board, aid = 'expert', stance = 1, t = 100 } = {}) {
  const air = windFor(F), G = new Game({ field: F, air }), a = heading * RAD, y = ahead == null ? high * F.top : 0, d = ahead == null ? F.behind(y) : -ahead, x = F.foot(t) - d, h = F.one(x, t);
  G.home?.(); G.use(F, air); G.set({ kind: 'surf', start: 'tow', board, aid, stance }); G.t = t; const far = 1e4;
  // The way he points, along the slope, and the speed over ground the game asks for: what the water does and what he does through it. Without a speed he goes as fast as it takes to stay level with the shape
  const f = Math.cos(a), g = Math.sin(a), r = -f * h.nx / h.ny, l = Math.hypot(1, r), own = speed ?? Math.min(2 * F.C, (F.C - h.u) * l / Math.max(0.3, f)), over = Math.hypot(h.u + own * f / l, h.v + own * r / l, own * g / l);
  G.plan = { open: false, deep: false, wave: 1, name: 'sheet', dir: 1, t, release: t, breaks: t + far, room: far, lead: far, until: t + far, crest: F.C, pace: F.C, hold: far, height: F.top, peak: 0, end: far, start: { x, y: h.y, z: 0, heading: a, speed: over, start: 'tow' }, good: true, stood: 9, kept: 1, tested: 0, secs: 9 };
  G.next = null; G.job = null; G.place(G.plan.start, t); G.go('ready'); G.start(); return G; }
