// The wave, as a pure function of time. The same maths runs in src/shaders.js on the GPU;
// tests/parity checks that the two agree. Nothing here keeps state, so any instant can be
// evaluated directly: seek, replay, rollback and network sync need no history.
import { COLS, WIDTH, META, ROWS, LM, C0, T_PRE, T_POST, rowOf } from './layout.js';
import { BREAKS } from './breaks.js';
export const G = 9.81, CH = 8;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const softmin = (a, b, k) => { const m = Math.min(a, b), d = Math.abs(a - b) / k; return m - k * Math.log1p(Math.exp(-d)); };

export class WaveField {
  constructor(atlas, key = 'pipeline', settings = {}) { this.atlas = atlas; this.set(key, settings); }
  // settings: size, period, angle, hollow, wind, sets (multipliers / absolutes), seed
  set(key, settings = {}) {
    const b = BREAKS[key]; if (!b) throw new Error('unknown break ' + key);
    const s = { size: 1, period: b.period, angle: b.angle, hollow: b.hollow, wind: b.wind, sets: 1, seed: 1, ...settings };
    this.key = key; this.def = b; this.s = s;
    this.L = b.scale * s.size; this.C = C0 * Math.sqrt(G * this.L);
    this.tan = Math.tan(clamp(s.angle, 12, 75) * Math.PI / 180);
    this.ia = this.atlas.index[b.sec[0]]; this.ib = this.atlas.index[b.sec[1]];
    this.tda = this.atlas.sections[this.ia].td; this.tdb = this.atlas.sections[this.ib].td;
    // How many waves behind the newest one can still be standing somewhere on the reef.
    const r = b.reach + b.channel; this.before = Math.max(1, Math.ceil(((Math.hypot(r, b.peakWidth) - b.peakWidth) * this.tan / this.C + 14 * Math.sqrt(this.L * 1.2 / G)) / s.period));
    this.cache = new Map(); return this;
  }
  // Swell schedule: wave i reaches the peak at T. Sets rise and fall in size.
  wave(i) {
    let w = this.cache.get(i); if (w) return w;
    const { def: b, s } = this, n = b.setSize, ph = ((i % n) + n) % n, env = Math.sin(Math.PI * (ph + 0.7) / (n + 0.4));
    const L = this.L * (1 - s.sets * b.setDepth * (1 - env) + s.sets * b.jitter * 0.5 * (hash(i, s.seed) - 0.5));
    const m = Math.round(clamp(s.hollow + 0.5 * s.sets * (hash(i, s.seed + 9) - 0.5), 0, 1) * 48) / 48; // steps, so the renderer can keep a blended copy per wave
    w = { i, T: i * s.period + s.sets * b.jitter * s.period * (hash(i, s.seed + 3) - 0.5), L, tu: Math.sqrt(L / G), zp: s.sets * b.peakWidth * 1.3 * (hash(i, s.seed + 5) - 0.5), m, seed: 6.283 * hash(i, s.seed + 7), td: mix(this.tda, this.tdb, m) };
    if (this.cache.size > 512) this.cache.clear(); this.cache.set(i, w); return w;
  }
  // Waves that can matter at time t, shoreward first.
  active(t, before = 3, after = 5) {
    const n = Math.floor(t / this.s.period), out = []; for (let i = n - before; i <= n + after; i++) out.push(this.wave(i)); return out;
  }
  // Break clock at alongshore position z: everything that does not depend on the column.
  clock(w, z, t, o = {}) {
    const b = this.def, zr = b.dir * (z - w.zp), pw = b.peakWidth, d = Math.sqrt(zr * zr + pw * pw) - pw, side = zr >= 0 ? 1 : b.back;
    const along = d * side, xr = along * this.tan;
    const n = 0.5 * Math.sin(z / 61 + w.seed * 1.7) + 0.3 * Math.sin(z / 23 + w.seed * 2.9) + 0.2 * Math.sin(z / 9.1 + w.seed * 4.3);
    const tau = (t - w.T - xr / this.C) / w.tu + 0.22 * n;
    const open = smooth(b.reach - b.channel, b.reach + b.channel, zr >= 0 ? zr : -zr * (0.55 + 0.45 * b.back)), cap = mix(18, -1.5, Math.sqrt(open));
    const te = softmin(tau, cap, 0.35);
    const wedge = b.wedge ? 1 + b.wedge * (Math.exp(-((zr / b.wedgeWidth) ** 2)) - 0.35) : 1;
    o.tau = tau; o.te = te; o.open = open; o.along = along; o.xr = xr - b.wrap * zr * zr;
    o.amp = wedge * (1 - 0.45 * open) * mix(0.62, 1, smooth(-13, -2.5, tau)) * this.life(tau, open);
    o.shift = this.C * w.tu * (Math.min(te + T_PRE, 0) + (tau - te));
    return o;
  }
  life(tau, open) { return 1 - smooth(mix(10, 6, open), mix(14, 9, open), tau); } // a broken section dies sooner off the end of the reef
  // 1 inside a wave's strip, 0 at the joints with its neighbours, where both must agree on the wind chop.
  fade(j, x) { return smooth(0, 0.8 * (j.crest - j.rear), x - j.rear) * smooth(0, 0.8 * (j.front - j.crest), j.front - x); }
  // Alongshore position where the break clock reads tau on the down-the-line side (inverse of clock(), without its ragged term).
  peelZ(w, t, tau, { min = 0, max = this.def.reach } = {}) {
    const b = this.def, along = this.C * (t - w.T - tau * w.tu) / this.tan, d = Math.max(0, along) + b.peakWidth, zr = clamp(Math.sqrt(d * d - b.peakWidth ** 2), min, max);
    return w.zp + b.dir * zr;
  }
  breakSeconds(w) { const b = this.def, r = b.reach * 0.86; return (Math.hypot(r, b.peakWidth) - b.peakWidth) * this.tan / this.C + w.td * w.tu; }
  get peelSpeed() { return this.C / this.tan; }
  fetch(col, row, w, c) { // one channel, blended in time and between the two sections
    const D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, a = (r0 * WIDTH + col) * CH + c, b = a + WIDTH * CH, A = this.ia * S, B = this.ib * S;
    return mix(mix(D[A + a], D[A + b], f), mix(D[B + a], D[B + b], f), w.m);
  }
  crestX(w, z, t, o = {}) { this.clock(w, z, t, o); o.row = rowOf2(o.te, w.td); o.crest = o.xr + o.shift + w.L * this.fetch(META, o.row, w, 0); return o.crest; }
  joints(w, z, t, o = {}) { // strip limits shared with the neighbouring waves
    this.crestX(w, z, t, o); const c = o.crest; o.prev = this.crestX(this.wave(w.i - 1), z, t, {}); o.next = this.crestX(this.wave(w.i + 1), z, t, {});
    o.front = 0.5 * (c + o.prev); o.rear = 0.5 * (c + o.next); return o;
  }
  chop(x, z, t) { // small wind sea carried on the surface, metres
    const a = this.def.chop * (0.4 + this.s.wind / 12), k = 1 / Math.sqrt(this.def.scale / 10);
    return a * (0.42 * Math.sin((0.31 * x + 0.12 * z) * k + 1.55 * t * Math.sqrt(k)) + 0.30 * Math.sin((0.22 * x - 0.41 * z) * k - 1.9 * t * Math.sqrt(k)) + 0.20 * Math.sin((-0.63 * x + 0.37 * z) * k + 2.5 * t * Math.sqrt(k)) + 0.14 * Math.sin((0.55 * x + 0.86 * z) * k - 3.1 * t * Math.sqrt(k)));
  }
  // Surface point for column col (0..COLS-1) of wave w. j is from joints().
  point(w, j, col, z, t, o = {}) {
    const g = (col - LM.tip) / 7, rag = 0.05 * Math.exp(-g * g) * (Math.sin(z * 1.9 / Math.sqrt(w.L / 10) + w.seed * 5) + 0.7 * Math.sin(z * 4.3 / Math.sqrt(w.L / 10) + w.seed * 9)) * smooth(-0.2, 0.5, j.te);
    const row = rowOf2(j.te + rag, w.td), L = w.L, base = j.xr + j.shift, sp = Math.sqrt(G * L);
    const xm = this.fetch(META, j.row, w, 0);
    let x = base + L * (xm + this.fetch(col, row, w, 0)), y = L * j.amp * this.fetch(col, row, w, 1);
    if (col < 30) x = Math.max(x, j.rear); else if (col > LM.cave) x = Math.min(x, j.front);
    const taper = smooth(0, 0.9 * L, x - j.rear) * smooth(0, 0.9 * L, j.front - x); y *= taper;
    o.D = L * this.fetch(col, row, w, 4); o.label = x + o.D; o.x = x;
    o.y = y + mix(this.chop(x, z, t), this.chop(o.label, z, t), this.fade(j, x));
    o.u = sp * taper * this.life(j.tau, j.open) * this.fetch(col, row, w, 2); o.v = sp * j.amp * taper * this.fetch(col, row, w, 3); o.col = col; return o;
  }
  owner(x, z, t) { // which wave strip covers x
    const n = Math.floor(t / this.s.period); let best = null;
    for (let i = n - this.before - 1; i <= n + 90; i++) { const w = this.wave(i), j = this.joints(w, z, t); if (x <= j.front && x >= j.rear) return { w, j }; if (!best || x < j.rear) best = { w, j }; if (x > j.front) break; }
    return best;
  }
  // Every water surface at (x, z), top first. One layer on open water; three where the lip overhangs.
  layers(x, z, t) {
    const { w, j } = this.owner(x, z, t), out = [], a = {}, b = {}; this.point(w, j, 0, z, t, a);
    if (x < a.x) { const r = this.flat(x, z, t, 0); r.y = mix(r.y, this.chop(x + a.D, z, t), this.fade(j, x)); return [r]; }
    let p = a, q = b;
    for (let c = 1; c < COLS; c++) {
      this.point(w, j, c, z, t, q);
      if ((p.x <= x) !== (q.x <= x)) {
        const f = (x - p.x) / (q.x - p.x), dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1;
        out.push({ y: mix(p.y, q.y, f), nx: -dy / l, ny: dx / l, u: mix(p.u, q.u, f), v: mix(p.v, q.v, f), col: c - 1 + f, tau: j.te, td: w.td, wave: w.i, up: dx > 0 });
      }
      const s = p; p = q; q = s;
    }
    if (!out.length) return [this.flat(x, z, t, 0)];
    return out.sort((m, n) => n.y - m.y);
  }
  flat(x, z, t, D) { return { y: this.chop(x + D, z, t), nx: 0, ny: 1, u: 0, v: 0, col: -1, tau: -99, td: 1, wave: null, up: true }; }
  // Surface seen from height y: the sheet directly under a body, plus any roof above it.
  contact(x, y, z, t, slack = 0.5) {
    const L = this.layers(x, z, t); let under = null, roof = null;
    for (const l of L) if (!l.up && l.y > y) roof = l; // the lowest roof; a body under it can never stand on the sheet above
    for (const l of L) if (l.up && l.y <= y + slack && (!roof || l.y < roof.y)) { under = l; break; }
    return { surface: under || L[L.length - 1], roof, layers: L, inside: !!roof };
  }
}
export function rowOf2(te, td) { return clamp(rowOf(te, td), 0, ROWS - 1.001); }
