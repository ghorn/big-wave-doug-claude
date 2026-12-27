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
const BACK = 5.2, FRONT = 5.0, CALM = 1.6, FILL = 3, KEEP = [4, 9]; // FILL: the trough fades like exp(-t / FILL) once the foam has run into it (assumed). KEEP: the drawn wave holds its water until the first time and lets go of it by the second
// Face height, crest to trough as the face goes vertical, in the atlas unit L. The tank measures in water depths; bake() rescales lengths by k and times by sqrt(k), which keeps gravity at 1.
const FACE = { teahupoo: 0.56, pipeline: 0.50, mavericks: 0.56, nazare: 0.61 };
const SPLASH = { teahupoo: 0.75, pipeline: 0.62, mavericks: 0.55, nazare: 0.25 }; // authored: height of the splash-up over the crest height
const LIP = { teahupoo: 0, pipeline: 0, mavericks: 0, nazare: 0 }; // authored: extra thickness of the falling lip, on its outer side. The solved sheet is thinner than the real slabs.

function pchip(X, Y) { // monotone cubic
  const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i]; m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); }
  return q => { let i = 0; while (i < n - 2 && q > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (q - X[i]) / h, t2 = t * t, t3 = t2 * t; return Y[i] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + Y[i + 1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2); };
}
function bake(sec) {
  const meta = JSON.parse(readFileSync(new URL(`build/${sec.key}.json`, root))), raw = readFileSync(new URL(`build/${sec.key}.bin`, root));
  const F = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4), n = meta.ns, heavy = sec.key.endsWith('b') ? 1 : 0, name = sec.key.split('-')[0];
  if (meta.reason !== 'touchdown') throw new Error(sec.key + ' did not reach touchdown: ' + meta.reason);
  const iv = meta.t.findIndex(t => t >= meta.tVertical), V = Array.from(F.subarray((iv * 5 + 1) * n, (iv * 5 + 2) * n)), ivc = V.indexOf(Math.max(...V)), k = FACE[name] / (V[ivc] - Math.min(...V.slice(ivc))), rt = Math.sqrt(k);
  for (let i = 0; i < F.length; i++) F[i] *= [k, k, rt, rt, k][Math.floor(i / n) % 5];
  const T = meta.t.map(t => t * rt), tv = meta.tVertical * rt, td = T[T.length - 1] - tv, bed = { xs: meta.bed.xs * k, xe: meta.bed.xe * k, reef: meta.bed.reef * k, deep: k }, xEnd = meta.bed.xEnd * k;
  // The solver marks each surface point by where it was at its own start. What is wanted is where it was before the wave came: a wave that runs at speed c past a point moves it by the integral of u / (c - u) along the surface.
  { const X = F.subarray(0, n), U = F.subarray(2 * n, 3 * n), from = F.slice(4 * n, 5 * n), crest = i => { const y = F.subarray((i * 5 + 1) * n, (i * 5 + 2) * n); return F[i * 5 * n + y.indexOf(Math.max(...y))]; }, i1 = T.findIndex(t => t > T[0] + 1), c = (crest(i1) - crest(0)) / (T[i1] - T[0]), to = new Float64Array(n); let d = 0;
    for (let i = n - 1; i >= 0; i--) { if (i < n - 1) d += 0.5 * (U[i] / (c - U[i]) + U[i + 1] / (c - U[i + 1])) * (X[i + 1] - X[i]); to[i] = X[i] - d; }
    for (let i = 0; i < T.length; i++) for (let j = (i * 5 + 4) * n; j < (i * 5 + 5) * n; j++) { const l = F[j]; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; from[m] <= l ? a = m : b = m; } F[j] = l + mix(to[a] - from[a], to[b] - from[b], clamp((l - from[a]) / (from[b] - from[a] || 1), 0, 1)); }
  }
  const pr = Object.fromEntries(Object.entries(PROFILE[name]).map(([k, v]) => [k, Array.isArray(v) && v.length === 2 && k !== 'bore' ? v[heavy] : v]));
  const frame = t => { // linear in time between solver steps (steps are ~10x finer than rows)
    let i = 0; while (i < T.length - 2 && T[i + 1] < t) i++; const f = clamp((t - T[i]) / (T[i + 1] - T[i]), 0, 1), g = [];
    for (let c = 0; c < 5; c++) { const a = new Float64Array(n + 2); for (let k = 0; k < n; k++) a[k + 1] = mix(F[(i * 5 + c) * n + k], F[((i + 1) * 5 + c) * n + k], f); g.push(a); }
    // still water beyond the tank
    g[0][0] = -20; g[0][n + 1] = xEnd + 20; g[4][0] = -20 + (g[4][1] - g[0][1]); g[4][n + 1] = xEnd + 20; return g;
  };
  // Landmarks per row, in arclength: crest, tip of the lip, back of the cavity. All follow smooth paths, so columns never jump along the surface between rows.
  const fr = [], lm = [], tau = Array.from({ length: ROWS }, (_, r) => tauOf(r, td)), top = [];
  for (let r = 0; r <= ROW_T; r++) {
    const g = frame(tv + tau[r]), [x, y] = g, m = n + 2, s = new Float64Array(m); for (let i = 1; i < m; i++) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    let ic = 1; for (let i = 1; i < m - 1; i++) if (y[i] > y[ic]) ic = i;
    let tip = -1, cave = -1; for (let i = ic; i < m - 2; i++) { if (tip < 0 && x[i + 1] < x[i]) tip = cave = i; if (tip > 0) { if (x[i] > x[tip] + 1e-9) break; if (x[i] < x[cave]) cave = i; } }
    const a = y[ic - 1], b = y[ic], c = y[ic + 1], f = 0.5 * clamp((a - c) / (a - 2 * b + c || 1), -1, 1);
    fr.push({ g, s, ic }); top.push([x[ic] + f * (f > 0 ? x[ic + 1] - x[ic] : x[ic] - x[ic - 1]), b]); lm.push([0, tip > 0 ? s[tip] : 0, tip > 0 ? s[cave] : 0]);
  }
  // The highest point of the water runs forward as the crest sharpens. The column called crest follows its path averaged over CALM units of time.
  const calm = (a, r, w) => { let m0 = 0, m1 = 0, m2 = 0, b0 = 0, b1 = 0; for (let q = 0; q <= ROW_T; q++) { const d = tau[q] - tau[r]; if (Math.abs(d) >= w) continue; const g = (1 - (d / w) ** 2) ** 2 * 0.5 * (tau[Math.min(ROW_T, q + 1)] - tau[Math.max(0, q - 1)]); m0 += g; m1 += g * d; m2 += g * d * d; b0 += g * a[q]; b1 += g * d * a[q]; } return (b0 * m2 - b1 * m1) / (m0 * m2 - m1 * m1); };
  const path = top.map(p => p[0]), xCrest = path.map((_, r) => calm(path, r, CALM));
  for (let r = 0; r <= ROW_T; r++) { const { g: [x], s, ic } = fr[r]; let i = ic; while (i > 0 && x[i] > xCrest[r]) i--; while (x[i + 1] <= xCrest[r] && x[i + 1] > x[i]) i++; lm[r][0] = s[i] + (s[i + 1] - s[i]) * clamp((xCrest[r] - x[i]) / (x[i + 1] - x[i] || 1), 0, 1); }
  // Before the lip exists, tip and cavity start from the steepest place of the face. It is followed back in time from the vertical moment, near where it was, or it would hop between two places that are nearly as steep.
  let first = ROW_T; while (lm[first - 1][1] > 0) first--; let away = 0.5 * (lm[first][1] + lm[first][2]) - lm[first][0];
  for (let r = first - 1; r >= 0; r--) { const { g: [x], s } = fr[r], w = 0.6 * (tau[r + 1] - tau[r]); let b = 9, q = away; for (let i = 1; i < s.length - 1; i++) { const d = s[i] - lm[r][0] - away; if (Math.abs(d) > w + 0.02) continue; const dx = (x[i + 1] - x[i - 1]) / (s[i + 1] - s[i - 1]) + 0.3 * (d / 0.1) ** 2 * 1e-2; if (dx < b) { b = dx; q = s[i] - lm[r][0]; } } away += clamp(q - away, -w, w); lm[r][1] = lm[r][2] = lm[r][0] + away; }
  { const off = lm.map(l => l[1] - l[0]), cave = lm.map(l => l[2] - l[0]); for (let r = 1; r < ROW_T; r++) { const w = Math.min(0.5, tau[ROW_T] - tau[r], Math.max(0.3, 0.5 - 2 * Math.max(0, tau[r]))); if (tau[ROW_T] - tau[r] < 0.12) break; lm[r][1] = lm[r][0] + calm(off, r, w); lm[r][2] = lm[r][0] + calm(cave, r, w); } }
  // Keep them apart, and the crest behind the place where the lip starts. Where it has to step back for that, it does so gradually.
  lm.forEach((l, r) => { const d = 0.08 + 0.32 * ss(0, -2.5, tau[r]), mid = 0.5 * (l[1] + l[2]); l[1] = Math.min(l[1], mid - d); l[2] = Math.max(l[2], mid + d); });
  { const back = lm.map(l => Math.min(0, l[1] - 0.12 - l[0])); lm.forEach((l, r) => { l[0] = Math.min(l[0] + calm(back, r, CALM), l[1] - 0.05); }); }
  const at = (a, s, q) => { let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; s[m] <= q ? lo = m : hi = m; } const f = (q - s[lo]) / (s[hi] - s[lo] || 1); // Catmull-Rom on nonuniform s
    const i0 = Math.max(0, lo - 1), i3 = Math.min(s.length - 1, hi + 1), h = s[hi] - s[lo], m0 = (a[hi] - a[i0]) / (s[hi] - s[i0]) * h, m1 = (a[i3] - a[lo]) / (s[i3] - s[lo]) * h, f2 = f * f, f3 = f2 * f;
    return a[lo] * (2 * f3 - 3 * f2 + 1) + m0 * (f3 - 2 * f2 + f) + a[hi] * (3 * f2 - 2 * f3) + m1 * (f3 - f2); };
  const out = new Float32Array(WIDTH * ROWS * CH), put = (r, c, k, v) => { out[(r * WIDTH + c) * CH + k] = v; }, get = (r, c, k) => out[(r * WIDTH + c) * CH + k];
  for (let r = 0; r <= ROW_T; r++) {
    const { g, s } = fr[r], [sc, st, sv] = lm[r], yc = top[r][1], d = 0.08 + 0.32 * ss(0, -2.5, tau[r]), xc = at(g[0], s, sc);
    const inv = X => { let i = 0; while (i < s.length - 2 && g[0][i + 1] < X) i++; return s[i] + (s[i + 1] - s[i]) * clamp((X - g[0][i]) / (g[0][i + 1] - g[0][i] || 1), 0, 1); };
    const s0 = inv(xc - BACK); let hi = s.length - 1; const X1 = xc + FRONT; while (hi > 1 && g[0][hi - 1] > X1) hi--; const s1 = s[hi - 1] + (s[hi] - s[hi - 1]) * clamp((X1 - g[0][hi - 1]) / (g[0][hi] - g[0][hi - 1] || 1), 0, 1);
    const e = Math.min(0.07, 0.35 * d), toe = sv + (s1 - sv) * 0.42;
    const map = pchip([0, 22, LM.crest, LM.tip - 6, LM.tip, LM.tip + 6, LM.cave, LM.toe, COLS - 1], [s0, mix(s0, sc, 0.72), sc, st - e, st, st + e, sv, toe, s1]);
    for (let c = 0; c < COLS; c++) {
      const q = map(c), X = at(g[0], s, q);
      put(r, c, 0, X - xc); put(r, c, 1, at(g[1], s, q)); put(r, c, 2, at(g[2], s, q)); put(r, c, 3, at(g[3], s, q)); put(r, c, 4, at(g[4], s, q) - X);
    }
    put(r, META, 0, xc); put(r, META, 1, yc);
  }
  // Level water at both ends, where the next wave takes over. The flow fades with it as in a wave that runs along unchanged, so no water is lost.
  for (let r = 0; r <= ROW_T; r++) { const a = Math.max(0, r - 1), b = Math.min(ROW_T, r + 1), run = (get(b, META, 0) - get(a, META, 0)) / (tau[b] - tau[a]), fade = x => ss(-BACK, 1 - BACK, x) * ss(FRONT, FRONT - 1.5, x);
    for (let c = 0; c < COLS; c++) { const x = get(r, c, 0), y = get(r, c, 1), u = get(r, c, 2), w = fade(x); if (w === 1) continue; put(r, c, 1, y * w); put(r, c, 2, u * w); put(r, c, 3, get(r, c, 3) * w + (u * w - run) * y * (fade(x + 1e-3) - fade(x - 1e-3)) / 2e-3); } }
  // Thicken the falling lip.
  for (let r = 0; r <= ROW_T; r++) {
    const thick = LIP[name] * ss(-0.5, 0.3, tau[r]);
    if (thick > 0) { const X = Array.from({ length: COLS }, (_, c) => get(r, c, 0)), Y = Array.from({ length: COLS }, (_, c) => get(r, c, 1));
      for (let c = LM.crest + 1; c < LM.tip + 3; c++) { const gx = X[c + 1] - X[c - 1], gy = Y[c + 1] - Y[c - 1], k = thick * ss(LM.crest, LM.tip - 14, c) * ss(LM.tip + 3, LM.tip - 5, c) / (Math.hypot(gx, gy) || 1); put(r, c, 0, X[c] - gy * k); put(r, c, 1, Y[c] + gx * k); put(r, c, 4, get(r, c, 4) + gy * k); } }
  }
  // Zero the vertical-crossing location: x = 0 where the face first goes vertical.
  const xV = get(ROW_V, META, 0); for (let r = 0; r <= ROW_T; r++) put(r, META, 0, get(r, META, 0) - xV);

  // ---- authored continuation -------------------------------------------------
  const R = ROW_T, P0 = i => [get(R, i, 0), get(R, i, 1)], Hc = get(R, META, 1);
  const [tx, ty] = P0(LM.tip); let ic = LM.cave, bd = 9; for (let i = LM.cave + 4; i < COLS; i++) { const [x, y] = P0(i), q = Math.hypot(x - tx, y - ty); if (q < bd) { bd = q; ic = i; } }
  const [cx, cy] = P0(ic), Tt = pr.tube;
  const cTD = (get(R, META, 0) - get(R - 6, META, 0)) / (tauOf(R, td) - tauOf(R - 6, td)), cB = Math.min(cTD, Math.sqrt(bed.reef + 0.55 * Hc));
  const ref = p => get(R, META, 0) + cB * p + (cTD - cB) * 1.5 * (1 - Math.exp(-p / 1.5));
  const tail = P0(COLS - 1)[0];
  // Ahead of the landing the columns slide in to where the splash needs them, and read the undisturbed water where they arrive.
  const ahead = (from, f) => from + (tail - from) * (0.13 * f + 0.87 * f ** 2.6), still = (x, k) => { let i = ic; while (i < COLS - 2 && get(R, i + 1, 0) < x) i++; return mix(get(R, i, k), get(R, i + 1, k), clamp((x - get(R, i, 0)) / (get(R, i + 1, 0) - get(R, i, 0)), 0, 1)); };
  const area = r => { let a = 0; for (let i = 1; i < COLS; i++) a += 0.5 * (get(r, i, 1) + get(r, i - 1, 1)) * (get(r, i, 0) - get(r, i - 1, 0)); return a; }, area0 = area(R);
  for (let r = R + 1; r < ROWS; r++) {
    const p = tauOf(r, td) - td, sig = 1 - 0.38 * ss(0, Tt, p) - 0.62 * ss(Tt * 0.7, Tt * 1.5, p), m = ss(Tt * 0.55, Tt * 2.1, p), end = 1 - ss(T_POST * 0.6, T_POST, p);
    const Hb = Hc * (0.92 - pr.bore[0] + pr.bore[0] * Math.exp(-p / pr.bore[1])) * end, hold = Hc * (1 - 0.16 * ss(0, Tt * 1.4, p)) / Hc;
    const adv = 0.25 * Hc * ss(0, 1.2, p), splash = SPLASH[name] * Hc * ss(0, 0.45, p) * Math.exp(-p / 1.1) * end, wS = 0.35 * Hc + 0.35 * p * Math.exp(-p / 2);
    const low = pr.tumble ? 1 - ss(0, pr.tumble, p) : 1, level = y => y > 0 ? y * low : y * Math.exp(-p / FILL), px = cx + adv, py = level(still(px, 1)); // the foam runs down the face to the bottom, and the trough fills up again
    for (let i = 0; i < COLS; i++) {
      const x0 = get(R, i, 0), y0 = get(R, i, 1); let x, y;
      // stage A: keep the thrown sheet, shrink the cavity about the contact point
      if (i <= LM.tip) { const f = ss(LM.crest, LM.tip, i); x = x0 + (px - tx) * f; y = mix(y0 * hold, y0 + py - cy, f); }
      else if (i <= ic) { x = px + (x0 - (i < (LM.tip + ic) / 2 ? mix(tx, cx, (i - LM.tip) / (ic - LM.tip)) : cx)) * sig; y = py + (y0 - cy) * sig; }
      else { const f = (i - ic) / (COLS - 1 - ic); x = mix(x0 + adv * (1 - f), ahead(px, f), ss(0, 0.6, p)); y = level(still(x, 1)) * end; }
      // stage B: whitewater bore
      let bx, by; const front = 0.95 * Hb + 0.35, pf = level(still(front, 1)) * end;
      if (i <= LM.crest) { bx = x0; by = y0 / Hc * Hb; }
      else if (i <= ic) { const f = clamp((i - LM.crest) / (LM.tip - LM.crest), 0, 1); bx = front * Math.sin(f * Math.PI / 2) ** 0.85; by = Hb * Math.cos(f * Math.PI / 2) ** 1.15 + pf * f; if (i > LM.tip) { by = pf; bx = front; } }
      else { const f = (i - ic) / (COLS - 1 - ic); bx = ahead(front, f); by = level(still(bx, 1)) * end; }
      x = mix(x, bx, m); y = mix(y, by, m);
      if (i > ic) { const q = (x - mix(px, front, m)) / wS; y += splash * q * Math.exp((1 - q * q) / 2) * ss(0, 0.12, q); }
      const w = ss(0, 10, i) * ss(COLS - 1, COLS - 10, i);
      put(r, i, 0, x); put(r, i, 1, y * w);
      put(r, i, 4, i > ic ? still(x, 4) * Math.exp(-p * 1.2) : get(R, i, 4));
    }
    // Nothing may cross: the lip stays on top of the water it lands on, the closing cavity under the sheet that covers it (a roof that came through would show as a dark hole in the foam).
    const at = (x, from, to, def) => { let y = -9; for (let i = from; i < to; i++) { const a = get(r, i, 0), b = get(r, i + 1, 0); if ((a <= x) !== (b <= x)) y = Math.max(y, mix(get(r, i, 1), get(r, i + 1, 1), (x - a) / (b - a))); } return y > -9 ? y : def; };
    for (let i = LM.crest; i < LM.cave; i++) put(r, i, 1, Math.max(get(r, i, 1), at(get(r, i, 0), LM.cave, COLS - 1, -9) + 1e-3));
    const under = i => at(get(r, i, 0), LM.crest, LM.tip, 9) - (pr.tumble ? 0.05 : 0.022) * ss(0, 0.25, p) * ss(LM.tip, LM.tip + 14, i) * (1 - ss(ic - 12, ic, i));
    for (let i = LM.cave; i < ic; i++) put(r, i, 1, Math.min(get(r, i, 1), under(i)));
    for (let i = LM.tip + 1; i < LM.cave; i++) { const y = get(r, i, 1), lim = under(i); if (y > lim) put(r, i, 1, Math.max(lim, Math.min(y, at(get(r, i, 0), LM.cave, ic, -9)))); }
    // No water appears or vanishes: what the splash, the shut tube and the filling trough take is lowered from the wave above, by an amount that depends on x alone, so sheets keep their distance.
    // Nor may the trough be drawn down on to the reef that the wave runs up: it keeps a quarter of the depth there.
    const wide = x => ss(-3, -0.4, x) * (1 - ss(px - 0.1, px + 0.6, x)), depth = x => mix(bed.deep, bed.reef, clamp((x + ref(p) - bed.xs + xV) / (bed.xe - bed.xs), 0, 1)); let w = 0; for (let x = -3; x < 5; x += 0.05) w += 0.05 * wide(x);
    for (let n = 0; n < 3; n++) { const extra = (area(r) - area0) * (1 - ss(...KEEP, p));
      for (let i = 0; i < COLS; i++) { const x = get(r, i, 0), y = get(r, i, 1) - extra / w * wide(x), D = 0.75 * depth(x), q = Math.max(0, -y / D); put(r, i, 1, mix(y, y / (1 + q ** 8) ** 0.125, ss(0, 0.6, p))); } }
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
  const flow = solveFlow({ get, put, td, contact: ic, bed: { bed: [bed.xs - xV, bed.xe - xV], reef: bed.reef, deep: bed.deep } }); // water velocity that fits these shapes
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
  return { out, flow, info: { key: sec.key, td, unit: k, bed: [bed.xs - xV, bed.xe - xV], deep: k, tTube: Tt, contact: ic, crestAtBreak: get(ROW_V, META, 1), reef: bed.reef, slope: sec.slope, energyDrift: meta.energyDrift, massDrift: meta.massDrift / meta.mass0, frames: meta.frames, wallSeconds: meta.wallSeconds } };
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
