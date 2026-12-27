// The air. One pure function wind(x, y, z, t, out) shared by a wing, a sail, spray and the sea surface: out[0..2] = air velocity in m/s along +x (shoreward), +y (up), +z (right, facing shore).
// Three layers: a log profile over a rough sea, gusts that travel downwind, and the way a big wave moves the air. docs/WIND.md explains each and says what is left out.
// Works with no wave (field = null). Keeps no state: the same arguments always give the same air. A field must be set up before makeWind() and left alone after.
import { COLS, WIDTH, META, ROWS, LM } from './layout.js';
import { G, smooth } from './field.js';
export const KNOT = 0.514444, KAPPA = 0.4, CHARNOCK = 0.011;
const CH = 8, clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f, dss = (a, b, x) => { const q = clamp((x - a) / (b - a), 0, 1); return 6 * q * (1 - q) / (b - a); };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---- directions and settings ------------------------------------------------------------------
// Compass bearing of our +x (shoreward) at each break: where pure offshore wind comes FROM. Read off published best-wind directions, good to about 20 degrees. See docs/WIND.md.
export const SHOREWARD = { teahupoo: 45, pipeline: 125, mavericks: 90, nazare: 100 };
// dir is where the air is going, in degrees: 0 onshore (+x), 90 toward +z, 180 offshore (-x), 270 toward -z. Weather reports say where wind comes from: convert with this.
export const dirFromCompass = (from, shoreward) => (((from + 180 - (typeof shoreward === 'string' ? SHOREWARD[shoreward] : shoreward)) % 360) + 360) % 360;
// Typical days: compass direction the wind comes from, speed in knots at 10 m. sourced: 'both', 'direction' or 'none' (the rest is a judgement).
export const TYPICAL = {
  teahupoo: { morning: { from: 45, knots: 5, sourced: 'direction' }, trades: { from: 112, knots: 12, sourced: 'both' }, maraamu: { from: 157, knots: 22, sourced: 'direction' } },
  pipeline: { clean: { from: 125, knots: 8, sourced: 'direction' }, trades: { from: 67, knots: 16, sourced: 'both' }, kona: { from: 225, knots: 15, sourced: 'none' } },
  mavericks: { clean: { from: 90, knots: 6, sourced: 'direction' }, northwester: { from: 337, knots: 20, sourced: 'direction' } },
  nazare: { clean: { from: 118, knots: 7, sourced: 'direction' }, northwester: { from: 315, knots: 15, sourced: 'direction' } },
};
export const typical = (key, day) => { const d = TYPICAL[key][day]; return { speed: d.knots * KNOT, dir: dirFromCompass(d.from, key) }; };
// Air off the land is about twice as gusty as air off the open sea (WMO coastal gust factors).
export const defaultGust = dir => 1 + smooth(-0.3, 0.7, -Math.cos(dir * Math.PI / 180));
// The settings hook. The old slider still means knots of offshore wind; windDir, gust and windSeed may be passed to field.set() beside it.
export function windFor(field, over = {}) { const s = field.s; return makeWind({ speed: s.wind * KNOT, dir: s.windDir ?? 180, gust: s.gust, seed: s.windSeed ?? s.seed, ...over }, field); }
// What the chop and spray should see: the steady 10 m wind, without gusts or wave effects, and the friction speed that builds ripples.
export function surfaceWind({ speed = 0, dir = 180 } = {}) { const a = dir * Math.PI / 180, { ustar, z0 } = seaProfile(speed); return { speed, knots: speed / KNOT, dir, u: snap(speed * Math.cos(a)), w: snap(speed * Math.sin(a)), ustar, z0 }; }
const snap = v => Math.abs(v) < 1e-12 ? 0 : v;

// ---- the mean profile --------------------------------------------------------------------------
// Roughness and friction speed that belong together over open water (Charnock). U(y) = ustar / kappa * ln(1 + y / z0).
export function seaProfile(speed) { let z0 = 1e-4, ustar = 0; if (speed > 0) for (let i = 0; i < 30; i++) { ustar = KAPPA * speed / Math.log(1 + 10 / z0); z0 = Math.max(1e-5, CHARNOCK * ustar * ustar / G + 1.65e-6 / ustar); } return { z0, ustar }; }
// Spread of the along-wind speed at 10 m over open sea, as a share of the mean (ISO 19901-1, from the Froya measurements).
export const seaIntensity = speed => 0.06 * (1 + 0.043 * speed);

