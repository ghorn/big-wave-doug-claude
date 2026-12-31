// The wave, as a pure function of time. The same maths runs in src/shaders.js on the GPU;
// tests/parity checks that the two agree. Nothing here keeps state, so any instant can be
// evaluated directly: seek, replay, rollback and network sync need no history.
import { COLS, WIDTH, META, ROWS, ROW_V, ROW_T, LM, C0, T_PRE, T_POST, POST_K, SETTLE, rowOf, tauOf, WRAP } from './layout.js';
import { BREAKS } from './breaks.js'; import { KINDS, shares } from './kinds.js'; import { flowOf, outline, flowAt, bedAt, steep } from './flow.js'; import { makeRough, sea, span, spread, gains, shelfOf, shelf, lower, boil, TILE } from './rough.js'; import { rises, relief, again } from './relief.js';
export const G = 9.81, CH = 8;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
// The reef line: how far in the reef's edge lies, over the tangent of the peel angle, at d metres along it from the peak. Its slope goes from 1 to w.after around d = w.fast, over about BEND metres.
export const BEND = 12, reefAt = (w, d) => { const u = d - w.fast; return d + (w.after - 1) * 0.5 * (u + Math.sqrt(u * u + BEND * BEND) + w.fast - Math.sqrt(w.fast * w.fast + BEND * BEND)); };
export const reefInverse = (w, y) => { const A = 0.5 * (w.after - 1), m = y - w.fast - A * (w.fast - Math.sqrt(w.fast * w.fast + BEND * BEND)); return w.fast + ((1 + A) * m - A * Math.sqrt(m * m + w.after * BEND * BEND)) / w.after; };
const softmin = (a, b, k) => { const m = Math.min(a, b), d = Math.abs(a - b) / k; return m - k * Math.log1p(Math.exp(-d)); };
// The ragged lip shifts the section clock by RAG[column] times ragged(), which stays within +-RAG_MAX.
const RAG = Float64Array.from({ length: COLS }, (_, c) => { const g = (c - LM.tip) / 7; return 0.035 * Math.exp(-g * g); }), RAG_MAX = 1.6;
// What a query may skip, measured once from the atlas. x rises with the column over [0, a] and [b, last] of each row, so those runs can be bisected.
// The lip band [r0, r1] is every column that the ragged term can move by more than TINY wave units; only outside it is the term left out of the search.
// TINY is below the last bit of x: a body placed exactly on a surface point must get the same answer, and in the collapsed tube 30 columns share one x.
const TINY = 1e-17, plans = new WeakMap();
export function plan(atlas) {
  let P = plans.get(atlas); if (P) return P; const D = atlas.data, S = atlas.stride, n = atlas.sections.length, runs = new Uint8Array(n * ROWS * 2), step = new Float64Array(COLS), row = WIDTH * CH;
  for (let s = 0; s < n; s++) for (let r = 0; r < ROWS; r++) {
    const o = s * S + r * row; let a = 0, b = COLS - 1; while (a < COLS - 1 && D[o + (a + 1) * CH] >= D[o + a * CH]) a++; while (b > 0 && D[o + (b - 1) * CH] <= D[o + b * CH]) b--; runs[(s * ROWS + r) * 2] = a; runs[(s * ROWS + r) * 2 + 1] = b;
    if (r) for (let c = 0; c < COLS; c++) step[c] = Math.max(step[c], Math.abs(D[o + c * CH] - D[o - row + c * CH]));
  }
  const rate = Math.max(ROW_V / T_PRE, (ROW_T - ROW_V) / Math.min(...atlas.sections.map(s => s.td)), (ROWS - 1 - ROW_T) * POST_K / (T_POST * Math.log(1 + POST_K))); // fastest rows per unit of section time
  let r0 = COLS, r1 = -1; for (let c = 0; c < COLS; c++) if (RAG_MAX * RAG[c] * rate * step[c] > TINY) { r0 = Math.min(r0, c); r1 = c; }
  plans.set(atlas, P = { runs, r0, r1 }); return P;
}
// Scratch for queries. Reused, never read before it is written, except that a crest already worked out for the same wave, z and t is not worked out again.
const tilt = { x: 0, t: 0, a: 0, k: 1, s: 0, e: 0 }, J0 = () => ({ tau: 0, te: 0, open: 0, along: 0, xr: 0, amp: 0, shift: 0, row: 0, crest: 0, prev: 0, next: 0, front: 0, rear: 0, life: 1, push: 1 }), P0 = () => ({ D: 0, label: 0, x: 0, y: 0, u: 0, v: 0, col: 0, row: 0, k: 0 });
const slots = Array.from({ length: 8 }, () => ({ w: null, z: 0, t: 0, j: J0() })), hits = Array.from({ length: COLS }, () => ({ y: 0, nx: 0, ny: 0, nz: 0, u: 0, v: 0, w: 0, turbulence: 0, dx: 0, dy: 0, du: 0, dv: 0, dw: 0, ry: 0, ru: 0, rv: 0, col: 0, tau: 0, td: 0, wave: null, up: true })), pa = P0(), pb = P0(), ja = J0(), jb = J0();
// Columns of one slice, worked out as they are asked for and kept for the last few slices: x y l row = the smooth section, X Y = with the chop and steps on it, q tx f = squeeze, how level, blend between waves, g b k = gains().
const slice = () => ({ w: null, z: 0, t: 0, rag: 0, j: null, id: 0, had: new Int32Array(COLS), got: new Int32Array(COLS), ...Object.fromEntries(['x', 'y', 'l', 'row', 'X', 'Y', 'q', 'tx', 'ty', 'f', 'g', 'b', 'k', 'r', 'B'].map(k => [k, new Float64Array(COLS)])), rid: new Int32Array(COLS) }), slices = Array.from({ length: 8 }, slice); let turn = 0, stamp = 0;
const bump = { l: 0, z: 0, v: 0, u: 0, w: 0, rh: 0, rl: 0, rz: 0, rv: 0, sl: 0, sz: 0, sv: 0, bl: 0, bz: 0, bv: 0, calm: 1 }, gain = { g: 0, b: 0, k: 0, q: 1 }, rise = { w: 0, r: 0, lip: 0, hl: 0, hz: 0, ht: 0 }, clear = o => { o.l = o.z = o.v = o.u = o.w = o.rh = o.rl = o.rz = o.rv = o.sl = o.sz = o.sv = o.bl = o.bz = o.bv = 0; o.calm = 1; return o; };
const blend = (D, a, b, f, m) => { const n = WIDTH * CH; return mix(mix(D[a], D[a + n], f), mix(D[b], D[b + n], f), m); }; // one channel at a in section A and b in section B
const roofOf = (L, n, y) => { let r = -1; for (let i = 0; i < n; i++) if (!L[i].up && L[i].y > y) r = i; return r; }; // the lowest roof; a body under it can never stand on the sheet above
const underOf = (L, n, y, roof) => { for (let i = 0; i < n; i++) if (L[i].up && L[i].y <= y && (roof < 0 || L[i].y < L[roof].y)) return i; return n - 1; };
export const FLOW = { w: 0, turbulence: 1, stride: 2 }; // what contactMany() writes to its flow array
export const CONTACT = { y: 0, nx: 1, ny: 2, u: 3, v: 4, roof: 5, tau: 6, col: 7, nz: 8, depth: 9, stride: 10 }; // what contactMany() writes for each point. depth: surface to sea floor

