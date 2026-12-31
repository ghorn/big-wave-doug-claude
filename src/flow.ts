// Water velocity below the surface, and the part of it that runs along the wave. See docs/FLOW.md.
// Inside a body of water that does not spin or change volume, u - iv is an analytic function of x + iy, so its values on the outline
// (surface, bed, ends) give it everywhere inside. The surface values are in the atlas; data/flow.bin.gz adds the bed and the whitewater.
import { between, faster, lack, pace } from './pace.js';
import { COLS, WIDTH, META, ROWS, ROW_T, LM, tauOf } from './layout.js';
import type { Atlas, Section } from './atlas.js';
import type { WaveField, Wave, Joint, Plan } from './field.js';
// Of one section: speed at the bed, the layer on top of the flow (two parts), turbulence
interface Beds { bu: ArrayLike<number>; ex: ArrayLike<number>; ey: ArrayLike<number>; turb: ArrayLike<number> }
// See flowOf()
export interface Flow { F: Float32Array; T: Float32Array; B: Float32Array; C: Float32Array; done: Set<number> }
// One slice as a closed line, see outline(). For each node: X Y place, U V speed, P S rates of potential and stream function, ax ay al step along the line, ex ey ep what the layer on top adds, tb turbulence
export interface Outline { w: Wave | null; z: number; t: number; f: Plan | null; n: number; s1: number; post: boolean; soft: number; top: number; A: number; life: number; H: number; x0: number; xa: number; xb: number; X: Float64Array; Y: Float64Array; U: Float64Array; V: Float64Array; P: Float64Array; S: Float64Array; ax: Float64Array; ay: Float64Array; al: Float64Array; ex: Float64Array; ey: Float64Array; ep: Float64Array; tb: Float64Array }
const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, CH = 8;
const ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const steep = (x: number, b: number) => x > 0 && x < b ? 6 * x * (b - x) / b ** 3 : 0; // slope of ss(0, b, x)
// Bed nodes, measured from the crest: close together under the breaking part, where the water is thinnest.
export const NBED = 64, BEDX = Float64Array.from({ length: NBED }, (_, i) => i < 13 ? -5.2 + 3.7 * (i / 13) : i < 58 ? -1.5 + 0.11 * (i - 13) : 3.45 + 1.55 * (i - 58) / 5);
// Bed height under tank position X: s.deep below sea level, a straight ramp, then a flat reef. s.bed is where the ramp starts and ends.
export const bedAt = (s: Pick<Section, 'bed' | 'deep' | 'reef'>, X: number) => { const [a, b] = s.bed; return X <= a ? -s.deep : X >= b ? -s.reef : -s.deep + (s.deep - s.reef) * (X - a) / (b - a); };
const SCALE_BED = 1 / 4000, SCALE_EXTRA = 0.025, SCALE_TURB = 0.004, POST = ROWS - ROW_T; // units of sqrt(gL)
export const FLOW_SIZE = (n: number) => n * (ROWS * NBED * 2 + 3 * POST * COLS); // bytes before gzip
// flow.bin: for each section bed speed (16 bit), then the layer on top (velocity over the flow below it, two parts) and turbulence (8 bit) for the rows from landing on. All differenced along time.
export function encodeFlow(list: Beds[]) {
  const out = new Uint8Array(FLOW_SIZE(list.length)); let o = 0;
  for (const f of list) {
    for (let b = 0; b < NBED; b++) { let p = 0; for (let r = 0; r < ROWS; r++) { const v = Math.round(f.bu[r * NBED + b] / SCALE_BED), d = (v - p) & 65535; p = v; out[o + (b * ROWS + r)] = d & 255; out[o + ROWS * NBED + b * ROWS + r] = d >> 8; } } o += ROWS * NBED * 2;
    for (const [a, k] of [[f.ex, SCALE_EXTRA], [f.ey, SCALE_EXTRA], [f.turb, SCALE_TURB]] as const) { for (let c = 0; c < COLS; c++) { let p = 0; for (let r = 0; r < POST; r++) { const v = Math.round(a[r * COLS + c] / k); out[o + c * POST + r] = v - p & 255; p = v; } } o += POST * COLS; }
  }
  return out;
}
export const extraRound = (v: number) => clamp(Math.round(v / SCALE_EXTRA), -127, 127) * SCALE_EXTRA; // as it will be read back
export function decodeFlow(info: { sections: unknown[] }, buffer: ArrayBuffer) {
  const q = new Uint8Array(buffer), n = info.sections.length; if (q.length !== FLOW_SIZE(n)) throw new Error('flow file size mismatch'); let o = 0;
  return info.sections.map(() => {
    const bu = new Float32Array(ROWS * NBED), ex = new Float32Array(POST * COLS), ey = new Float32Array(POST * COLS), turb = new Float32Array(POST * COLS);
    for (let b = 0; b < NBED; b++) { let p = 0; for (let r = 0; r < ROWS; r++) { p = p + q[o + b * ROWS + r] + (q[o + ROWS * NBED + b * ROWS + r] << 8) & 65535; bu[r * NBED + b] = (p > 32767 ? p - 65536 : p) * SCALE_BED; } } o += ROWS * NBED * 2;
    for (const [a, k] of [[ex, SCALE_EXTRA], [ey, SCALE_EXTRA], [turb, SCALE_TURB]] as const) { for (let c = 0; c < COLS; c++) { let p = 0; for (let r = 0; r < POST; r++) { p = p + q[o + c * POST + r] & 255; a[r * COLS + c] = (k === SCALE_EXTRA && p > 127 ? p - 256 : p) * k; } } o += POST * COLS; }
    return { bu, ex, ey, turb };
  });
}
// Everything a query needs, worked out once per atlas: for each section, row and column
//   F: u, v of the flow without the layer on top, then the rate of change of potential and stream function at a fixed point
//   T: rate of change of potential with the layer on top included, turbulence      B: bed speed, rate of change of potential on the bed      C: crest speed, one per row
const ready = new WeakMap<Atlas, Flow>();
export function flowOf(atlas: Atlas, ...want: number[]) { // want: the sections about to be used; the others wait
  let Q = ready.get(atlas); const n = atlas.sections.length, D = atlas.data; if (!Q) ready.set(atlas, Q = { F: new Float32Array(n * ROWS * COLS * 4), T: new Float32Array(n * ROWS * COLS * 2), B: new Float32Array(n * ROWS * NBED * 2), C: new Float32Array(n * ROWS), done: new Set() });
  const { F, T, B, C, done } = Q; if (want.every(s => done.has(s))) return Q;
  const phi = new Float64Array(ROWS * COLS), psi = new Float64Array(ROWS * COLS), pb = new Float64Array(ROWS * NBED), xb = new Float64Array(ROWS * NBED);
  for (const s of want) { if (done.has(s)) continue; done.add(s);
    const sec = atlas.sections[s], at = (r: number, c: number, k: number) => D[s * atlas.stride + (r * WIDTH + c) * CH + k], f = atlas.flow && atlas.flow[s], tau = Array.from({ length: ROWS }, (_, r) => tauOf(r, sec.td)), o = s * ROWS * COLS, ob = s * ROWS * NBED;
    const rate = (g: (row: number) => number, r: number) => { const m = clamp(r, 1, ROW_T - 1), t0 = tau[m - 1], t1 = tau[m], t2 = tau[m + 1], t = tau[r]; return g(m - 1) * (2 * t - t1 - t2) / ((t0 - t1) * (t0 - t2)) + g(m) * (2 * t - t0 - t2) / ((t1 - t0) * (t1 - t2)) + g(m + 1) * (2 * t - t0 - t1) / ((t2 - t0) * (t2 - t1)); };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const q = r - ROW_T, j = q * COLS + c, u = at(r, c, 2) - (f && q >= 0 ? f.ex[j] : 0), v = at(r, c, 3) - (f && q >= 0 ? f.ey[j] : 0); F[(o + r * COLS + c) * 4] = u; F[(o + r * COLS + c) * 4 + 1] = v; T[(o + r * COLS + c) * 2 + 1] = f && q >= 0 ? f.turb[q * COLS + c] : 0;
    }
    // Rate of change of the potential at a fixed point. Computed rows: Bernoulli's law at zero pressure for the potential, which differences from row to row agree with to 1-3%; those differences for the stream function.
    // Broken rows: that of a shape moving at the crest's speed, -speed * (u - iv).
    for (let r = 0; r <= ROW_T; r++) { // potential and stream function by adding up from the still water in front
      const k = r * COLS, x0 = at(r, 0, 0), x1 = at(r, COLS - 1, 0), xc = at(r, META, 0);
      for (let c = COLS - 2; c >= 0; c--) { const dx = at(r, c, 0) - at(r, c + 1, 0), dy = at(r, c, 1) - at(r, c + 1, 1), a = (o + k + c) * 4, u = 0.5 * (F[a] + F[a + 4]), v = 0.5 * (F[a + 1] + F[a + 5]); phi[k + c] = phi[k + c + 1] + u * dx + v * dy; psi[k + c] = psi[k + c + 1] + u * dy - v * dx; }
      for (let b = NBED - 1; b >= 0; b--) { const i = r * NBED + b; xb[i] = xc + (b === 0 ? x0 : b === NBED - 1 ? x1 : clamp(BEDX[b], x0, x1)); if (f && b < NBED - 1) { const h = bedAt(sec, xb[i + 1]) - bedAt(sec, xb[i]), dx = xb[i + 1] - xb[i], g = h / dx || 0; pb[i] = pb[i + 1] - 0.5 * (f.bu[i] + f.bu[i + 1]) * dx * (1 + g * g); } }
    }
    for (let r = 0; r < ROWS; r++) { const a = Math.max(0, r - 8), b = Math.min(ROWS - 1, r + 8); C[s * ROWS + r] = (at(b, META, 0) - at(a, META, 0)) / (tau[b] - tau[a]); }
    for (let r = 0; r < ROWS; r++) {
      const q = Math.min(r, ROW_T), k = ss(0, 0.3, tau[r] - tau[ROW_T]), i0 = Math.max(r > ROW_T ? ROW_T : 0, r - 8), i1 = Math.min(r > ROW_T ? ROWS - 1 : ROW_T, r + 8), speed = (at(i1, META, 0) - at(i0, META, 0)) / (tau[i1] - tau[i0]);
      for (let c = 0; c < COLS; c++) {
        const e = (o + r * COLS + c) * 4, E = (o + q * COLS + c) * 4, u = F[E], v = F[E + 1], mx = k < 1 ? rate(m => at(m, c, 0) + at(m, META, 0), q) : 0, my = k < 1 ? rate(m => at(m, c, 1), q) : 0, ex = f && r > ROW_T ? f.ex[(r - ROW_T) * COLS + c] : 0;
        F[e + 2] = -speed * F[e]; F[e + 3] = speed * F[e + 1]; if (k < 1) { F[e + 2] = mix(-0.5 * (u * u + v * v) - at(q, c, 1), F[e + 2], k); F[e + 3] = mix(rate(m => psi[m * COLS + c], q) - my * u + mx * v, F[e + 3], k); } T[(o + r * COLS + c) * 2] = F[e + 2] - speed * ex;
      }
      if (f) for (let b = 0; b < NBED; b++) { const j = (ob + r * NBED + b) * 2, i = q * NBED + b, u = f.bu[i], g = slope(sec, xb[i]), mx = k < 1 ? rate(m => xb[m * NBED + b], q) : 0; B[j] = f.bu[r * NBED + b]; B[j + 1] = -speed * B[j]; if (k < 1) B[j + 1] = mix(rate(m => pb[m * NBED + b], q) - mx * u * (1 + g * g), B[j + 1], k); }
    }
  }
  return Q;
}
export const slope = (s: Pick<Section, 'bed' | 'deep' | 'reef'>, X: number) => X > s.bed[0] && X < s.bed[1] ? (s.deep - s.reef) / (s.bed[1] - s.bed[0]) : 0;
// Direction of the surface at a column, back to front. Where columns coincide (the closed tube) it looks further out on both sides.
export function tangent(at: (r: number, c: number, k: number) => number, r: number, c: number) { for (let k = 1, l: number; k <= COLS; k++) { const a = Math.max(0, c - k), b = Math.min(COLS - 1, c + k), x = at(r, b, 0) - at(r, a, 0), y = at(r, b, 1) - at(r, a, 1); if ((l = Math.hypot(x, y)) > 2e-3) return [x / l, y / l]; } throw new Error(`no surface to be seen in row ${r}`); /* all in one place, or no numbers: it looked on for ever */ }