// ---- gusts ---------------------------------------------------------------------------------------
// A fixed set of plane waves of air carried downwind at the 10 m speed. Horizontal modes have no divergence at any height; each vertical mode carries the horizontal flow that feeds it.
const NH = 24, NV = 10, HN = 40, H0 = Math.log(0.05), H1 = Math.log(120);
const kaimal = n => 105 * n / (1 + 33 * n) ** (5 / 3), kaimalUp = n => 2.1 * n / (1 + 5.3 * n ** (5 / 3)); // frequency * spectrum / ustar^2, against n = height / streamwise length
export function gustModes(seed = 1) {
  const m = new Float64Array(NH * 7), v = new Float64Array(NV * 7), f = new Float32Array(NH * HN), L0 = 1500, L1 = 5, V0 = 140, V1 = 7; let p = 0, small = 0;
  for (let i = 0; i < NH; i++) {
    const len = L0 * (L1 / L0) ** ((i + 0.15 + 0.7 * hash(i, seed + 20)) / NH), k = 2 * Math.PI / len, r = (0.7 + 1.5 * hash(i, seed + 21)) * (hash(i, seed + 22) < 0.5 ? -1 : 1), e = kaimal(10 / len);
    m.set([k, k * r, Math.sqrt(2 * e), -1 / r, 6.283185 * hash(i, seed + 23), 0.3 * k * (hash(i, seed + 24) - 0.5), len < 45 ? Math.sqrt(2 * e) : 0], i * 7); p += e; if (len < 45) small += e;
    for (let h = 0; h < HN; h++) { const q = Math.exp(mix(H0, H1, h / (HN - 1))) / 10, n = 10 / len; f[i * HN + h] = Math.sqrt(q * ((1 + 33 * n) / (1 + 33 * n * q)) ** (5 / 3)); }
  }
  let pv = 0, at10 = 0; const rows = [];
  for (let i = 0; i < NV; i++) { const len = V0 * (V1 / V0) ** ((i + 0.15 + 0.7 * hash(i, seed + 30)) / NV), k = 2 * Math.PI / len, r = 1.6 * (hash(i, seed + 31) - 0.5), e = kaimalUp(10 / len), b = 100 / (100 + (len / 6) ** 2); rows.push([k, k * r, Math.sqrt(2 * e), 6.283185 * hash(i, seed + 32), 0.3 * k * (hash(i, seed + 33) - 0.5), 1 / (k * (1 + r * r)), len / 6]); pv += e * b * b; }
  rows.forEach((o, i) => { o[2] /= Math.sqrt(pv); const l2 = o[6] ** 2, db = 20 * l2 / (100 + l2) ** 2; at10 += 0.5 * (0.5 * o[2] * db * o[5]) ** 2; v.set(o, i * 7); }); // vertical spread is half the along-wind spread
  for (let i = 0; i < NH; i++) { m[i * 7 + 2] *= Math.sqrt((1 - at10) / p); m[i * 7 + 6] /= Math.sqrt(small); } return { m, v, f };
}

