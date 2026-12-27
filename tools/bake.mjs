// Turns raw tank solves into the runtime atlas (data/sections.bin + sections.json).
// Rows 0..99 are computed flow. Rows 100..199 (after the lip lands) are an authored continuation:
// potential flow is not valid once the surface reconnects.
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { COLS, META, WIDTH, ROWS, ROW_V, ROW_T, LM, rowOf, tauOf, T_POST } from '../src/layout.js';
import { SECTIONS, PROFILE } from './sections.mjs';
import { solveFlow } from './flow.mjs'; import { encodeFlow } from '../src/flow.js';
import { Worker, isMainThread, workerData, parentPort } from 'worker_threads';
import { fileURLToPath } from 'url';
const root = new URL('..', import.meta.url), CH = 8; // X Y u v | label thickness skyLo skyHi
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
const BACK = 5.2, FRONT = 5.0;
const SPLASH = { teahupoo: 0.75, pipeline: 0.62, mavericks: 0.55, nazare: 0.25 }; // authored: height of the splash-up over the crest height
const LIP = { teahupoo: 0.035, pipeline: 0.016, mavericks: 0.022, nazare: 0.008 }; // authored: extra thickness of the falling lip, on its outer side. The solved sheet is thinner than the real slabs.

function pchip(X, Y) { // monotone cubic
  const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i]; m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); }
  return q => { let i = 0; while (i < n - 2 && q > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (q - X[i]) / h, t2 = t * t, t3 = t2 * t; return Y[i] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + Y[i + 1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2); };
}
const reshaped = pr => pr.fall !== 1 || pr.reach !== 1 || pr.drop !== 1 || pr.dip || pr.ledge || pr.rise[0];
// Per-break shape on top of the solve: scale the throw about the crest, let the face below run out to the computed trough, pull the trough down.
// The surface still carries its water: the normal velocity is taken again from the motion of the reshaped surface.
function reshape({ pr, td, get, put, skew, c }) {
  let ic = LM.cave, bd = 9; for (let i = LM.cave + 4; i < COLS; i++) { const q = Math.hypot(get(ROW_T, i, 0) - get(ROW_T, LM.tip, 0), get(ROW_T, i, 1) - get(ROW_T, LM.tip, 1)); if (q < bd) { bd = q; ic = i; } }
  const tau = Array.from({ length: ROW_T + 1 }, (_, r) => tauOf(r, td));
  for (let r = 0; r <= ROW_T; r++) {
    const f = ss(-0.25, 0.85 * td, tau[r]), kx = mix(1, pr.reach, f), ky = mix(1, pr.drop, f), H = get(r, LM.crest, 1), xi = get(r, ic, 0), dip = pr.dip * ss(-3.5, 0.6 * td, tau[r]), lip = ss(0, td, tau[r]) ** 2, lag = c * skew(tau[r]), tall = 1 - pr.rise[0] * (1 - ss(pr.rise[1], pr.rise[2], tau[r]));
    for (let i = 0; i < COLS; i++) {
      const X = get(r, i, 0), Y = get(r, i, 1), D = get(r, i, 4); let x = X, y = Y;
      if (i > LM.crest) { const out = i <= ic ? 0 : ss(0, pr.ramp, X - xi); x = X * mix(kx, 1, out); y = H + (Y - H) * mix(ky, 1, out); }
      if (dip) y -= dip * (i <= LM.tip ? lip * ss(LM.crest, LM.tip, i) : i < ic ? mix(lip * (1 - ss(LM.tip, LM.cave, i)), 1, ss(LM.cave - 25, ic, i)) : 1 - ss(xi + 0.5, xi + 2.6, X));
      if (pr.ledge) y += pr.ledge * Math.sin(17 * (X + D)) * ss(0.02, 0.10, y) * ss(LM.cave - 8, LM.cave + 6, i) * (1 - ss(LM.toe - 14, LM.toe, i)) * ss(-3, -1, tau[r]);
      put(r, i, 0, x); put(r, i, 1, y * tall); put(r, i, 4, X + D + lag - x);
    }
    put(r, META, 0, get(r, META, 0) - lag); put(r, META, 1, get(r, META, 1) * tall);
  }
  for (let r = 0; r <= ROW_T; r++) {
    const a = Math.max(0, r - 1), b = Math.min(ROW_T, r + 1), dt = tau[b] - tau[a];
    for (let i = 0; i < COLS; i++) {
      const mx = (get(b, i, 0) + get(b, META, 0) - get(a, i, 0) - get(a, META, 0)) / dt, my = (get(b, i, 1) - get(a, i, 1)) / dt, i0 = Math.max(0, i - 1), i1 = Math.min(COLS - 1, i + 1); let gx = get(r, i1, 0) - get(r, i0, 0), gy = get(r, i1, 1) - get(r, i0, 1); const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l;
      const un = my * gx - mx * gy, ut = get(r, i, 2) * gx + get(r, i, 3) * gy; put(r, i, 2, ut * gx - un * gy); put(r, i, 3, ut * gy + un * gx);
    }
  }
}
function bake(sec) {
  const meta = JSON.parse(readFileSync(new URL(`build/${sec.key}.json`, root))), raw = readFileSync(new URL(`build/${sec.key}.bin`, root));
  const F = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4), n = meta.ns, tv = meta.tVertical, heavy = sec.key.endsWith('b') ? 1 : 0;
  const pr = Object.fromEntries(Object.entries(PROFILE[sec.key.split('-')[0]]).map(([k, v]) => [k, Array.isArray(v) && v.length === 2 && k !== 'bore' ? v[heavy] : v])), tdSolved = meta.tEnd - tv, td = tdSolved * pr.fall;
  const src = tau => tau <= 0 ? tau : tau + (tdSolved - td) * (Math.min(tau, td) / td) ** 2; // solver time shown at section time tau
  if (meta.reason !== 'touchdown') throw new Error(sec.key + ' did not reach touchdown: ' + meta.reason);
  const xEnd = meta.bed.xEnd, T = meta.t;
  const frame = t => { // linear in time between solver steps (steps are ~10x finer than rows)
    let i = 0; while (i < T.length - 2 && T[i + 1] < t) i++; const f = clamp((t - T[i]) / (T[i + 1] - T[i]), 0, 1), g = [];
    for (let c = 0; c < 5; c++) { const a = new Float64Array(n + 2); for (let k = 0; k < n; k++) a[k + 1] = mix(F[(i * 5 + c) * n + k], F[((i + 1) * 5 + c) * n + k], f); g.push(a); }
    // still water beyond the tank
    g[0][0] = -20; g[0][n + 1] = xEnd + 20; g[4][0] = -20 + (g[4][1] - g[0][1]); g[4][n + 1] = xEnd + 20; return g;
  };
  // Landmarks per row, in arclength
  const fr = [], lm = [];
  for (let r = 0; r <= ROW_T; r++) {
    const tau = tauOf(r, td), g = frame(tv + src(tau)), [x, y] = g, m = n + 2, s = new Float64Array(m); for (let i = 1; i < m; i++) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    let ic = 1; for (let i = 1; i < m - 1; i++) if (y[i] > y[ic]) ic = i;
    { const a = y[ic - 1], b = y[ic], c = y[ic + 1]; var sc = s[ic] + 0.25 * (s[ic + 1] - s[ic - 1]) * clamp((a - c) / (a - 2 * b + c || 1), -1, 1); }
    let tip = -1, cave = -1; for (let i = ic; i < m - 2; i++) { if (tip < 0 && x[i + 1] < x[i]) tip = cave = i; if (tip > 0) { if (x[i] > x[tip] + 1e-9) break; if (x[i] < x[cave]) cave = i; } }
    let st, sv; if (tip > 0) { st = s[tip]; sv = s[cave]; } else { let b = 9, k = ic; for (let i = ic + 1; i < m - 2; i++) { const dx = (x[i + 1] - x[i - 1]) / (s[i + 1] - s[i - 1]); if (dx < b) { b = dx; k = i; } } st = sv = s[k]; }
    fr.push({ g, s, tau }); lm.push([sc, st, sv, y[ic]]);
  }
  for (const c of [0, 1, 2]) for (let p = 0; p < 3; p++) { const a = lm.map(l => l[c] - 0); for (let r = 1; r < ROW_T - 2; r++) { if (c && r > ROW_V + 2) continue; lm[r][c] = 0.25 * a[r - 1] + 0.5 * a[r] + 0.25 * a[r + 1]; } }
  const at = (a, s, q) => { let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; s[m] <= q ? lo = m : hi = m; } const f = (q - s[lo]) / (s[hi] - s[lo] || 1); // Catmull-Rom on nonuniform s
    const i0 = Math.max(0, lo - 1), i3 = Math.min(s.length - 1, hi + 1), h = s[hi] - s[lo], m0 = (a[hi] - a[i0]) / (s[hi] - s[i0]) * h, m1 = (a[i3] - a[lo]) / (s[i3] - s[lo]) * h, f2 = f * f, f3 = f2 * f;
    return a[lo] * (2 * f3 - 3 * f2 + 1) + m0 * (f3 - 2 * f2 + f) + a[hi] * (3 * f2 - 2 * f3) + m1 * (f3 - f2); };
  const out = new Float32Array(WIDTH * ROWS * CH), put = (r, c, k, v) => { out[(r * WIDTH + c) * CH + k] = v; }, get = (r, c, k) => out[(r * WIDTH + c) * CH + k];
  for (let r = 0; r <= ROW_T; r++) {
    const { g, s, tau } = fr[r]; let [sc, st, sv, yc] = lm[r]; const xc = at(g[0], s, sc);
    const d = 0.08 + 0.32 * ss(0, -2.5, tau), mid = 0.5 * (st + sv); st = Math.min(st, mid - d); sv = Math.max(sv, mid + d); st = Math.max(st, sc + 0.12);
    const inv = X => { let i = 0; while (i < s.length - 2 && g[0][i + 1] < X) i++; return s[i] + (s[i + 1] - s[i]) * clamp((X - g[0][i]) / (g[0][i + 1] - g[0][i] || 1), 0, 1); };
    const s0 = inv(xc - BACK); let hi = s.length - 1; const X1 = xc + FRONT; while (hi > 1 && g[0][hi - 1] > X1) hi--; const s1 = s[hi - 1] + (s[hi] - s[hi - 1]) * clamp((X1 - g[0][hi - 1]) / (g[0][hi] - g[0][hi - 1] || 1), 0, 1);
    const e = Math.min(0.07, 0.35 * d), toe = sv + (s1 - sv) * 0.42;
    const map = pchip([0, 22, LM.crest, LM.tip - 6, LM.tip, LM.tip + 6, LM.cave, LM.toe, COLS - 1], [s0, mix(s0, sc, 0.72), sc, st - e, st, st + e, sv, toe, s1]);
    for (let c = 0; c < COLS; c++) {
      const q = map(c), X = at(g[0], s, q), w = ss(0, 10, c) * ss(COLS - 1, COLS - 10, c);
      put(r, c, 0, X - xc); put(r, c, 1, at(g[1], s, q) * w); put(r, c, 2, at(g[2], s, q)); put(r, c, 3, at(g[3], s, q)); put(r, c, 4, at(g[4], s, q) - X);
    }
    put(r, META, 0, xc + Math.sqrt(1 + sec.H) * Math.min(0, tv + tau)); put(r, META, 1, yc); // steady translation before the tank starts
  }
  if (reshaped(pr)) reshape({ pr, td, get, put, skew: tau => src(tau) - tau, c: (get(ROW_T, META, 0) - get(ROW_V, META, 0)) / tdSolved });
  // Thicken the falling lip last, so a reshaped lip gets its full weight.
  for (let r = 0; r <= ROW_T; r++) {
    const thick = LIP[sec.key.split('-')[0]] * ss(-0.5, 0.3, fr[r].tau);
    if (thick > 0) { const X = Array.from({ length: COLS }, (_, c) => get(r, c, 0)), Y = Array.from({ length: COLS }, (_, c) => get(r, c, 1));
      for (let c = LM.crest + 1; c < LM.tip + 3; c++) { const gx = X[c + 1] - X[c - 1], gy = Y[c + 1] - Y[c - 1], k = thick * ss(LM.crest, LM.tip - 14, c) * ss(LM.tip + 3, LM.tip - 5, c) / (Math.hypot(gx, gy) || 1); put(r, c, 0, X[c] - gy * k); put(r, c, 1, Y[c] + gx * k); put(r, c, 4, get(r, c, 4) + gy * k); } }
  }
  // Zero the vertical-crossing location: x = 0 where the face first goes vertical.
  const xV = get(ROW_V, META, 0); for (let r = 0; r <= ROW_T; r++) put(r, META, 0, get(r, META, 0) - xV);

  // ---- authored continuation -------------------------------------------------
  const R = ROW_T, P0 = i => [get(R, i, 0), get(R, i, 1)], Hc = get(R, META, 1);
  const [tx, ty] = P0(LM.tip); let ic = LM.cave, bd = 9; for (let i = LM.cave + 4; i < COLS; i++) { const [x, y] = P0(i), q = Math.hypot(x - tx, y - ty); if (q < bd) { bd = q; ic = i; } }
  const [cx, cy] = P0(ic), Tt = pr.tube;
  const cTD = (get(R, META, 0) - get(R - 6, META, 0)) / (tauOf(R, td) - tauOf(R - 6, td)), cB = Math.min(cTD, Math.sqrt(meta.bed.reef + 0.55 * Hc));
  const ref = p => get(R, META, 0) + cB * p + (cTD - cB) * 1.5 * (1 - Math.exp(-p / 1.5));
  const tail = P0(COLS - 1)[0];
  // Ahead of the landing the columns slide in to where the splash needs them, and read the undisturbed water where they arrive.
  const ahead = (from, f) => from + (tail - from) * (0.13 * f + 0.87 * f ** 2.6), still = (x, k) => { let i = ic; while (i < COLS - 2 && get(R, i + 1, 0) < x) i++; return mix(get(R, i, k), get(R, i + 1, k), clamp((x - get(R, i, 0)) / (get(R, i + 1, 0) - get(R, i, 0)), 0, 1)); };
  for (let r = R + 1; r < ROWS; r++) {
    const p = tauOf(r, td) - td, sig = 1 - 0.38 * ss(0, Tt, p) - 0.62 * ss(Tt * 0.7, Tt * 1.5, p), m = ss(Tt * 0.55, Tt * 2.1, p), end = 1 - ss(T_POST * 0.6, T_POST, p);
    const Hb = Hc * (0.92 - pr.bore[0] + pr.bore[0] * Math.exp(-p / pr.bore[1])) * end, hold = Hc * (1 - 0.16 * ss(0, Tt * 1.4, p)) / Hc;
    const adv = 0.25 * Hc * ss(0, 1.2, p), splash = SPLASH[sec.key.split('-')[0]] * Hc * ss(0, 0.45, p) * Math.exp(-p / 1.1) * end, wS = 0.35 * Hc + 0.35 * p * Math.exp(-p / 2);
    const low = pr.tumble ? 1 - ss(0, pr.tumble, p) : 1, fill = pr.dip ? Math.exp(-p / 2.5) : 1, px = cx + adv, py = cy * low * fill;
    for (let i = 0; i < COLS; i++) {
      const x0 = get(R, i, 0); let y0 = get(R, i, 1), x, y; if (i > ic) y0 *= low * fill;
      // stage A: keep the thrown sheet, shrink the cavity about the contact point
      if (i <= LM.tip) { const f = ss(LM.crest, LM.tip, i); x = x0 + (px - tx) * f; y = mix(y0 * hold, y0 + py - cy, f); }
      else if (i <= ic) { x = px + (x0 - (i < (LM.tip + ic) / 2 ? mix(tx, cx, (i - LM.tip) / (ic - LM.tip)) : cx)) * sig; y = py + (y0 - cy) * sig; }
      else { const f = (i - ic) / (COLS - 1 - ic); x = mix(x0 + adv * (1 - f), ahead(px, f), ss(0, 0.6, p)); y = still(x, 1) * low * fill * end; }
      // stage B: whitewater bore
      let bx, by; const front = 0.95 * Hb + 0.35;
      if (i <= LM.crest) { bx = x0; by = y0 / Hc * Hb; }
      else if (i <= ic) { const f = clamp((i - LM.crest) / (LM.tip - LM.crest), 0, 1); bx = front * Math.sin(f * Math.PI / 2) ** 0.85; by = Hb * Math.cos(f * Math.PI / 2) ** 1.15 + py * end * f; if (i > LM.tip) { by = py * end; bx = front; } }
      else { const f = (i - ic) / (COLS - 1 - ic); bx = ahead(front, f); by = still(bx, 1) * low * fill * end; }
      x = mix(x, bx, m); y = mix(y, by, m);
      if (i > ic) { const q = (x - mix(px, front, m)) / wS; y += splash * q * Math.exp((1 - q * q) / 2) * ss(0, 0.12, q); }
      const w = ss(0, 10, i) * ss(COLS - 1, COLS - 10, i);
      put(r, i, 0, x); put(r, i, 1, y * w);
      put(r, i, 4, i > ic ? still(x, 4) * Math.exp(-p * 1.2) : get(R, i, 4));
    }
    // The closing cavity stays under the sheet that covers it; a roof that would come through shows as a dark hole in the foam.
    const at = (x, from, to, def) => { let y = -9; for (let i = from; i < to; i++) { const a = get(r, i, 0), b = get(r, i + 1, 0); if ((a <= x) !== (b <= x)) y = Math.max(y, mix(get(r, i, 1), get(r, i + 1, 1), (x - a) / (b - a))); } return y > -9 ? y : def; };
    const under = i => at(get(r, i, 0), LM.crest, LM.tip, 9) - (pr.tumble ? 0.05 : 0.022) * ss(0, 0.25, p) * ss(LM.tip, LM.tip + 14, i) * (1 - ss(ic - 12, ic, i));
    for (let i = LM.cave; i < ic; i++) put(r, i, 1, Math.min(get(r, i, 1), under(i)));
    for (let i = LM.tip + 1; i < LM.cave; i++) { const y = get(r, i, 1), lim = under(i); if (y > lim) put(r, i, 1, Math.max(lim, Math.min(y, at(get(r, i, 0), LM.cave, ic, -9)))); }
    put(r, META, 0, ref(p)); put(r, META, 1, Math.max(...Array.from({ length: COLS }, (_, i) => get(r, i, 1))));
  }
  // Smooth authored rows once in time, then derive velocities: normal part equals the mesh's normal motion
  // (surface moves with the water); tangential part is authored.
  const tauR = Array.from({ length: ROWS }, (_, r) => tauOf(r, td));
  for (let r = R + 1; r < ROWS; r++) {
    const a = r - 1, b = Math.min(ROWS - 1, r + 1), dt = tauR[b] - tauR[a], p = tauR[r] - td;
    for (let i = 0; i < COLS; i++) {
      const mx = (get(b, i, 0) + get(b, META, 0) - get(a, i, 0) - get(a, META, 0)) / dt, my = (get(b, i, 1) - get(a, i, 1)) / dt;
      const i0 = Math.max(0, i - 1), i1 = Math.min(COLS - 1, i + 1); let gx = get(r, i1, 0) - get(r, i0, 0), gy = get(r, i1, 1) - get(r, i0, 1); const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l;
      const un = -mx * gy + my * gx, body = ss(0, 0.5 * Hc, get(r, i, 1)), uu = mix(0.1 * Math.exp(-p), 0.78 * cB, body) * (i <= ic ? 1 : ss(COLS - 1, ic, i)), want = i < LM.crest ? mix(get(R, i, 2) * gx + get(R, i, 3) * gy, uu * gx, ss(0, 2, p)) : uu * gx, k = ss(0, 0.6, p), old = get(R, i, 2) * gx + get(R, i, 3) * gy, ut = mix(old, want, k);
      put(r, i, 2, ut * gx - un * gy); put(r, i, 3, ut * gy + un * gx);
    }
  }
  const flow = solveFlow({ get, put, td, contact: ic, bedX: [meta.bed.xs - xV, meta.bed.xe - xV], reef: meta.bed.reef, moved: reshaped(pr) }); // water velocity that fits these shapes
  // Water thickness behind each point, and the interval of open sky in the section plane.
  const RAYS = 36;
  for (let r = 0; r < ROWS; r++) {
    const px = new Float64Array(COLS + 2), py = new Float64Array(COLS + 2); for (let i = 0; i < COLS; i++) { px[i + 1] = get(r, i, 0); py[i + 1] = get(r, i, 1); } px[0] = -60; px[COLS + 1] = 60;
    const cast = (ox, oy, dx, dy, skip, far) => { let best = far; for (let j = 0; j <= COLS; j++) { if (j === skip || j + 1 === skip) continue; const ax = px[j] - ox, ay = py[j] - oy, ex = px[j + 1] - px[j], ey = py[j + 1] - py[j], det = ex * dy - ey * dx; if (Math.abs(det) < 1e-12) continue; const t = (ex * ay - ey * ax) / det, u = (dx * ay - dy * ax) / det; if (t > 1e-4 && t < best && u >= 0 && u <= 1) best = t; } return best; };
    for (let i = 0; i < COLS; i++) {
      const k = i + 1; let gx = px[k + 1] - px[k - 1], gy = py[k + 1] - py[k - 1]; const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l; const nx = -gy, ny = gx;
      const curled = i > LM.crest - 14 && i < LM.toe; let th = 2; if (curled) th = Math.min(2, cast(px[k] - nx * 2e-3, py[k] - ny * 2e-3, -nx, -ny, k, 2));
      let lo = Math.PI, hi = 0, bestLen = -1, start = null; const ox = px[k] + nx * 3e-3, oy = py[k] + ny * 3e-3;
      for (let q = 0; q <= RAYS; q++) { const a = Math.PI * (q + 0.5) / RAYS, dx = Math.cos(a), dy = Math.sin(a), open = q < RAYS && dx * nx + dy * ny > 0 && cast(ox, oy, dx, dy, k, 50) >= 50; if (open) { if (start === null) start = q; } else if (start !== null) { if (q - start > bestLen) { bestLen = q - start; lo = Math.PI * start / RAYS; hi = Math.PI * q / RAYS; } start = null; } }
      if (bestLen < 0) lo = hi = Math.PI / 2;
      put(r, i, 5, th); put(r, i, 6, lo); put(r, i, 7, hi);
    }
    if (r > ROW_V && r <= ROW_T) { const cap = get(r, LM.tip - 10, 5) * 1.2; for (let i = LM.tip - 9; i < LM.tip + 9; i++) put(r, i, 5, Math.min(get(r, i, 5), cap)); } // at the rim the inward ray runs along the sheet; light only has to cross it
    for (const c of [5, 6, 7]) { const a = Array.from({ length: COLS }, (_, i) => get(r, i, c)); for (let i = 1; i < COLS - 1; i++) put(r, i, c, 0.25 * a[i - 1] + 0.5 * a[i] + 0.25 * a[i + 1]); }
    const shut = r > ROW_T ? ss(Tt * 1.1, Tt * 2.1, tauR[r] - td) : 0; // the shut tube is a line of points: it takes the light of the water on either side
    if (shut > 0) for (const c of [5, 6, 7]) { const i0 = LM.tip - 3, i1 = ic + 3, a = get(r, i0, c), b = get(r, i1, c); for (let i = i0 + 1; i < i1; i++) put(r, i, c, mix(get(r, i, c), mix(a, b, (i - i0) / (i1 - i0)), shut)); }
    put(r, META, 2, get(r, ic, 0)); put(r, META, 3, get(r, ic, 1)); put(r, META, 4, tauR[r]);
  }
  // While the tube shuts, thickness and open sky jump from one column to the next. Spread the jump over a few rows and columns, or it draws the mesh.
  for (let n = 0; n < 6; n++) for (const c of [5, 6, 7]) for (let r = ROW_T + 2; r < ROWS - 1; r++) for (let i = 1; i < COLS - 1; i++) { const k = 0.25 * ss(ROW_T + 1, ROW_T + 8, r); put(r, i, c, mix(get(r, i, c), 0.5 * (get(r, i - 1, c) + get(r, i + 1, c)), k)); put(r, i, c, mix(get(r, i, c), 0.5 * (get(r - 1, i, c) + get(r + 1, i, c)), k)); }
  return { out, flow, info: { key: sec.key, td, reshaped: !!reshaped(pr), bed: [meta.bed.xs - xV, meta.bed.xe - xV], tTube: Tt, contact: ic, crestAtBreak: get(ROW_V, META, 1), tauStart: -tv, reef: meta.bed.reef, slope: sec.slope, energyDrift: meta.energyDrift, massDrift: meta.massDrift / meta.mass0, frames: meta.frames, wallSeconds: meta.wallSeconds } };
}
if (!isMainThread) parentPort.postMessage(bake(workerData)); else {
const t0 = performance.now(), secs = SECTIONS.filter(s => existsSync(new URL(`build/${s.key}.json`, root)) || (console.log('missing', s.key), false));
const baked = await Promise.all(secs.map(s => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: s }).on('message', ok).on('error', no)))), lo = Array(CH).fill(1e9), hi = Array(CH).fill(-1e9);
for (const b of baked) for (let i = 0; i < b.out.length; i++) { const c = i % CH; lo[c] = Math.min(lo[c], b.out[i]); hi[c] = Math.max(hi[c], b.out[i]); if (!isFinite(b.out[i])) throw new Error('non-finite'); }
// 16-bit quantised, delta coded along time so generic gzip/brotli does well.
const N = WIDTH * ROWS * CH, q = new Uint16Array(N * baked.length);
baked.forEach((b, s) => { for (let c = 0; c < CH; c++) for (let x = 0; x < WIDTH; x++) { let prev = 0; for (let r = 0; r < ROWS; r++) { const v = Math.round((b.out[(r * WIDTH + x) * CH + c] - lo[c]) / (hi[c] - lo[c]) * 65535); q[s * N + (c * WIDTH + x) * ROWS + r] = (v - prev) & 65535; prev = v; } } });
const { gzipSync } = await import('zlib'); writeFileSync(new URL('data/sections.bin.gz', root), gzipSync(Buffer.from(q.buffer), { level: 9 }));
writeFileSync(new URL('data/flow.bin.gz', root), gzipSync(encodeFlow(baked.map(b => b.flow)), { level: 9 }));
writeFileSync(new URL('data/sections.json', root), JSON.stringify({ version: 1, lo, hi, sections: baked.map(b => b.info) }, null, 1));
console.log(baked.length, 'sections', (q.byteLength / 1e6).toFixed(2), 'MB raw', (gzipSync(Buffer.from(q.buffer), { level: 9 }).length / 1e6).toFixed(2), 'MB gzip', ((performance.now() - t0) / 1000).toFixed(1) + 's');
for (const b of baked) console.log(b.info.key, 'td', b.info.td.toFixed(3), 'crest', b.info.crestAtBreak.toFixed(3), 'contact col', b.info.contact);
}