export class WaveField {
  constructor(atlas, key = 'pipeline', settings = {}) { this.atlas = atlas; this.set(key, settings); }
  // settings: size, period, angle, hollow, wind, sets (multipliers / absolutes), swell (its angle, -1 to 1), seed, rough and shelves (multipliers for bumps and how often a wave has a shelf), kind (a key from src/kinds.js: every wave is of that kind)
  set(key, settings = {}) {
    const b = BREAKS[key]; if (!b) throw new Error('unknown break ' + key);
    const s = { size: 1, period: b.period, angle: b.angle, hollow: b.hollow, wind: b.wind, sets: 1, swell: 0, seed: 1, ...settings };
    this.key = key; this.def = b; this.s = s;
    this.L = b.scale * s.size; this.C = C0 * Math.sqrt(G * this.L);
    this.tan = Math.tan(clamp(s.angle, 12, 75) * Math.PI / 180);
    this.ia = this.atlas.index[b.sec[0]]; this.ib = this.atlas.index[b.sec[1]];
    this.tda = this.atlas.sections[this.ia].td; this.tdb = this.atlas.sections[this.ib].td;
    this.kinds = KINDS[key].kinds; if (s.kind && !this.kinds.some(k => k.key === s.kind)) throw new Error(`unknown kind ${s.kind} at ${key}`); this.shares = shares(key, s.swell, s.size, s.sets); this.lean = Math.min(1, this.shares[0] / Math.max(1e-9, Math.abs(this.kinds.reduce((a, k, n) => a + this.shares[n] * (k.set || 0), 0)))); this.cache = new Map();
    const on = this.kinds.filter((k, i) => s.kind ? k.key === s.kind : this.shares[i] > 0); this.sizes = on.flatMap(k => k.size || [1, 1]);
    // The ride of the main kind, seconds; how far from the middle any wave reaches; and how many waves behind the newest one can still be standing somewhere on the reef.
    const span = on.flatMap(k => [0, 1].map(q => ({ ...this.shape(k, s.size * (k.size || [1])[0] * (1 - s.sets * b.setDepth), n => n === 21 ? 1 : q), L: this.L * (k.size || [1, 1])[1], share: s.kind ? 1 : this.shares[this.kinds.indexOf(k)] }))), end = w => this.ride(w, w.reach + b.channel) + Math.max(0, w.dx) / this.C; this.rideTime = this.breakSeconds({ ...this.shape(this.kinds[0], 1, () => 0.5), tu: Math.sqrt(this.L / G), td: this.tda });
    this.span = Math.max(...span.map(w => Math.abs(w.at) + w.reach)); Object.assign(this, this.bounds()); this.setSurge(span);
    const S = this.surge, stand = S.on ? w => S.hold * Math.sqrt(w.L * 1.2 / G) + S.last : w => 14 * Math.sqrt(w.L * 1.2 / G); this.before = Math.max(1, Math.ceil(Math.max(...span.map(w => end(w) + stand(w))) / s.period));
    this.R = makeRough(b, s); this.plan = plan(this.atlas); this.flow = flowOf(this.atlas, this.ia, this.ib); return this;
  }
  // The surge that a broken wave turns into. Without one: a broken wave goes on at swell speed while it fades.
  // hold: section time at which its shape stops changing. Past a line on the inner reef crests run at rate times the swell speed, whatever their size or age. In shallow water speed belongs to the
  // place, not to the wave, and so no wave can catch another. The line, x = e0 + ea or eb * d(z), is where waves of the usual kinds stop changing.
  setSurge(span) {
    const { def: b, C } = this, S = b.surge; if (!S) { this.surge = { hold: 99, rate: 1, last: 1e9, edge: 1e4, on: 0 }; return; }
    const hold = this.old = Math.min(this.old, S.hold), p = b.peakWidth, row = rowOf2(hold, this.tda), D = this.L * this.fetch(META, row, { m: clamp(this.s.hollow, 0, 1) }, 0);
    const far = z => { let x = -1e9; for (const w of span) if (w.share > 0.1 || w.share === Math.max(...span.map(q => q.share))) { const zr = w.dir * (z - w.at); x = Math.max(x, w.dx + reefAt(w, Math.hypot(zr, p) - p) * (zr >= 0 ? 1 : b.back) * w.tan); } return x - this.bend(z) + D; };
    const z = 0.8 * b.reach, d = Math.hypot(z, p) - p, e0 = far(0); this.surge = { ...S, hold, on: 1, rate: Math.min(1, S.speed / C), e0, ea: (far(z) - e0) / d, eb: (far(-z) - e0) / d };
  }
  bend(z) { return this.def.wrap * z * z / (1 + z * z / (WRAP * WRAP)); } // how far a crest lags behind the swell's own line, because it feels the bottom beside the reef
  // Moves the crest to where the surge has it. The water in its roller already moves at about that speed, so it is not slowed.
  settle(o, z) { const S = this.surge; if (!S.on) return; const p = this.def.peakWidth, u = o.crest - S.e0 - (z >= 0 ? S.ea : S.eb) * (Math.hypot(z, p) - p); if (u <= 0) return; const m = (S.rate - 1) * (u - SETTLE * (1 - Math.exp(-u / SETTLE))); o.crest += m; o.shift += m; }
  // The farthest a crest now at x could have come without slowing down.
  unsettle(x, z) { const S = this.surge; if (!S.on) return x; const p = this.def.peakWidth, u = x - S.e0 - (z >= 0 ? S.ea : S.eb) * (Math.hypot(z, p) - p); return u > 0 ? x - u + u / S.rate : x; }
  // What sets one kind of wave apart, with every range drawn by r(n), 0 to 1. tan: slope of the reef line. dx, at: where it breaks, metres further in and along the reef. Bigger waves break further out.
  shape(k, size, r) {
    const b = this.def, a = this.s.angle, q = (v, n, d) => v ? mix(v[0], v[1], r(n)) : d;
    return { kind: k.key, name: k.name, dir: b.dir * (k.dir || 1), tan: Math.tan(clamp(q(k.angle, 21, b.angle) * a / b.angle, 4, 75) * Math.PI / 180), at: b.dir * q(k.at, 22, 0), dx: q(k.out, 23, 0) - b.seaward * (size - 1), limit: q(k.limit, 24, this.old), fast: q(k.fast, 25, 1000), after: k.after || 1, reach: k.reach || b.reach, wedge: k.wedge ?? 1, hollow: q(k.hollow, 26, 0) };
  }
  // The kind of wave i. A kind with set = 1 or -1 comes more often among the big or small waves of a set, by as much as it comes less often among the others (lean: less so when the main kind has no share left to give).
  pick(i, e) {
    const { kinds: K, s } = this; if (s.kind) return K.find(k => k.key === s.kind); let u = hash(i, s.seed + 60); // with seed 1 the first waves shown, 2 to 4, are of the main kind
    for (let n = K.length - 1; n; n--) if ((u -= this.shares[n] * (1 + (K[n].set || 0) * this.lean * e)) < 0) return K[n]; return K[0];
  }
  // Swell schedule: wave i breaks at the peak at T. Without its kind's dx it would have been there at due. Sets rise and fall in size.
  wave(i) {
    let w = this.cache.get(i); if (w) return w;
    const { def: b, s } = this, n = b.setSize, ph = ((i % n) + n) % n, envAt = p => Math.sin(Math.PI * (p + 0.7) / (n + 0.4)), env = envAt(ph), all = Array.from({ length: n }, (_, p) => envAt(p)), mean = all.reduce((a, c) => a + c, 0) / n;
    const k = this.pick(i, (env - mean) / Math.max(...all.map(e => Math.abs(e - mean)), 1e-9)), r = p => 0.5 + Math.min(1, Math.abs(s.sets)) * (hash(i, s.seed + p) - 0.5), L = this.L * (k.size ? mix(k.size[0], k.size[1], r(27)) : 1) * (1 - s.sets * b.setDepth * (1 - env) + s.sets * b.jitter * 0.5 * (hash(i, s.seed) - 0.5));
    const kind = this.shape(k, L / b.scale, r), m = Math.round(clamp(s.hollow + kind.hollow + 0.5 * s.sets * (hash(i, s.seed + 9) - 0.5), 0, 1) * 48) / 48; // steps, so the renderer can keep a blended copy per wave
    const due = i * s.period + s.sets * b.jitter * s.period * (hash(i, s.seed + 3) - 0.5); w = { i, ...kind, due, T: due + kind.dx / this.C, L, tu: Math.sqrt(L / G), zp: kind.at + s.sets * b.peakWidth * 1.3 * (hash(i, s.seed + 5) - 0.5), m, seed: 6.283 * hash(i, s.seed + 7), td: mix(this.tda, this.tdb, m), shelf: null }; w.shelf = shelfOf(this.R, b, s, w, z => this.clock(w, z, 0).xr);
    if (this.cache.size > 512) this.cache.clear(); this.cache.set(i, w); return w;
  }
  // Waves that can matter at time t, shoreward first.
  active(t, before = 3, after = 5) {
    const n = Math.floor(t / this.s.period), out = []; for (let i = n - before; i <= n + after; i++) out.push(this.wave(i)); return out;
  }
  // How far a crest can be from C (t - due) - wrap z^2 over every wave and moment of this swell. Crests ride at C until the section starts and then fall behind it.
  // lag is the least value. old is the latest section time at which no wave can be caught by the one behind it: 14 on ordinary swells, less when giant waves come close together. There whitewater rides on unchanged while it fades.
  bounds() {
    const { def: b, s, L, C } = this, spread = Math.abs(s.sets) * b.jitter * 0.25, D = this.atlas.data, X = (r, f) => f(...[this.ia, this.ib].map(i => D[(i * this.atlas.stride) + (r * WIDTH + META) * CH])), dip = Array.from({ length: b.setSize }, (_, k) => 1 - s.sets * b.setDepth * (1 - Math.sin(Math.PI * (k + 0.7) / (b.setSize + 0.4))));
    const s0 = Math.sqrt(L * Math.min(...this.sizes) * Math.max(0, Math.min(...dip) - spread)), s1 = Math.sqrt(L * Math.max(...this.sizes) * (Math.max(...dip) + spread)), k = C / Math.sqrt(G), td = Math.max(this.tda, this.tdb), wave = (q, te, x) => q * (q * x - k * te), low = (te, x) => wave(x > 0 ? clamp(k * te / (2 * x), s0, s1) : s1, te, x), ragged = 0.22 * k * s1;
    let high = -1e9; const least = []; for (let r = 0; r < ROWS - 1; r++) { const x = Math.max(X(r, Math.max), X(r + 1, Math.max)); high = Math.max(high, wave(s0, tauOf(r, td), x), wave(s1, tauOf(r, td), x)); least.push(low(tauOf(r + 1, td), Math.min(X(r, Math.min), X(r + 1, Math.min)))); }
    high = Math.max(high, T_PRE * k * s1 + s1 * s1 * X(0, Math.max), T_PRE * k * s0 + s0 * s0 * X(0, Math.max));
    const room = C * s.period * (1 - Math.abs(s.sets) * b.jitter) - high - 2 * ragged - 0.5 * L; let m = 1e9, r = 0; for (; r < ROWS - 1 && (tauOf(r + 1, td) < td + 2 || room + least[r] > 0); r++) m = Math.min(m, least[r]);
    return { lag: Math.min(m, low(-T_PRE, X(0, Math.min))) - ragged, old: Math.min(T_POST, tauOf(r, td)) };
  }
  // Break clock at alongshore position z: everything that does not depend on the column.
  clock(w, z, t, o = {}) {
    const b = this.def, zr = w.dir * (z - w.zp), pw = b.peakWidth, d = Math.sqrt(zr * zr + pw * pw) - pw, side = zr >= 0 ? 1 : b.back;
    const along = d * side, xr = reefAt(w, d) * side * w.tan;
    const n = 0.5 * Math.sin(z / 61 + w.seed * 1.7) + 0.3 * Math.sin(z / 23 + w.seed * 2.9) + 0.2 * Math.sin(z / 9.1 + w.seed * 4.3);
    const tau = (t - w.T - xr / this.C) / w.tu + 0.22 * n;
    const open = smooth(w.reach - b.channel, w.reach + b.channel, zr >= 0 ? zr : -zr * (0.55 + 0.45 * b.back)), cap = mix(w.limit < 2 ? mix(w.limit, -1.5, smooth(w.limit + 0.8, w.limit + 4, tau)) : w.limit, -1.5, Math.sqrt(open)); // a wave that only caps leans back again
    const te = softmin(tau, cap, 0.35), late = (tau - softmin(tau, this.surge.hold, 0.35)) * w.tu; // late: seconds as a surge
    const wedge = b.wedge ? 1 + b.wedge * w.wedge * (Math.exp(-((zr / b.wedgeWidth) ** 2)) - 1) : 1;
    o.tau = tau; o.te = te; o.open = open; o.along = along; o.xr = xr + w.dx - this.bend(z); // the bend of the crest belongs to the reef, not to the wave, so waves that peak in different places cannot cross
    this.life(w, tau, open, late, z, o); if (b.beach) { const e = b.beach[0] + b.beach[1] * z, X = o.xr + w.L * Math.min(1.05 * tau, 0.66 + 0.745 * tau), f = 1 - smooth(e - mix(18, 45, smooth(1.5, 4, tau)), e + 8, X); o.life *= f; o.push *= f; } // where the crest is, to about 0.2 L
    o.amp = wedge * (1 - 0.45 * open) * mix(0.62, 1, smooth(-13, -6, tau)) * o.life;
    o.shift = this.C * w.tu * (Math.min(te + T_PRE, 0) + (tau - te));
    return o;
  }
  // life: share of its height a wave still has. A broken section dies sooner off the end of the reef; over a shallow bottom it lives on as a surge that shrinks as it runs.
  // push: the same for its speed. The water gets shallower with the surge, so speed falls only with the root of height.
  life(w, tau, open, late, z, o) {
    const S = this.surge, a = 1 - smooth(mix(10, 6, open), mix(14, 9, open), tau); o.life = o.push = a; if (!S.on || w.limit < 2) return; // a wave that only capped leaves no surge
    const p = Math.pow(Math.max(0, 1 - late / S.last), 0.6), keep = a + (1 - a) * (1 - smooth(S.edge, S.edge + 70, z)) * (1 - smooth(0.02, 0.4, open)); o.push = keep * p; o.life = keep * p * p;
  }
  // How far the wind chop moves with the water: 1 inside a wave's strip, 0 at the joints with its neighbours, where both must agree on it, and 0 once the wave is gone.
  fade(j, x) { return j.life * smooth(0, 0.8 * (j.crest - j.rear), x - j.rear) * smooth(0, 0.8 * (j.front - j.crest), j.front - x); }
  // Alongshore position where the break clock reads tau on the down-the-line side (inverse of clock(), without its ragged term).
  peelZ(w, t, tau, { min = 0, max = w.reach } = {}) {
    const p = this.def.peakWidth, y = this.C * (t - w.T - tau * w.tu) / w.tan, d = p + (y > 0 ? Math.max(0, reefInverse(w, y)) : 0), zr = clamp(Math.sqrt(d * d - p * p), min, max);
    return w.zp + w.dir * zr;
  }
  ride(w, zr) { const p = this.def.peakWidth; return reefAt(w, Math.hypot(zr, p) - p) * w.tan / this.C; } // seconds the break takes to run zr metres from the peak
  breakSeconds(w) { return this.ride(w, w.reach * 0.86) + w.td * w.tu; }
  get peelSpeed() { return this.C / this.tan; } // of a usual wave
  // Speed along the reef of a tube that keeps its shape. Where the reef line falls all at once nothing travels: the air is shut in.
  tubeSpeed(w, along) { const d = Math.abs(along), s = d - w.fast, a = w.tan * (1 + (w.after - 1) * 0.5 * (1 + s / Math.sqrt(s * s + BEND * BEND))); return this.C * a / Math.max(a, 0.4) ** 2 * along / (d + this.def.peakWidth); }
  fetch(col, row, w, c) { // one channel, blended in time and between the two sections
    const D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, a = (r0 * WIDTH + col) * CH + c, b = a + WIDTH * CH, A = this.ia * S, B = this.ib * S;
    return mix(mix(D[A + a], D[A + b], f), mix(D[B + a], D[B + b], f), w.m);
  }
  crestX(w, z, t, o = {}) { this.clock(w, z, t, o); o.row = rowOf2(o.te, w.td); o.crest = o.xr + o.shift + w.L * this.fetch(META, o.row, w, 0); this.settle(o, z); return o.crest; }
  joints(w, z, t, o = {}) { // strip limits shared with the neighbouring waves
    this.crestX(w, z, t, o); const c = o.crest; o.prev = this.crestX(this.wave(w.i - 1), z, t, {}); o.next = this.crestX(this.wave(w.i + 1), z, t, {});
    o.front = 0.5 * (c + o.prev); o.rear = 0.5 * (c + o.next); return o;
  }
  chop(x, z, t, k = 1, o = null) { return this.R.on ? sea(this.R, x, z, t, k, o) : 0; } // k times the height of the wind sea at (x, z), metres; o collects slopes, speeds and ripples
  waves(x, label, z, t, f, o) { return (f > 0 ? this.chop(label, z, t, f, o) : 0) + (f < 1 ? this.chop(x, z, t, 1 - f, o) : 0); } // it rides with the water on a wave, and stands on x between waves
  ragged(w, j, z) { const f = smooth(-0.2, 0.5, j.te); return f && (Math.sin(z * 0.83 / Math.sqrt(w.L / 10) + w.seed * 5) + 0.6 * Math.sin(z * 1.9 / Math.sqrt(w.L / 10) + w.seed * 9)) * f; }
  slice(w, j, z, t, rag) { for (const s of slices) if (s.w === w && s.z === z && s.t === t && s.rag === rag) return s; const s = slices[turn = turn + 1 & 7]; s.w = w; s.j = j; s.z = z; s.t = t; s.rag = rag; s.id = ++stamp; return s; }
  // The smooth section at column c: x, y and label.
  smooth(s, c) {
    if (s.had[c] === s.id) return; s.had[c] = s.id; const { w, j } = s, row = rowOf2(j.te + RAG[c] * s.rag, w.td), L = w.L, D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, at = (r0 * WIDTH + c) * CH, a = this.ia * S + at, b = this.ib * S + at, m = w.m;
    let x = j.xr + j.shift + L * (this.fetch(META, j.row, w, 0) + blend(D, a, b, f, m)); if (c < 30) x = Math.max(x, j.rear); else if (c > LM.cave) x = Math.min(x, j.front);
    s.row[c] = row; s.x[c] = x; s.y[c] = L * j.amp * blend(D, a + 1, b + 1, f, m) * smooth(0, 0.9 * L, x - j.rear) * smooth(0, 0.9 * L, j.front - x); s.l[c] = x + L * blend(D, a + 4, b + 4, f, m);
  }
  // The same column with the chop and steps on it: moved along the normal of the section, straight up at the joints.
  // On top of that the relief (src/relief.js), straight up; r keeps its height, B the height below it. lean: without it.
  bumpy(s, c, lean = false) {
    if (s.got[c] === s.id) { if (!lean && s.rid[c] !== s.id) this.relief(s, c); return; } s.got[c] = s.id; const k = span(c), a = Math.max(0, c - k), b = Math.min(COLS - 1, c + k); this.smooth(s, a); this.smooth(s, c); this.smooth(s, b);
    const { w, j, z, t } = s, R = this.R, x = s.x[c], ex = s.x[b] - s.x[a], ey = s.y[b] - s.y[a], l = Math.sqrt(ex * ex + ey * ey), f = this.fade(j, x), ok = spread(l, f), tx = ok ? mix(1, ex / l, ok) : 1, ty = ok ? ok * ey / l : 0, q = ok ? mix(1, clamp(Math.abs(s.l[b] - s.l[a]) / l, 0.25, 4.5), ok) : 1; let h = 0; gain.g = gain.b = gain.k = 0;
    s.tx[c] = tx; s.ty[c] = ty; s.f[c] = f; if (R.on) { gains(R, x, z, c, j.te, w.td, q, tx, f, gain); if (gain.k > 0) { h = gain.g * this.waves(x, s.l[c], z, t, f); if (w.shelf) h += gain.k * lower(gain.q, tx, ty, f) * shelf(w.shelf, s.l[c], z, j.te, w.td, 0); if (R.boils.length) h += gain.k * boil(R, x, z, t); } }
    s.q[c] = q; s.g[c] = gain.g; s.b[c] = gain.b; s.k[c] = gain.k; s.X[c] = x - (c && c < COLS - 1 ? h * ty * f : 0); s.Y[c] = s.y[c] + h * tx; s.B[c] = s.Y[c]; s.r[c] = 0; s.rid[c] = 0; if (!lean) this.relief(s, c);
  }
  relief(s, c) { s.rid[c] = s.id; const Q = this.R.relief; if (Q.H && rises(Q, c, s.j.te, s.w.td, mix(1, s.q[c], s.f[c]), s.tx[c], s.f[c], rise).w + rise.r > 0) s.Y[c] += s.r[c] = relief(Q, s.l[c], s.z, s.t, rise); }
  // Surface point for column col (0..COLS-1) of wave w, as the mesh is drawn: chop and steps, but not the ripples. j is from joints().
  point(w, j, col, z, t, o = {}, rag = this.ragged(w, j, z), lean = false) {
    // Near the joints the wave is faded out. The fade runs along with the waves, at C, and the water has to rise and fall with it.
    const s = this.slice(w, j, z, t, rag); this.bumpy(s, col, lean); const row = s.row[col], sp = Math.sqrt(G * w.L), D = this.atlas.data, S = this.atlas.stride, r0 = Math.floor(row), f = row - r0, at = (r0 * WIDTH + col) * CH, a = this.ia * S + at, b = this.ib * S + at, x = s.x[col], E = 0.9 * w.L, ta = smooth(0, E, x - j.rear), tb = smooth(0, E, j.front - x), taper = ta * tb, lift = taper < 1 ? w.L * j.amp * blend(D, a + 1, b + 1, f, w.m) * (tb * steep(x - j.rear, E) - ta * steep(j.front - x, E)) : 0;
    o.label = s.l[col]; o.x = s.X[col]; o.y = s.Y[col]; o.row = row; o.k = taper * j.push; o.u = sp * o.k * blend(D, a + 2, b + 2, f, w.m); o.v = sp * o.k * (j.life > 0 ? j.amp / j.life : 1) * blend(D, a + 3, b + 3, f, w.m) + lift * (o.u - this.C); o.col = col; return o;
  }
  // How the reef's zero (in x) and the break clock change along z. Measured from crestX(), so it follows any change made there.
  // k: the sections run along x, but the water moves across the crest line, which slants by s metres in x per metre of z. A slice longer by sqrt(1 + s^2) than the true cross-section
  // must carry 1 / (1 + s^2) of its speed along x, and -s times that along z. Then water still moves with the surface, and no volume is lost, in three dimensions.
  slant(w, z, t) {
    this.crestX(w, z - 0.05, t, ja); this.crestX(w, z + 0.05, t, jb); tilt.x = (jb.xr + jb.shift - ja.xr - ja.shift) * 10; tilt.a = (jb.amp - ja.amp) * 10; tilt.t = ja.te > -T_PRE ? (jb.te - ja.te) * 10 : 0; if (this.R.on) { const s = 0.5 * (ja.shift + jb.shift), e = 0.5 * (ja.te + jb.te); this.crestX(w, z, t + 0.02, ja); tilt.s = (ja.shift - s) * 50; tilt.e = (ja.te - e) * 50; }
    const row = rowOf2(0.5 * (ja.te + jb.te), w.td), r = Math.floor(row), f = row - r, C = this.flow.C, a = this.ia * ROWS + r, b = this.ib * ROWS + r, s = tilt.x + w.L * tilt.t * mix(mix(C[a], C[a + 1], f), mix(C[b], C[b + 1], f), w.m); tilt.k = 1 / (1 + s * s); return tilt;
  }
  // Speed along the wave and turbulence of surface water between columns c and c + 1 of the points a and b.
  extras(w, a, b, g, u, h) { const T = this.flow.T, m = w.m, at = (p, i) => { const r = Math.floor(p.row), q = p.row - r, A = ((this.ia * ROWS + r) * COLS + p.col) * 2 + i, B = ((this.ib * ROWS + r) * COLS + p.col) * 2 + i, n = COLS * 2; return p.k * mix(mix(T[A], T[A + n], q), mix(T[B], T[B + n], q), m); }, sp = Math.sqrt(G * w.L);
    h.w = tilt.k * (w.L * sp * tilt.t * mix(at(a, 0), at(b, 0), g) - tilt.x * u); h.u = tilt.k * u; h.turbulence = a.row > ROW_T || b.row > ROW_T ? sp * mix(at(a, 1), at(b, 1), g) : 0; }
  crestSlot(i, z, t) { const w = this.wave(i), s = slots[i & 7]; if (s.w !== w || s.z !== z || s.t !== t) { this.crestX(w, z, t, s.j); s.w = w; s.z = z; s.t = t; } return s; }
  // The strip that covers x is the first wave, from the oldest that can still stand, whose rear joint is not shoreward of x.
  // No crest can lag further than this.lag, so every wave before the start chosen here is known to end shoreward of x.
  strip(x, z, t) {
    const P = this.s.period, b = this.def, n = Math.floor(t / P), lo = n - this.before - 1, hi = n + 90;
    const k = Math.ceil((t - (this.unsettle(x, z) + this.bend(z) - this.lag) / this.C) / P - Math.abs(this.s.sets * b.jitter) / 2 - 0.5 - 1e-6); let i = k > lo ? Math.min(k, hi) + 0 : lo; // + 0: ceil gives -0, which would become a wave number
    for (let p = this.crestSlot(i - 1, z, t), s = this.crestSlot(i, z, t); ; i++) {
      const q = this.crestSlot(i + 1, z, t), j = s.j; j.prev = p.j.crest; j.next = q.j.crest; j.front = 0.5 * (j.crest + j.prev); j.rear = 0.5 * (j.crest + j.next);
      if (!(x < j.rear) || x > j.front || i >= hi) return s; p = s; s = q;
    }
  }
  owner(x, z, t) { const s = this.strip(x, z, t); return { w: s.w, j: { ...s.j } }; } // which wave strip covers x
  // Fills hits[] with every water surface at (x, z), top first, and returns how many. Tests column x positions only; the full point is built either side of a crossing.
  cross(x, z, t) {
    const { w, j } = this.strip(x, z, t), D = this.atlas.data, S = this.atlas.stride, { runs, r0, r1 } = this.plan, k = Math.floor(j.row), f = j.row - k, m = w.m, L = w.L, base = j.xr + j.shift, xm = this.fetch(META, j.row, w, 0), A = this.ia * S, B = this.ib * S, a = A + k * WIDTH * CH, b = B + k * WIDTH * CH, last = COLS - 1;
    const x0 = Math.max(base + L * (xm + blend(D, a, b, f, m)), j.rear); if (x < x0) { this.flat(x, z, t, L * blend(D, a + 4, b + 4, f, m), hits[0], this.fade(j, x)); return 1; }
    const ra = (this.ia * ROWS + k) * 2, rb = (this.ib * ROWS + k) * 2, rag = this.ragged(w, j, z); let sl = null, lo = Math.min(runs[ra], runs[ra + 2], runs[rb], runs[rb + 2]), hi = Math.max(runs[ra + 1], runs[ra + 3], runs[rb + 1], runs[rb + 3]), n = 0;
    if (rag) { lo = Math.min(lo, r0); hi = Math.max(hi, r1); } if (x >= j.front) { lo = 0; hi = last; } hi = Math.max(lo, hi); // at or past the front joint the clamped columns count too
    for (let c = 0, to, p = x >= x0; c < last; c = to) { // p: column c is at or seaward of x
      let e = to = c < lo ? lo : c < hi ? c + 1 : last, q; // a whole rising run at once, single columns through the overturning part
      if (e > LM.cave && x >= j.front) q = true;
      else if (rag && e >= r0 && e <= r1) { const r = rowOf2(j.te + RAG[e] * rag, w.td), g = Math.floor(r), o = (g * WIDTH + e) * CH; q = base + L * (xm + blend(D, A + o, B + o, r - g, m)) <= x; }
      else q = base + L * (xm + blend(D, a + e * CH, b + e * CH, f, m)) <= x;
      if (q !== p) {
        for (let u = c; e - u > 1;) { const h = (u + e) >> 1; if (base + L * (xm + blend(D, a + h * CH, b + h * CH, f, m)) <= x === p) u = h; else e = h; }
        // The smooth section crosses x between e - 1 and e; the bumps move that by a few columns at most.
        sl ||= this.slice(w, j, z, t, rag); const X = sl.X, Y = sl.Y; this.bumpy(sl, e - 1, true); this.bumpy(sl, e, true); while (e > 1 && X[e - 1] <= x !== p) this.bumpy(sl, --e - 1, true); while (e < last && X[e] <= x === p) this.bumpy(sl, ++e, true);
        this.point(w, j, e - 1, z, t, pa, rag, true); this.point(w, j, e, z, t, pb, rag, true); const dx = X[e] - X[e - 1], g = dx ? (x - X[e - 1]) / dx : 0, free = hits[n]; if (!n) this.slant(w, z, t);
        free.y = mix(Y[e - 1], Y[e], g); free.u = mix(pa.u, pb.u, g); free.v = mix(pa.v, pb.v, g); free.col = e - 1 + g; free.tau = j.te; free.td = w.td; free.wave = w.i; free.up = dx > 0; this.extras(w, pa, pb, g, free.u, free); this.feel(sl, e, g, x, free);
        let i = n++; for (; i > 0 && hits[i - 1].y < free.y; i--) hits[i] = hits[i - 1]; hits[i] = free; p = q; // keep the list sorted, top first
      }
    }
    if (!n) { this.flat(x, z, t, 0, hits[0]); n = 1; } return n;
  }
  // Finishes the hit between columns e - 1 and e: ripples, the normal in three dimensions, and the motion of the bumps on top of that of the water.
  // d.. and r.. keep the part of position and speed that belongs to the chop and steps, and to the ripples, for water().
  feel(s, e, g, x, h) {
    const { w, j, z, t } = s, R = this.R, D = this.atlas.data, S = this.atlas.stride, L = w.L, i = e - 1, o = clear(bump), at = a => mix(a[i], a[e], g), q = at(s.q), f = at(s.f), label = at(s.l), k = at(s.k); let tx = at(s.tx), ty = at(s.ty); const l = Math.sqrt(tx * tx + ty * ty) || 1; tx /= l; ty /= l;
    h.y = at(s.B); // the relief is added at this very spot, below
    const x0 = at(s.x), y0 = at(s.y), dx = s.X[e] - s.X[i], dy = s.B[e] - s.B[i], m = Math.sqrt(dx * dx + dy * dy) || 1; let sx = dx / m, sy = dy / m, hl = 0, hz = 0; h.dx = x - x0; h.dy = h.y - y0; h.ry = h.ru = h.rv = h.du = h.dv = h.dw = 0;
    // How column e - 1 + g of the smooth section moves along z and in time, with the reef's zero, the swell and the break clock: x, y and label.
    // Differences over 0.08 of a clock unit, not of the row it is in, so speeds do not jump from row to row or when the lip lands.
    const E = 0.04, rag = (RAG[i] + RAG[e]) / 2 * s.rag, live = j.te > -T_PRE, r1 = rowOf2(j.te + E, w.td), r0 = rowOf2(j.te - E, w.td), c1 = rag ? rowOf2(j.te + rag + E, w.td) : r1, c0 = rag ? rowOf2(j.te + rag - E, w.td) : r0, K = WIDTH * CH, ga = (1 - w.m) / (2 * E), gb = w.m / (2 * E);
    const P1 = Math.floor(c1), p1 = c1 - P1, P0 = Math.floor(c0), p0 = c0 - P0, A1 = this.ia * S + (P1 * WIDTH + i) * CH, A0 = this.ia * S + (P0 * WIDTH + i) * CH, to = (this.ib - this.ia) * S, two = o => (1 - g) * mix(D[o], D[o + K], p1) + g * mix(D[o + CH], D[o + CH + K], p1), old = o => (1 - g) * mix(D[o], D[o + K], p0) + g * mix(D[o + CH], D[o + CH + K], p0), rate = o => ga * (two(A1 + o) - old(A0 + o)) + gb * (two(A1 + to + o) - old(A0 + to + o));
    const X = live ? L * ((this.fetch(META, r1, w, 0) - this.fetch(META, r0, w, 0)) / (2 * E) + rate(0)) : 0, Y = live ? L * j.amp * rate(1) : 0, N = live ? X + L * rate(4) : 0, xz = tilt.x + X * tilt.t, lz = tilt.x + N * tilt.t; let yz = Y * tilt.t + (j.amp ? y0 * tilt.a / j.amp : 0);
    if (R.on && k > 0) {
      const G = at(s.g), Q = mix(1, q, f), H = this.waves(x0, label, z, t, f, o); let up = G * H, b = at(s.b), c = 0, H2 = 0; if (w.shelf) { c = lower(Q, tx, ty, f); H2 = c * shelf(w.shelf, label, z, j.te, w.td, tilt.e, o); c *= k; } if (R.boils.length) { H2 += boil(R, x0, z, t, o); b *= o.calm; } up += k * H2;
      hl = G * o.l + c * o.sl; hz = G * o.z + c * o.sz + k * o.bz; const bx = s.x[e] - s.x[i], by = s.y[e] - s.y[i], M = Math.sqrt(bx * bx + by * by) || 1;
      // Columns are up to a few metres apart and run through the water at the speed of the wave: height read off the straight line between two of them would shake a board. Where the surface is not steep, take the bumps at this very spot.
      const flat = smooth(0.35, 0.6, tx); if (flat > 0) { const X = bx / M - by / M * (hl + k * o.bl) * Q, Y = by / M + bx / M * (hl + k * o.bl) * Q, n = Math.sqrt(X * X + Y * Y), F = X > 0.2 * n ? flat * smooth(0.2, 0.4, X / n) : 0; if (F > 0) { h.y += F * (y0 + up * tx + (x - x0 + up * ty * f) * Y / X - h.y); h.dy = h.y - y0; sx += F * (X / n - sx); sy += F * (Y / n - sy); } }
      // Rate of rise as this water feels it: the bumps move by themselves, and the water may slide past them, both on its label and through the columns that set their strength. a: speed along the section past the columns.
      const a = (h.u - tilt.s - X * tilt.e - h.w * xz) * tx + (h.v - Y * tilt.e - h.w * yz) * ty, dl = f * (tilt.s + N * tilt.e + h.w * lz + a * (s.l[e] - s.l[i]) / M) + (1 - f) * h.u, d = 2e-3, u = f * clamp(d * a / M, -2, 2), V = i + g; gains(R, x0, z, V, j.te, w.td, q, tx, f, gain); const g0 = gain.g, b0 = gain.b, k0 = gain.k; gains(R, x0 + d * h.u, z, V + u, j.te + d * tilt.e, w.td, Math.max(0.25, q + u * (s.q[e] - s.q[i])), tx + u * (s.tx[e] - s.tx[i]), f, gain);
      const v = G * o.v + c * o.sv + k * o.bv + hl * dl + k * o.bl * h.u + hz * h.w + ((gain.g - g0) * H + (gain.k - k0) * H2) / d, rv = b * (o.rv + o.rl * dl + o.rz * h.w) + (gain.b - b0) * o.calm * o.rh / d, along = G * o.u; hl += b * o.rl; hz += b * o.rz;
      hz += k * o.bl * xz; const r = b * o.rl * Q, nx = sx - r * sy, ny = sy + r * sx, n = Math.sqrt(nx * nx + ny * ny); sx = nx / n; sy = ny / n;
      h.ry = b * o.rh / Math.max(0.05, Math.abs(tx)); h.y += h.ry; h.du = along * tx - v * ty * f; h.dv = along * ty + v * tx; h.dw = G * o.w; h.ru = -rv * ty * f; h.rv = rv * tx; h.u += h.du + h.ru; h.v += h.dv + h.rv; h.w += h.dw;
    }
    // relief: height, slope and rise at this spot. It lifts the surface straight up, so x stays; what the rest of the bumps did to the slope along z goes first.
    const Q = R.relief, V = i + g, qf = mix(1, q, f), ux = at(s.tx); let nb = 0; if (Q.H && rises(Q, V, j.te, w.td, qf, ux, f, rise).w + rise.r > 0) {
      const M = Math.hypot(s.x[e] - s.x[i], s.y[e] - s.y[i]) || 1, ql = (s.l[e] - s.l[i]) / M, H = relief(Q, label, z, t, rise, rise), { hl: rl, hz: rz, ht } = rise, a = (h.u - tilt.s - X * tilt.e - h.w * xz) * tx + (h.v - Y * tilt.e - h.w * yz) * ty, dl = tilt.s + N * tilt.e + h.w * lz + a * ql, d = 2e-3, u = clamp(d * a / M, -2, 2), fx = f < 1 ? this.fade(j, x0) : 1, f2 = f < 1 ? clamp(f + this.fade(j, x0 + d * (h.u - this.C)) - fx, 0, 1) : f;
      rises(Q, V + u, j.te + d * tilt.e, w.td, mix(1, q + u * (s.q[e] - s.q[i]), f2), ux + u * (s.tx[e] - s.tx[i]), f2, rise); const rv = ht + rl * dl + rz * h.w + (again(Q, rise) - H) / d, E1 = 0.05, f3 = f < 1 ? clamp(f + E1 * (s.f[e] - s.f[i]), 0, 1) : f;
      rises(Q, V + E1, j.te, w.td, mix(1, q + E1 * (s.q[e] - s.q[i]), f3), ux + E1 * (s.tx[e] - s.tx[i]), f3, rise); const along = (again(Q, rise) - H) / (E1 * M);
      h.y += H; h.ry += H; h.rv += rv; h.v += rv; nb = rl * lz + rz; sy += rl * ql + along; const n = Math.sqrt(sx * sx + sy * sy); sx /= n; sy /= n; }
    const b = hl * lz + hz; yz += nb; const nz = sy * (xz - b * ty * f) - sx * (yz + b * tx), O = Math.sqrt(1 + nz * nz); h.nx = -sy / O; h.ny = sx / O; h.nz = nz / O;
  }
  // Every water surface at (x, z), top first. One layer on open water; three where the lip overhangs.
  layers(x, z, t) { const n = this.cross(x, z, t), out = []; for (let i = 0; i < n; i++) { const h = hits[i]; out.push({ y: h.y, nx: h.nx, ny: h.ny, nz: h.nz, u: h.u, v: h.v, w: h.w, turbulence: h.turbulence, col: h.col, tau: h.tau, td: h.td, wave: h.wave, up: h.up }); } return out; }
  // Open water, off the ends of the section. D: how far this water has been moved, f: how much the bumps follow that instead of x.
  flat(x, z, t, D, o = {}, f = 0) {
    const R = this.R, q = clear(bump), g = gain; let h = 0, b = 0; g.g = g.b = 0; if (R.on) { h = this.waves(x, x + D, z, t, f, q); gains(R, x, z, -1, -99, 1, 1, 1, 0, g); b = g.b; if (R.boils.length) { h = g.g * h + boil(R, x, z, t, q); b *= q.calm; } else h *= g.g; }
    const sx = g.g * q.l + q.bl + b * q.rl, sz = g.g * q.z + q.bz + b * q.rz, n = Math.sqrt(1 + sx * sx + sz * sz); o.nx = -sx / n; o.ny = 1 / n; o.nz = -sz / n; o.dx = 0; o.dy = h; o.ry = b * q.rh; o.y = h + o.ry; o.du = o.u = g.g * q.u; o.dv = g.g * q.v + q.bv; o.ru = 0; o.rv = b * q.rv; o.v = o.dv + o.rv; o.dw = o.w = g.g * q.w;
    o.turbulence = 0; o.col = -1; o.tau = -99; o.td = 1; o.wave = null; o.up = true; return o;
  }
  bottom(x, z) { return this.floor ? this.floor.height(x, z) : -this.def.bed; } // height of the ground. Give the field a SeaFloor (src/floor.js) as .floor for the surveyed one
  // Surface seen from height y: the sheet directly under a body, plus any roof above it.
  contact(x, y, z, t, slack = 0.5) {
    const L = this.layers(x, z, t), r = roofOf(L, L.length, y), s = L[underOf(L, L.length, y + slack, r)]; s.depth = s.y - this.bottom(x, z); return { surface: s, roof: r < 0 ? null : L[r], layers: L, inside: r >= 0 };
  }
  // contact() for many bodies at one instant, without an object per result. points is x, y, z, x, y, z, ...; out gets CONTACT.stride numbers for each, laid out as in CONTACT.
  // roof is the height of the roof, or Infinity in the open. Points that share z are cheaper when they follow one another.
  // flow, if given, gets FLOW.stride more numbers for each: speed along the wave (w) and turbulence.
  contactMany(points, t, out = new Float64Array(Math.floor(points.length / 3) * CONTACT.stride), count = Math.floor(points.length / 3), slack = 0.5, flow = null) {
    if (count * 3 > points.length || count * CONTACT.stride > out.length || flow && count * FLOW.stride > flow.length) throw new RangeError('contactMany: array too short for ' + count + ' points');
    for (let i = 0, o = 0; i < count; i++, o += CONTACT.stride) {
      const y = points[i * 3 + 1], n = this.cross(points[i * 3], points[i * 3 + 2], t), r = roofOf(hits, n, y), h = hits[underOf(hits, n, y + slack, r)];
      out[o] = h.y; out[o + 1] = h.nx; out[o + 2] = h.ny; out[o + 3] = h.u; out[o + 4] = h.v; out[o + 5] = r < 0 ? Infinity : hits[r].y; out[o + 6] = h.tau; out[o + 7] = h.col; out[o + 8] = h.nz; out[o + 9] = h.y - this.bottom(points[i * 3], points[i * 3 + 2]); if (flow) { flow[i * 2] = h.w; flow[i * 2 + 1] = h.turbulence; }
    }
    return out;
  }
  // The water at any point: velocity u v w and turbulence (rms, m/s), depth below the surface above it, and bed, the height of the sea floor there.
  // In the air (above the water, or inside the barrel) air is true, velocities are 0 and depth is minus the height above the water below.
  water(x, y, z, t, o = {}) {
    // Water starts at each upward sheet and ends at each downward one. Counting them stays right where drawn sheets cross, as they do for a moment while the tube closes.
    const n = this.cross(x, z, t), { w, j } = this.strip(x, z, t); let k = -1, sheets = 0; while (k + 1 < n && hits[k + 1].y >= y) sheets += hits[++k].up ? 1 : -1;
    const air = sheets <= 0; if (air) while (k + 1 < n && (sheets += hits[++k].up ? 1 : -1) <= 0); else while (!hits[k].up) k--; // k: the surface of the water that the point is in, or of the next water below it
    const L = w.L, A = j.life > 0 ? j.amp / j.life : 1, X = (x - j.xr - j.shift) / L, S = this.atlas.sections; o.bed = L * A * mix(bedAt(S[this.ia], X), bedAt(S[this.ib], X), w.m);
    o.air = air; o.depth = hits[k].y - y; o.u = o.v = o.w = o.turbulence = 0;
    // The bumps carry the water under them along and fade with depth, each kind at the rate of its average length. Below them the flow is that of the smooth wave, taken where this water would be without them.
    if (air) return o; const h = hits[k], e = Math.exp(-this.R.k * o.depth), r = Math.exp(-TILE.decay * o.depth); if (h.col >= 0) { this.slant(w, z, t); flowAt(outline(this, w, j, z, t, RAG, rowOf2), L, x - h.dx * e, Math.max(y - h.dy * e - h.ry * r, o.bed), tilt.x, tilt.t, o, tilt.k); }
    o.u += h.du * e + h.ru * r; o.v += h.dv * e + h.rv * r; o.w += h.dw * e; return o;
  }
}
export function rowOf2(te, td) { return clamp(rowOf(te, td), 0, ROWS - 1.001); }