// ---- how a wave shape moves the air --------------------------------------------------------------
// For each baked section: the top outline of the wave (a thrown lip counts as solid down to the water below it), smoothed, and the smooth flow of air over it. The flow is the harmonic
// extension of the outline, the standard small-slope answer for wind over a hill, applied at height above the local outline so that the outline is exactly a streamline.
// Channels, in section units: D lift of a streamline, dD/dx, dD/ds, and the lift and side flow per row of clock while the outline grows. Rebuilt from whatever the baker wrote.
const X0 = -5.5, DX = 0.1, NX = 111, STEP = 4, NR = Math.ceil((ROWS - 1) / STEP) + 1, LEVEL = [0, 0.05, 0.12, 0.25, 0.45, 0.75, 1.2, 1.9, 3, 4.5, 6.5], NS = LEVEL.length, NC = 5, BLUR = 1.2, TOP = 6.5;
const tables = new WeakMap(), rowAt = r => Math.min(ROWS - 1, r * STEP);
export function airTable(atlas, s) {
  let list = tables.get(atlas); if (!list) tables.set(atlas, list = []); if (list[s]) return list[s];
  const h = [], slope = new Float32Array(NR * 3), T = new Float32Array(NR * NS * NX * NC), label = new Float32Array(NR * NX), D = atlas.data, end = i => { const x = X0 + i * DX; return smooth(-5.5, -4.6, x) * (1 - smooth(4.6, 5.5, x)); };
  for (let r = 0; r < NR; r++) {
    const o = s * atlas.stride + rowAt(r) * WIDTH * CH, y = new Float64Array(NX), lb = new Float64Array(NX);
    for (let i = 0; i < NX; i++) { const x = X0 + i * DX; let best = -9, l = x < 0 ? D[o + 4] : D[o + (COLS - 1) * CH + 4]; for (let c = 0; c < COLS - 1; c++) { const a = D[o + c * CH], b = D[o + (c + 1) * CH]; if ((a <= x) === (b <= x)) continue; const f = (x - a) / (b - a), v = mix(D[o + c * CH + 1], D[o + (c + 1) * CH + 1], f); if (v > best) { best = v; l = mix(D[o + c * CH + 4], D[o + (c + 1) * CH + 4], f); } } y[i] = best > -9 ? best : 0; lb[i] = l; }
    const g = new Float64Array(NX); for (let i = 0; i < NX; i++) { let a = 0, b = 0, q = 0; for (let j = -5; j <= 5; j++) { const e = Math.exp(-0.5 * (j / BLUR) ** 2), k = clamp(i + j, 0, NX - 1); a += e * y[k]; q += e * lb[k]; b += e; } g[i] = a / b * end(i); label[r * NX + i] = q / b; }
    h.push(g); const c0 = Math.round(-X0 / DX); for (let i = 1; i < NX; i++) { const d = (g[i] - g[i - 1]) / DX; if (i <= c0) slope[r * 3] = Math.max(slope[r * 3], d); else slope[r * 3 + 1] = Math.max(slope[r * 3 + 1], -d); } slope[r * 3 + 2] = g[c0];
  }
  const steep = h.map(() => new Float64Array(NX)), soft = 0.15; // Riegels' correction from thin-wing theory: along a steep face the air runs slower than the small-slope answer by 1 + slope^2
  LEVEL.forEach((lv, k) => { // kernels integrated over one cell, so they stay right as the height goes to zero
    const e = Math.max(lv, 1e-3), P = new Float64Array(2 * NX), Q = new Float64Array(2 * NX), fall = 1 - smooth(3, TOP, lv), dfall = -dss(3, TOP, lv), own = (DX - 2 * e * Math.atan(DX / (2 * e))) / Math.PI; // own: what the slope inside a point's own cell adds
    for (let j = -NX + 1; j < NX; j++) { const a = (j - 0.5) * DX, b = (j + 0.5) * DX; P[j + NX] = (Math.atan(b / e) - Math.atan(a / e)) / Math.PI; Q[j + NX] = Math.log((b * b + e * e) / (a * a + e * e)) / (2 * Math.PI); }
    if (k === 1) for (let r = 0; r < NR; r++) for (let i = 0; i < NX; i++) T[(r * NS * NX + i) * NC + 2] += steep[r][i] * end(i);
    for (let r = 0; r < NR; r++) { const g = h[r], ga = h[Math.max(0, r - 1)], gb = h[Math.min(NR - 1, r + 1)], dr = rowAt(Math.min(NR - 1, r + 1)) - rowAt(Math.max(0, r - 1));
      const d = new Float64Array(NX), n = new Float64Array(NX); for (let i = 0; i < NX; i++) { d[i] = (g[Math.min(NX - 1, i + 1)] - g[Math.max(0, i - 1)]) / (2 * DX); n[i] = (gb[i] - ga[i]) / dr; }
      for (let i = 0; i < NX; i++) { let a = 0, b = 0, c = 0, p = 0, q = 0; if (fall > 0) for (let j = 0; j < NX; j++) { const w = P[i - j + NX], v = Q[i - j + NX]; a += w * g[j]; b += w * d[j]; c -= v * d[j]; p += w * n[j]; q += v * n[j]; }
        const i0 = Math.max(0, i - 1), i1 = Math.min(NX - 1, i + 1); c += own * (d[i1] - d[i0]) / (2 * DX); q -= own * (n[i1] - n[i0]) / (2 * DX);
        if (!k) { const h2 = d[i] * d[i]; steep[r][i] = (1 - c) * h2 / (1 + h2); } const sq = lv / soft, ex = Math.exp(-sq); a += steep[r][i] * soft * sq * ex; b += (steep[r][i1] - steep[r][i0]) / (2 * DX) * soft * sq * ex; if (k) c += steep[r][i] * (1 - sq) * ex;
        const E = k ? end(i) : 1, x = X0 + i * DX, dE = k ? dss(-5.5, -4.6, x) - dss(4.6, 5.5, x) : 0; T.set([a * E * fall, (b * E + a * dE) * fall, c * end(i) * fall + a * E * dfall, p * E * fall, q * end(i) * fall], ((r * NS + k) * NX + i) * NC); } }
  });
  return list[s] = { T, label, slope };
}
const lift = new Float64Array(NC), ground = new Float64Array(3); // scratch, always written before it is read
function sample(tab, row, x, s, out, share) { // adds share * table at (row, x, s)
  const r = clamp(row / STEP, 0, NR - 1.001), r0 = Math.floor(r), rf = (row - r0 * STEP) / (rowAt(r0 + 1) - r0 * STEP), xi = clamp((x - X0) / DX, 0, NX - 1.001), i = Math.floor(xi), f = xi - i; let k = 0; while (k < NS - 2 && s > LEVEL[k + 1]) k++; const sf = clamp((s - LEVEL[k]) / (LEVEL[k + 1] - LEVEL[k]), 0, 1), T = tab.T;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const w = share * (a ? rf : 1 - rf) * (b ? sf : 1 - sf); if (!w) continue; const o = (((r0 + a) * NS + k + b) * NX + i) * NC, w0 = w * (1 - f), w1 = w * f; for (let c = 0; c < NC; c++) out[c] += w0 * T[o + c] + w1 * T[o + NC + c]; }
}
function outline(F, w, row, x, out) { // height, slope and label offset of the smoothed outline
  const r = clamp(row / STEP, 0, NR - 1.001), r0 = Math.floor(r), rf = (row - r0 * STEP) / (rowAt(r0 + 1) - r0 * STEP), xi = clamp((x - X0) / DX, 0, NX - 1.001), i = Math.floor(xi), f = xi - i; out[0] = out[1] = out[2] = 0;
  for (let q = 0; q < 2; q++) for (let a = 0; a < 2; a++) { const T = q ? F.b : F.a, s = (q ? w.m : 1 - w.m) * (a ? rf : 1 - rf), o = (r0 + a) * NS * NX * NC + i * NC, l = (r0 + a) * NX + i; out[0] += s * mix(T.T[o], T.T[o + NC], f); out[1] += s * mix(T.T[o + 1], T.T[o + NC + 1], f); out[2] += s * mix(T.label[l], T.label[l + 1], f); }
}
const rowMix = (F, w, row, c) => { const r = clamp(row / STEP, 0, NR - 1.001), i = Math.floor(r), f = r - i, a = F.a.slope, b = F.b.slope; return mix(mix(a[i * 3 + c], a[i * 3 + 3 + c], f), mix(b[i * 3 + c], b[i * 3 + 3 + c], f), w.m); };