// ---- One query ------------------------------------------------------------
const NW = 3, SPARE = 64, NN = COLS + SPARE + NBED + 2 * NW, G = 9.81, LAYER = 0.35, MIX = 0.5, SKIN = 0.06; // thickness of the roller and reach of its turbulence, in crest heights; skin in L
const slot = (): Outline => ({ w: null, z: 0, t: 0, f: null, n: 0, s1: 0, post: false, soft: 0, top: 0, A: 1, life: 1, H: 0, x0: 0, xa: 0, xb: 0, X: new Float64Array(NN), Y: new Float64Array(NN), U: new Float64Array(NN), V: new Float64Array(NN), P: new Float64Array(NN), S: new Float64Array(NN), ax: new Float64Array(NN), ay: new Float64Array(NN), al: new Float64Array(NN), ex: new Float64Array(NN), ey: new Float64Array(NN), ep: new Float64Array(NN), tb: new Float64Array(NN) });
const slots = Array.from({ length: 8 }, slot), cut = new Uint8Array(COLS); let turn = 0;
// The outline of the water in the slice at z, with the velocity on it, in section units: x from the reef's zero, y divided by the local height factor.
// Kept for the last few slices, so points that share z and t are cheap when they follow one another.
const blend4 = (D: Float32Array, a: number, b: number, o: number, q: number, m: number) => { const h = WIDTH * CH; return (1 - m) * ((1 - q) * D[a + o] + q * D[a + o + h]) + m * ((1 - q) * D[b + o] + q * D[b + o + h]); };
export function outline(field: WaveField, w: Wave, j: Joint, z: number, t: number, RAG: Float64Array, FAR: Float64Array, rowOf2: (te: number, td: number) => number) {
  for (const s of slots) if (s.w === w && s.z === z && s.t === t && s.f === field.plan) return s;
  const s = slots[turn = turn + 1 & 7], { X, Y, U, V, P, S } = s, atlas = field.atlas, { F, T, B } = flowOf(atlas), L = w.L, sp = Math.sqrt(G * L), life = j.life * j.thin, push = j.push * j.thin, A = life > 0 ? j.amp / life : 1, m = j.m, x0 = j.xr + j.shift, rag = field.ragged(w, j, z), { ia, ib } = field, a = atlas.sections[ia], b = atlas.sections[ib]; let n = 0;
  s.w = w; s.z = z; s.t = t; s.f = field.plan; s.A = A; s.life = life; s.x0 = x0; s.post = false; s.soft = ss(0, 0.3, j.te - w.td); s.H = field.fetch(META, j.row, j, 1);
  // Surface nodes, front to back: the maths of WaveField.smooth(), but every second column, and all channels read at once. Bumps are left out: water() allows for them.
  const D = atlas.data, sa = ia * atlas.stride, sb = ib * atlas.stride, base = x0 + L * field.fetch(META, j.row, j, 0), dead = life > 0 && A > 0 ? 1 : 0, drift = pace(field, w, j, z, t), level = drift && { x: drift.x, te: drift.te, a: 0 }; // without the growth of the wave: see WaveField.water()
  for (let c = COLS - 1; c >= 0; c -= c > 30 && c < COLS - 1 ? 2 : 1) {
    const r = rowOf2(j.te + RAG[c] * rag + FAR[c] * j.lag, w.td), p = Math.floor(r), q = r - p, wa = (1 - m) * (1 - q), wb = (1 - m) * q, wc = m * (1 - q), wd = m * q; let i = (p * WIDTH + c) * CH; const h = WIDTH * CH, ga = sa + i, gb = sb + i, get = (o: number) => wa * D[ga + o] + wb * D[ga + h + o] + wc * D[gb + o] + wd * D[gb + h + o];
    let x = base + FAR[c] * j.away + L * get(0); if (c < 30) x = Math.max(x, j.rear); else if (c > LM.cave) x = Math.min(x, j.front); const E = 0.9 * L, ta = ss(0, E, x - j.rear), tb = ss(0, E, j.front - x), taper = ta * tb, g = taper * push, lift = taper < 1 ? L * j.amp * get(1) * (tb * steep(x - j.rear, E) - ta * steep(j.front - x, E)) / (sp * (A || 1)) : 0, X1 = (x - x0) / L, Y1 = j.amp * taper * get(1) / A;
    if (n && Math.abs(X1 - X[n - 1]) + Math.abs(Y1 - Y[n - 1]) < 1e-5 && c) continue;
    const fa = ((ia * ROWS + p) * COLS + c) * 4, fb = ((ib * ROWS + p) * COLS + c) * 4, H = COLS * 4, F4 = (o: number) => g * (wa * F[fa + o] + wb * F[fa + H + o] + wc * F[fb + o] + wd * F[fb + H + o]); X[n] = X1; Y[n] = Y1; U[n] = F4(0); V[n] = F4(1) + lift * (sp * U[n] - field.C); P[n] = F4(2); S[n] = F4(3);
    if (r > ROW_T) { s.post = true; const na = fa >> 1, nb = fb >> 1, K = COLS * 2, T2 = (o: number) => g * (wa * T[na + o] + wb * T[na + K + o] + wc * T[nb + o] + wd * T[nb + K + o]); s.ex[n] = dead * g * get(2) - U[n]; s.ey[n] = dead * g * get(3) + lift * (sp * (U[n] + s.ex[n]) - field.C) - V[n]; s.ep[n] = T2(0) - P[n]; s.tb[n] = T2(1); } else { s.ex[n] = s.ey[n] = s.ep[n] = s.tb[n] = 0; }
    if (FAR[c] > 0 && FAR[c] < 1 && A) { const e = between(field, w, j, FAR, r, c, get(2), get(3), drift); U[n] += taper * e.x; V[n] += taper * e.y / A; }
    if (drift && A) { const u = Math.min(COLS - 1, c + 2), d = Math.max(0, c - 2), at = (i: number, o: number) => blend4(D, sa, sb, (p * WIDTH + i) * CH + o, q, m), dx = at(u, 0) - at(d, 0), dy = j.amp * (at(u, 1) - at(d, 1)), l = Math.hypot(dx, dy) || 1, e = taper * lack(field, w, j, level!, r, c, dx / l, dy / l, get(2), get(1)); U[n] -= e * dy / l; V[n] += e * dx / l / A; if (j.quick) { const k = taper * faster(field, w, j, c, dx / l, dy / l, get(2), get(3)); U[n] += k * dx / l; V[n] += k * dy / l / A; } } // the section does not run at its own pace here
    n++;
  }
  // After landing the outline has corners, with a long step next to short ones. Split those steps, so that the weighted mean below stays well behaved there.
  if (s.post) { const len = (i: number) => i < 0 || i >= n - 1 ? 9 : Math.hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]); let add = 0; for (let i = n - 2; i >= 0; i--) { cut[i] = Math.min(6, Math.ceil(len(i) / Math.max(0.03, 1.5 * Math.min(len(i - 1), len(i + 1))))); if (add + cut[i] - 1 > SPARE) cut[i] = 1; add += cut[i] - 1; }
    for (let i = n - 1, o = n - 1 + add; i >= 0 && add; i--) { for (const q of [X, Y, U, V, P, S, s.ex, s.ey, s.ep, s.tb]) { const a = q[i]; if (i < n - 1) { const b = q[o + 1]; for (let k = 1; k < cut[i]; k++) q[o - k + 1] = mix(b, a, k / cut[i]); } q[o - (i < n - 1 ? cut[i] - 1 : 0)] = a; } o -= i < n - 1 ? cut[i] : 1; } n += add; }
  // The ends (still water) and the bed. Written after the surface, whose ends they meet.
  s.s1 = n; const xb = X[0], yb = Y[0], xa = X[n - 1], ya = Y[n - 1], k = Math.floor(j.row), f = j.row - k, xm = (base - x0) / L, deep = (q: number) => mix(bedAt(a, q), bedAt(b, q), m), IA = (ia * ROWS + k) * NBED, IB = (ib * ROWS + k) * NBED, bed = (i: number, c: number) => mix(mix(B[(IA + i) * 2 + c], B[(IA + NBED + i) * 2 + c], f), mix(B[(IB + i) * 2 + c], B[(IB + NBED + i) * 2 + c], f), m);
  const put = (x: number, y: number, u: number, v: number, p: number) => { X[n] = x; Y[n] = y; U[n] = u; V[n] = v; P[n] = p; S[n] = 0; n++; };
  for (let i = NW; i > 0; i--) put(xa, mix(deep(xa), ya, i / (NW + 1)), 0, 0, 0);
  for (let i = 0; i < NBED; i++) { const x = i === 0 ? xa : i === NBED - 1 ? xb : clamp(xm + BEDX[i], xa, xb), g = (deep(x + 0.01) - deep(x - 0.01)) / 0.02, e = push * ss(0, 0.9, x - xa) * ss(0, 0.9, xb - x), u = e * bed(i, 0); put(x, deep(x), u, u * g, e * bed(i, 1)); }
  for (let i = 1; i <= NW; i++) put(xb, mix(deep(xb), yb, i / (NW + 1)), 0, 0, 0); s.n = n; s.xa = xa; s.xb = xb;
  s.top = 0; for (let i = 0; i < n; i++) { s.top = Math.max(s.top, U[i] * U[i] + V[i] * V[i]); const p = i ? i - 1 : n - 1, q = i + 1 < n ? i + 1 : 0; s.ax[i] = 0.5 * (X[q] - X[p]); s.ay[i] = 0.5 * (Y[q] - Y[p]); s.al[i] = Math.hypot(s.ax[i], s.ay[i]); }
  s.top = Math.sqrt(s.top); return s;
}
// Velocity at world point (x, y), which must be in the water. sx, st: how the reef's zero and the break clock change along z. k: see WaveField.slant().
// Weighted mean of the outline with weights (step along it) / (distance to it), both complex: an analytic function that equals the outline's values on it, so no volume is lost.
export function flowAt(s: Outline, L: number, x: number, y: number, sx: number, st: number, o: { u: number; v: number; w: number; turbulence: number }, k = 1) {
  const sp = Math.sqrt(G * L), px = (x - s.x0) / L, py = y / (L * s.A), { X, Y, U, V, P, S, ax, ay } = s; let nu = 0, nv = 0, np = 0, nq = 0, dr = 0, di = 0, hit = -1;
  for (let i = 0; i < s.n; i++) { const dx = X[i] - px, dy = Y[i] - py, d = dx * dx + dy * dy; if (d < 1e-16) { hit = i; break; } const e = 1 / d, wr = (ax[i] * dx + ay[i] * dy) * e, wi = (ay[i] * dx - ax[i] * dy) * e; dr += wr; di += wi; nu += wr * U[i] + wi * V[i]; nv += wi * U[i] - wr * V[i]; np += wr * P[i] - wi * S[i]; nq += wi * P[i] + wr * S[i]; }
  const m2 = dr * dr + di * di, e = 1 / Math.max(m2, 1e-9); let u = (nu * dr + nv * di) * e, v = -(nv * dr - nu * di) * e, p = (np * dr + nq * di) * e, tb = 0; if (hit >= 0) { u = U[hit]; v = V[hit]; p = P[hit]; }
  // Inside, the weights add up to 2 pi i (pi i on the outline, 0 outside it) and no speed exceeds the largest on the outline. Where either fails the outline is too coarse: it has half the columns,
  // two sheets can be closer than its nodes, and drawn sheets can cross. There, use the plain average of the outline nearby.
  const far = hit >= 0 ? 0 : Math.max(1 - ss(1.5, 2.5, Math.sqrt(m2)), s.top > 0 ? ss(1, 1.2, Math.sqrt(u * u + v * v) / s.top) : 0);
  if (far > 0) { let w = 0, a = 0, b = 0, c = 0; for (let i = 0; i < s.n; i++) { const dx = X[i] - px, dy = Y[i] - py, g = s.al[i] / (dx * dx + dy * dy); w += g; a += g * U[i]; b += g * V[i]; c += g * P[i]; } u = mix(u, a / w, far); v = mix(v, b / w, far); p = mix(p, c / w, far); }
  if (s.post) { // the layer on top: nearest surface water, fading with distance from the surface
    let ew = 0, eu = 0, ev = 0, ep = 0, et = 0, cu = 0, cv = 0, cp = 0, near = 1e9; for (let i = 0; i < s.s1; i++) { const dx = X[i] - px, dy = Y[i] - py, d = dx * dx + dy * dy + 1e-12, q = s.al[i] / d; if (d < near) near = d; ew += q; eu += q * s.ex[i]; ev += q * s.ey[i]; ep += q * s.ep[i]; et += q * s.tb[i]; cu += q * U[i]; cv += q * V[i]; cp += q * P[i]; }
    for (let i = 0; i < s.s1 - 1; i++) { const a = X[i + 1] - X[i], b = Y[i + 1] - Y[i], p = px - X[i], q = py - Y[i], l = a * a + b * b; if (p * p + q * q > 2 * (near + l)) continue; /* too far off to be nearer. Every piece counts, not only those at the nearest node: else the distance jumps where that node changes */ const g = clamp((p * a + q * b) / (l || 1), 0, 1), dx = X[i] + g * a - px, dy = Y[i] + g * b - py; near = Math.min(near, dx * dx + dy * dy); }
    const H = Math.max(0.02, s.H), d = Math.sqrt(near) / H, f = d < LAYER ? (1 - d / LAYER) ** 2 / ew : 0, k = s.soft * (1 - ss(0, SKIN, Math.sqrt(near))); u = mix(u, cu / ew, k); v = mix(v, cv / ew, k); p = mix(p, cp / ew, k); // the flow is singular at the foot of the bore, so its skin is a plain average of the surface nearby
    u += f * eu; v += f * ev; p += f * ep; tb = et / ew * Math.exp(-d / MIX);
  }
  const ends = ss(0, 0.3, px - s.xa) * ss(0, 0.3, s.xb - px); u *= ends; v *= ends; p *= ends; // exactly still at the joint with the next wave; it was within about 0.03 sqrt(gL) of that already
  o.w = k * sp * (L * st * p - sx * u); o.u = k * sp * u; o.v = sp * s.A * v; o.turbulence = sp * tb; return o;
}