// ---- the wind ------------------------------------------------------------------------------------
// settings: speed (m/s at 10 m), dir (degrees, see above), gust (1 = open sea, 0 = none, default by direction), seed, waves (false ignores the wave's effect on the air).
export function makeWind(settings = {}, field = null) {
  const s = { speed: 0, dir: 180, seed: 1, waves: true, ...settings }; s.gust = settings.gust ?? defaultGust(s.dir);
  const a = s.dir * Math.PI / 180, ca = snap(Math.cos(a)), sa = snap(Math.sin(a)), U10 = s.speed, { ustar, z0 } = seaProfile(U10), sigma = s.gust * seaIntensity(U10) * U10, { m, v, f } = gustModes(s.seed);
  const mean = y => y > 0 ? ustar / KAPPA * Math.log1p(y / z0) : 0, g = new Float64Array(3), Jz = {}, Jt = {}, A = {}, B = {}; // scratch
  const air = field && s.waves ? { a: airTable(field.atlas, field.ia), b: airTable(field.atlas, field.ib) } : null;
  const chop = field ? (x, z, t) => field.chop(x, z, t) : () => 0, rough = field ? Math.max(0.5, 12 * field.def.chop * (0.4 + field.s.wind / 12)) : 1;

  function gusts(x, y, z, t, lee) { // y above the local surface. lee: extra spread, m/s, from air that has come off the crest
    g[0] = g[1] = g[2] = 0; if (y <= 0 || !(sigma || lee)) return; const l = ca * x + sa * z - U10 * t, c = ca * z - sa * x, hi = clamp((Math.log(Math.max(y, 0.05)) - H0) / (H1 - H0), 0, 1) * (HN - 1.001), h = Math.floor(hi), hf = hi - h;
    const near = U10 > 0 ? 1 - (1 - Math.min(1, mean(y) / (0.55 * U10))) ** 2 : 1, sg = sigma * near, up = Math.min(y, 80) * 1.2, le = lee * Math.min(1, y / 0.5) ** 2 * (3 - 2 * Math.min(1, y / 0.5)); let al = 0, ac = 0, ay = 0;
    for (let i = 0; i < NH; i++) { const o = i * 7, q = Math.sin(m[o] * (l + up) + m[o + 1] * c + m[o + 4] - m[o + 5] * U10 * t) * (m[o + 2] * mix(f[i * HN + h], f[i * HN + h + 1], hf) * sg + m[o + 6] * le); al += q; ac += q * m[o + 3]; }
    const e = 0.5 * (sigma + lee); for (let i = 0; i < NV; i++) { const o = i * 7, L2 = v[o + 6] * v[o + 6], d = y * y + L2, ph = v[o] * l + v[o + 1] * c + v[o + 3] - v[o + 4] * U10 * t, q = v[o + 2] * e, sn = q * 2 * y * L2 / (d * d) * v[o + 5] * Math.sin(ph); ay += q * y * y / d * Math.cos(ph); al -= sn; ac -= sn * v[o + 1] / v[o]; }
    g[0] = ca * al - sa * ac; g[1] = ay; g[2] = sa * al + ca * ac;
  }

  // Closest point of the real water surface, column by column, and the pull of the air there toward the water's own motion: nothing flows through the surface, and the last few centimetres move with it.
  function skin(x, y, z, t, V, w, j) {
    const F = field, L = w.L, reach = 0.13 * L, base = j.xr + j.shift + L * F.fetch(META, j.row, w, 0), top = F.chop(x, z, t); if (y > 1.25 * L * j.amp + reach + 3 * rough) return;
    const raw = c => { const dx = base + L * F.fetch(c, j.row, w, 0) - x, dy = L * j.amp * F.fetch(c, j.row, w, 1) + top - y; return dx * dx + dy * dy; }, far = (2.2 * reach + 0.02 * L) ** 2, x0 = base + L * F.fetch(0, j.row, w, 0), x1 = Math.min(j.front, base + L * F.fetch(COLS - 1, j.row, w, 0)), edge = smooth(0, L, x - Math.max(x0, j.rear)) * smooth(0, L, x1 - x); if (!edge) return;
    let made = false, all = 0, du = 0, dv = 0, dw = 0; const e = 0.01 * L, et = 0.01 * w.tu;
    for (const [c0, c1, step] of PIECES) {
      let b = c0, d = Infinity; for (let c = c0; ; c = Math.min(c1, c + step)) { const q = raw(c); if (q < d) { d = q; b = c; } if (c === c1) break; } if (d > far + (step * 0.13 * L) ** 2) continue;
      for (let st = step >> 1; st; st >>= 1) for (const c of [b - st, b + st]) if (c >= c0 && c <= c1) { const q = raw(c); if (q < d) { d = q; b = c; } } if (d > far) continue;
      const at = c => { F.point(w, j, c, z, t, A); return (A.x - x) ** 2 + (A.y - y) ** 2; }; d = at(b); for (const dir of [-1, 1]) for (let n = 0; n < 8; n++) { const c = b + dir; if (c < c0 || c > c1) break; const q = at(c); if (q >= d) break; d = q; b = c; } // the ragged lip can sit a few columns away
      let bc = -1, bf = 0; for (const c of [b - 1, b]) { if (c < c0 || c >= c1) continue; F.point(w, j, c, z, t, A); F.point(w, j, c + 1, z, t, B); const ex = B.x - A.x, ey = B.y - A.y, k = clamp(((x - A.x) * ex + (y - A.y) * ey) / (ex * ex + ey * ey || 1), 0, 1), q = (A.x + k * ex - x) ** 2 + (A.y + k * ey - y) ** 2; if (q <= d + 1e-12 || bc < 0) { d = q; bc = c; bf = k; } }
      const dist = Math.sqrt(d); if (dist >= reach) continue; if (!made) { F.joints(w, z + e, t, Jz); F.joints(w, z, t + et, Jt); made = true; }
      F.point(w, j, bc, z, t, A); F.point(w, j, bc + 1, z, t, B); const tx = B.x - A.x, ty = B.y - A.y, px = mix(A.x, B.x, bf), py = mix(A.y, B.y, bf), wu = mix(A.u, B.u, bf), wv = mix(A.v, B.v, bf);
      F.point(w, Jz, bc, z + e, t, A); F.point(w, Jz, bc + 1, z + e, t, B); const zx = (mix(A.x, B.x, bf) - px) / e, zy = (mix(A.y, B.y, bf) - py) / e; F.point(w, Jt, bc, z, t + et, A); F.point(w, Jt, bc + 1, z, t + et, B); const mx = (mix(A.x, B.x, bf) - px) / et, my = (mix(A.y, B.y, bf) - py) / et;
      let nx = -ty, ny = tx, nz = ty * zx - tx * zy; const l = Math.hypot(nx, ny, nz); if (!(l > 1e-9)) continue; nx /= l; ny /= l; nz /= l;
      const keep = edge * smooth(0, 0.5 * L, px - j.rear) * smooth(0, 0.5 * L, j.front - px), wn = keep * (1 - smooth(0, reach, dist)), film = 0.3 * reach, wt = dist < film ? keep * (1 - Math.log1p(dist / z0) / Math.log1p(film / z0)) : 0, gap = mx * nx + my * ny - (V[0] * nx + V[1] * ny + V[2] * nz), ru = wu - V[0], rv = wv - V[1], rw = -V[2], rn = ru * nx + rv * ny + rw * nz;
      const share = (1 - smooth(0, reach, dist)) / (d + 1e-6 * L * L); all += share; // the nearest piece decides at a surface, and pieces fade in and out with distance
      du += share * (wn * gap * nx + wt * (ru - rn * nx)); dv += share * (wn * gap * ny + wt * (rv - rn * ny)); dw += share * (wn * gap * nz + wt * (rw - rn * nz));
    }
    if (all) { V[0] += du / all; V[1] += dv / all; V[2] += dw / all; }
  }

  function wind(x, y, z, t, out = new Float64Array(3)) {
    if (!field) { const q = mean(y); gusts(x, y, z, t, 0); out[0] = ca * q + g[0]; out[1] = g[1]; out[2] = sa * q + g[2]; return out; }
    // Which wave covers x, how far along its outline we are, and how that outline is moving. The outline fades out toward the joints with the neighbouring waves exactly as the water does.
    const F = field, { w, j } = F.owner(x, z, t), L = w.L, px = (x - j.crest) / L; let h = 0, dh = 0, label = 0, amp = 0, fall = 0;
    if (air) { const a = smooth(0, 0.9 * L, x - j.rear), b = smooth(0, 0.9 * L, j.front - x), r = j.amp * a * b; outline(air, w, j.row, px, ground); label = ground[2] * L; if (Math.abs(px) < 5.5 && r) { amp = r; fall = j.amp * (dss(0, 0.9 * L, x - j.rear) * b - a * dss(0, 0.9 * L, j.front - x)) * L; h = ground[0] * L * amp; dh = ground[1] * amp + ground[0] * fall; } }
    // Small chop lifts the air just above it.
    const q = 1 - smooth(0, rough, y - h); let up = 0, bob = 0, bx = 0, bz = 0;
    if (q > 0) { const e = 0.05, fd = F.fade(j, x), sea = (X, Z, T) => fd ? mix(chop(X, Z, T), chop(X + label, Z, T), fd) : chop(X, Z, T), c0 = sea(x, z, t); up = c0 * q; bob = (sea(x, z, t + e) - c0) / e * q; bx = (sea(x + e, z, t) - c0) / e * q; bz = (sea(x, z + e, t) - c0) / e * q; }
    if (!amp) { const Y = Math.max(0, y - up), U = mean(Y); gusts(x, Y, z, t, 0); const bu = ca * U + g[0], bw = sa * U + g[2]; out[0] = bu; out[1] = g[1] + bob + bu * bx + bw * bz; out[2] = bw; return out; }
    const et = 0.12 * w.tu, ez = 0.12 * L; F.crestX(w, z, t + et, Jt); F.crestX(w, z + ez, t, Jz); const c = (Jt.crest - j.crest) / et, cz = (Jz.crest - j.crest) / ez, rt = (Jt.row - j.row) / et, rz = (Jz.row - j.row) / ez;
    const s = y - up - h, k = Math.max(0, s) / L; lift.fill(0); sample(air.a, j.row, px, k, lift, 1 - w.m); sample(air.b, j.row, px, k, lift, w.m); const D = lift[0] * amp * L, dx = lift[1] * amp + lift[0] * fall, ds = lift[2] * amp;
    // Air that has come over a steep or breaking crest lets go of the surface and travels with the wave for a few crest heights. rel: the wind the wave feels, across its crest.
    const rel = U10 * ca - c - cz * U10 * sa, crest = Math.max(0.02 * L, rowMix(air, w, j.row, 2) * j.amp * L), way = rel < 0 ? -1 : 1, d = way * px * L / crest, back = rowMix(air, w, j.row, 0) * amp, face = rowMix(air, w, j.row, 1) * amp;
    const sep = 1.25 * (rel > 0 ? smooth(0.27, 0.45, face) : Math.max(smooth(0.27, 0.45, back), smooth(1, 2.2, face))), on = smooth(-0.3, 1, d), off = 1 - smooth(2.5, 6, d), lee = sep * on * off, dlee = sep * (dss(-0.3, 1, d) * off - on * dss(2.5, 6, d)) * way / crest, T = 0.45 * crest, r = Math.max(0, s) / T, ex = Math.exp(-r);
    const Y = Math.max(0, y - up - D), U = mean(Y); gusts(x, Y, z, t, 0.13 * Math.abs(rel) * lee * Math.exp(-0.5 * r * r)); const bu = ca * U + g[0], bw = sa * U + g[2], A = bu - c - cz * bw, rate = rt + bw * rz, wake = rel * lee * (1 - r) * ex, pull = (-A * ds - wake) / (1 + cz * cz), side = rate * lift[4] * amp * L;
    out[0] = bu + pull + side; out[1] = g[1] + bob + bu * bx + bw * bz + A * (dx - ds * dh) + rel * T * dlee * r * ex - wake * dh + rate * lift[3] * amp * L + side * dh; out[2] = bw - pull * cz;
    // Under the outline of a breaking wave there is only the air in the tube, or in the pocket below the lip. A tube that keeps its shape while it travels carries its air with it.
    const tube = smooth(0, 0.15 * L, -s) * smooth(0.08, 0.2, h / L) * smooth(-0.8, 0, j.te) * (1 - smooth(1.5, 3, j.te - w.td));
    if (tube) { const p = F.def.dir * F.peelSpeed * j.along / (Math.abs(j.along) + F.def.peakWidth); out[0] = mix(out[0], c + cz * p, tube); out[1] = mix(out[1], 0, tube); out[2] = mix(out[2], p, tube); }
    skin(x, y, z, t, out, w, j); return out;
  }
  wind.settings = s; wind.mean = mean; wind.z0 = z0; wind.ustar = ustar; wind.sigma = sigma; wind.surface = surfaceWind(s); wind.gustAt = (x, y, z, t, o = new Float64Array(3)) => { gusts(x, y, z, t, 0); o.set(g); return o; };
  return wind;
}
const PIECES = [[0, LM.tip, 4], [LM.tip, LM.cave, 3], [LM.cave, COLS - 1, 3]]; // top of the wave to the lip tip, underside of the lip, face and trough: each has one closest point that moves smoothly
