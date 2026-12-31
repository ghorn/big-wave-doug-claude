// The air. One pure function wind(x, y, z, t, out) shared by a wing, a sail, spray and the sea surface: out[0..2] = air velocity in m/s along +x (shoreward), +y (up), +z (right, facing shore).
// Three layers: a log profile over a rough sea, gusts that travel downwind, and the way a big wave moves the air. docs/WIND.md explains each and says what is left out.
// Works with no wave (field = null). Keeps no state: the same arguments always give the same air. A field must be set up before makeWind(); a wind made before the last field.set() throws when asked.
import { BILLOW_TOP, BILLOW_FROM, ROLL_TOP } from './billows.js';
import { COLS, WIDTH, META, ROWS, ROW_V, ROW_T, LM, T_POST, POST_K } from './layout.js';
import { G, smooth } from './field.js'; import { gains } from './rough.js'; import { slowModes, NSLOW } from './gust.js'; import { rises, relief, beside } from './relief.js'; import { along, jet } from './spit.js';
import type { Atlas } from './atlas.js';
import type { Joint, Point, Wave, WaveField } from './field.js';
import type { Knoll } from './relief.js';
import type { Gain } from './rough.js';
import type { OpenSea, Under } from './sea.js';
export interface WindSettings { speed: number; dir: number; gust: number; slow: number; seed: number; waves: boolean }
interface Day { from: number; knots: number; sourced?: string }
interface AirTable { T: Float32Array; label: Float32Array; slope: Float32Array; reach: Float32Array }
interface Pair { a: AirTable; b: AirTable }
// What the wind asks of a field; the last two of open water alone
type Field = WaveField & Partial<Pick<OpenSea, 'under' | 'kmean'>>;
export type Wind = ReturnType<typeof makeWind>;
export const KNOT = 0.514444, KAPPA = 0.4, CHARNOCK = 0.011;
const CH = 8, clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, f: number) => a + (b - a) * f, dss = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a), 0, 1); return 6 * q * (1 - q) / (b - a); };
const hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---- directions and settings ------------------------------------------------------------------
// Compass bearing of our +x (shoreward) at each break: where pure offshore wind comes FROM. From the seafloor survey's axes (tests/map.test.mjs compares). Published best-wind directions agree to about 15 degrees. See docs/WIND.md.
export const SHOREWARD: Record<string, number> = { teahupoo: 47, pipeline: 112.35, mavericks: 90.3, nazare: 100, steamer: 340.6, jaws: 150, waimea: 125.34, wedge: 9.51, rincon: 27, sunset: 156 };
// dir is where the air is going, in degrees: 0 onshore (+x), 90 toward +z, 180 offshore (-x), 270 toward -z. Weather reports say where wind comes from: convert with this.
export const dirFromCompass = (from: number, shoreward: string | number) => (((from + 180 - (typeof shoreward === 'string' ? SHOREWARD[shoreward] : shoreward)) % 360) + 360) % 360;
// Typical days: compass direction the wind comes from, speed in knots at 10 m. sourced: 'both', 'direction' or 'none' (the rest is a judgement).
export const TYPICAL: Record<string, Record<string, Day>> = {
  teahupoo: { morning: { from: 45, knots: 5, sourced: 'direction' }, trades: { from: 112, knots: 12, sourced: 'both' }, maraamu: { from: 157, knots: 22, sourced: 'direction' } },
  pipeline: { clean: { from: 125, knots: 8, sourced: 'direction' }, trades: { from: 67, knots: 16, sourced: 'both' }, kona: { from: 225, knots: 15, sourced: 'none' } },
  mavericks: { clean: { from: 90, knots: 6, sourced: 'direction' }, northwester: { from: 337, knots: 20, sourced: 'direction' } },
  nazare: { clean: { from: 118, knots: 7, sourced: 'direction' }, northwester: { from: 315, knots: 15, sourced: 'direction' } },
  jaws: { clean: { from: 150, knots: 8, sourced: 'direction' }, trades: { from: 70, knots: 18, sourced: 'direction' } },
  waimea: { clean: { from: 115, knots: 8, sourced: 'none' }, trades: { from: 67, knots: 16, sourced: 'none' } },
  sunset: { clean: { from: 125, knots: 8, sourced: 'none' }, trades: { from: 67, knots: 16, sourced: 'none' } },
  wedge: { clean: { from: 10, knots: 4, sourced: 'none' } },
  steamer: { clean: { from: 20, knots: 4 }, northwester: { from: 300, knots: 15 } }, // off the land in the morning, along the cliff in the afternoon
  rincon: { clean: { from: 30, knots: 4 }, afternoon: { from: 270, knots: 13 } },
};
export const typical = (key: string, day: string) => { const d = TYPICAL[key][day]; return { speed: d.knots * KNOT, dir: dirFromCompass(d.from, key) }; };
// Air off the land is about twice as gusty as air off the open sea (WMO coastal gust factors).
export const defaultGust = (dir: number) => 1 + smooth(-0.3, 0.7, -Math.cos(dir * Math.PI / 180));
// The settings hook. The old slider still means knots of offshore wind; windDir, gust and windSeed may be passed to field.set() beside it.
// A negative slider blows the other way.
export function windFor(field: WaveField | OpenSea, over: Partial<WindSettings> = {}) { const s = field.s; return makeWind({ speed: Math.abs(s.wind) * KNOT, dir: (s.windDir ?? 180) + (s.wind < 0 ? 180 : 0), gust: s.gust, slow: s.slow ?? 1, seed: s.windSeed ?? s.seed, ...over }, field as Field); }
// What the chop and spray should see: the steady 10 m wind, without gusts or wave effects, and the friction speed that builds ripples.
export function surfaceWind({ speed = 0, dir = 180 } = {}) { const a = dir * Math.PI / 180, { ustar, z0 } = seaProfile(speed); return { speed, knots: speed / KNOT, dir, u: snap(speed * Math.cos(a)), w: snap(speed * Math.sin(a)), ustar, z0 }; }
const snap = (v: number) => Math.abs(v) < 1e-12 ? 0 : v;

// ---- the mean profile --------------------------------------------------------------------------
// Roughness and friction speed that belong together over open water (Charnock). U(y) = ustar / kappa * ln(1 + y / z0).
export function seaProfile(speed: number) { let z0 = 1e-4, ustar = 0; if (speed > 0) for (let i = 0; i < 30; i++) { ustar = KAPPA * speed / Math.log(1 + 10 / z0); z0 = Math.max(1e-5, CHARNOCK * ustar * ustar / G + 1.65e-6 / ustar); } return { z0, ustar }; }
// Spread of the along-wind speed at 10 m over open sea, as a share of the mean (ISO 19901-1, from the Froya measurements).
export const seaIntensity = (speed: number) => 0.06 * (1 + 0.043 * speed);

// ---- gusts ---------------------------------------------------------------------------------------
// A fixed set of plane waves of air carried downwind at the 10 m speed. Horizontal modes have no divergence at any height; each vertical mode carries the horizontal flow that feeds it.
const NH = 24, NV = 10, HN = 40, H0 = Math.log(0.05), H1 = Math.log(120);
const kaimal = (n: number) => 105 * n / (1 + 33 * n) ** (5 / 3), kaimalUp = (n: number) => 2.1 * n / (1 + 5.3 * n ** (5 / 3)); // frequency * spectrum / ustar^2, against n = height / streamwise length
export function gustModes(seed = 1) {
  const m = new Float64Array(NH * 7), v = new Float64Array(NV * 7), f = new Float32Array(NH * HN), L0 = 1500, L1 = 5, V0 = 140, V1 = 7; let p = 0, small = 0;
  for (let i = 0; i < NH; i++) {
    const len = L0 * (L1 / L0) ** ((i + 0.15 + 0.7 * hash(i, seed + 20)) / NH), k = 2 * Math.PI / len, r = (0.7 + 1.5 * hash(i, seed + 21)) * (hash(i, seed + 22) < 0.5 ? -1 : 1), e = kaimal(10 / len);
    m.set([k, k * r, Math.sqrt(2 * e), -1 / r, 6.283185 * hash(i, seed + 23), 0.3 * k * (hash(i, seed + 24) - 0.5), len < 45 ? Math.sqrt(2 * e) : 0], i * 7); p += e; if (len < 45) small += e;
    for (let h = 0; h < HN; h++) { const q = Math.exp(mix(H0, H1, h / (HN - 1))) / 10, n = 10 / len; f[i * HN + h] = Math.sqrt(q * ((1 + 33 * n) / (1 + 33 * n * q)) ** (5 / 3)); }
  }
  let pv = 0, at10 = 0; const rows: number[][] = [];
  for (let i = 0; i < NV; i++) { const len = V0 * (V1 / V0) ** ((i + 0.15 + 0.7 * hash(i, seed + 30)) / NV), k = 2 * Math.PI / len, r = 1.6 * (hash(i, seed + 31) - 0.5), e = kaimalUp(10 / len), b = 100 / (100 + (len / 6) ** 2); rows.push([k, k * r, Math.sqrt(2 * e), 6.283185 * hash(i, seed + 32), 0.3 * k * (hash(i, seed + 33) - 0.5), 1 / (k * (1 + r * r)), len / 6]); pv += e * b * b; }
  rows.forEach((o, i) => { o[2] /= Math.sqrt(pv); const l2 = o[6] ** 2, db = 20 * l2 / (100 + l2) ** 2; at10 += 0.5 * (0.5 * o[2] * db * o[5]) ** 2; v.set(o, i * 7); }); // vertical spread is half the along-wind spread
  for (let i = 0; i < NH; i++) { m[i * 7 + 2] *= Math.sqrt((1 - at10) / p); m[i * 7 + 6] /= Math.sqrt(small); } return { m, v, f };
}

// ---- how a wave shape moves the air --------------------------------------------------------------
// For each baked section: the top outline of the wave (a thrown lip counts as solid down to the water below it), smoothed, and the smooth flow of air over it. The flow is the harmonic
// extension of the outline, the standard small-slope answer for wind over a hill, applied at height above the local outline so that the outline is exactly a streamline.
// Channels, in section units: D lift of a streamline, dD/dx, dD/ds, and the lift and side flow per row of clock while the outline grows. Rebuilt from whatever the baker wrote.
export const NX = 123; const X0 = -5.5, DX = 0.1, X1 = X0 + (NX - 1) * DX, STEP = 4, NR = Math.ceil((ROWS - 1) / STEP) + 1, LEVEL = [0, 0.05, 0.12, 0.25, 0.45, 0.75, 1.2, 1.9, 3, 4.5, 6.5], NS = LEVEL.length, NC = 5, BLUR = 1.2, TOP = 6.5; // X0 to X1: past both ends of every stored section, the longest is Teahupo'o's, to 6.2
const tables = new WeakMap<Atlas, AirTable[]>(), rowAt = (r: number) => Math.min(ROWS - 1, r * STEP);
export function airTable(atlas: Atlas, s: number) {
  let list = tables.get(atlas); if (!list) tables.set(atlas, list = []); if (list[s]) return list[s];
  const h: Float64Array[] = [], slope = new Float32Array(NR * 3), T = new Float32Array(NR * NS * NX * NC), label = new Float32Array(NR * NX), D = atlas.data, end = (i: number) => { const x = X0 + i * DX; return smooth(-5.5, -4.6, x) * (1 - smooth(X1 - 0.9, X1, x)); };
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
        const E = k ? end(i) : 1, x = X0 + i * DX, dE = k ? dss(-5.5, -4.6, x) - dss(X1 - 0.9, X1, x) : 0; T.set([a * E * fall, (b * E + a * dE) * fall, c * end(i) * fall + a * E * dfall, p * E * fall, q * end(i) * fall], ((r * NS + k) * NX + i) * NC); } }
  });
  return list[s] = { T, label, slope, reach: blockReach(atlas, s) };
}
// How far, along and up, any column of a block of neighbours can be from the block's middle one, in the same row or as many rows off as the ragged lip may be.
const BLOCK = 4, NB = Math.ceil((COLS - 1) / BLOCK);
function blockReach(atlas: Atlas, s: number) {
  const D = atlas.data, o = s * atlas.stride, R = new Float32Array(ROWS * NB * 2), at = (r: number, c: number) => o + (r * WIDTH + c) * CH, td = atlas.sections ? atlas.sections[s].td : 1, wide = 1 + Math.ceil(0.09 * Math.max((ROW_T - ROW_V) / td, (ROWS - ROW_T) * POST_K / (T_POST * Math.log(1 + POST_K))));
  for (let r = 0; r < ROWS; r++) for (let b = 0; b < NB; b++) { const c0 = b * BLOCK, m = at(r, Math.min(COLS - 1, c0 + 2)), h = Math.abs(c0 - LM.tip) < 40 && r > ROW_V - 9 ? wide : 1; for (let q = Math.max(0, r - h); q <= Math.min(ROWS - 1, r + h); q++) for (let c = c0; c <= Math.min(COLS - 1, c0 + BLOCK); c++) { const p = at(q, c), k = (r * NB + b) * 2; R[k] = Math.max(R[k], Math.abs(D[p] - D[m])); R[k + 1] = Math.max(R[k + 1], Math.abs(D[p + 1] - D[m + 1])); } }
  return R;
}
let foot = 0; // how far from a point a piece of the outline is, and how far along it the nearest place
const piece = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => { const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey, k = foot = l2 ? clamp(((x - ax) * ex + (y - ay) * ey) / l2, 0, 1) : 0; return Math.hypot(ax + k * ex - x, ay + k * ey - y); };
const lift = new Float64Array(NC), ground = new Float64Array(3), blow = new Float64Array(2); // scratch, always written before it is read
function sample(tab: AirTable, row: number, x: number, s: number, out: Float64Array, share: number) { // adds share * table at (row, x, s)
  const r = clamp(row / STEP, 0, NR - 1.001), r0 = Math.floor(r), rf = (row - r0 * STEP) / (rowAt(r0 + 1) - r0 * STEP), xi = clamp((x - X0) / DX, 0, NX - 1.001), i = Math.floor(xi), f = xi - i; let k = 0; while (k < NS - 2 && s > LEVEL[k + 1]) k++; const sf = clamp((s - LEVEL[k]) / (LEVEL[k + 1] - LEVEL[k]), 0, 1), T = tab.T;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const w = share * (a ? rf : 1 - rf) * (b ? sf : 1 - sf); if (!w) continue; const o = (((r0 + a) * NS + k + b) * NX + i) * NC, w0 = w * (1 - f), w1 = w * f; for (let c = 0; c < NC; c++) out[c] += w0 * T[o + c] + w1 * T[o + NC + c]; }
}
function outline(F: Pair, w: { m: number }, row: number, x: number, out: Float64Array) { // w: whatever has the blend as .m. height, slope and label offset of the smoothed outline
  const r = clamp(row / STEP, 0, NR - 1.001), r0 = Math.floor(r), rf = (row - r0 * STEP) / (rowAt(r0 + 1) - r0 * STEP), xi = clamp((x - X0) / DX, 0, NX - 1.001), i = Math.floor(xi), f = xi - i; out[0] = out[1] = out[2] = 0;
  for (let q = 0; q < 2; q++) for (let a = 0; a < 2; a++) { const T = q ? F.b : F.a, s = (q ? w.m : 1 - w.m) * (a ? rf : 1 - rf), o = (r0 + a) * NS * NX * NC + i * NC, l = (r0 + a) * NX + i; out[0] += s * mix(T.T[o], T.T[o + NC], f); out[1] += s * mix(T.T[o + 1], T.T[o + NC + 1], f); out[2] += s * mix(T.label[l], T.label[l + 1], f); }
}
const rowMix = (F: Pair, w: { m: number }, row: number, c: number) => { const r = clamp(row / STEP, 0, NR - 1.001), i = Math.floor(r), f = r - i, a = F.a.slope, b = F.b.slope; return mix(mix(a[i * 3 + c], a[i * 3 + 3 + c], f), mix(b[i * 3 + c], b[i * 3 + 3 + c], f), w.m); };

// ---- the wind ------------------------------------------------------------------------------------
// settings: speed (m/s at 10 m), dir (degrees, see above), gust (1 = open sea, 0 = none, default by direction), slow (1 = the wind also picks up and dies down over minutes, src/gust.js; default 0 here, 1 in windFor()), seed, waves (false ignores the wave's effect on the air).
export function makeWind(settings: Partial<WindSettings> = {}, field: Field | null = null) {
  const s = { speed: 0, dir: 180, seed: 1, slow: 0, waves: true, ...settings } as WindSettings; s.gust = settings.gust ?? defaultGust(s.dir);
  for (const k of ['speed', 'dir', 'gust', 'slow', 'seed'] as const) if (!Number.isFinite(s[k]) || (k === 'speed' && s[k] < 0)) throw new RangeError(`wind: ${k} is ${s[k]}`); // or every answer would be NaN
  const a = s.dir * Math.PI / 180, ca = snap(Math.cos(a)), sa = snap(Math.sin(a)), made = field && field.s, U10 = s.speed, { ustar, z0 } = seaProfile(U10), sigma = s.gust * seaIntensity(U10) * U10, { m, v, f } = gustModes(s.seed), lull = s.slow * s.gust * U10, slow = slowModes(s.seed, U10);
  const mean = (y: number) => y > 0 ? ustar / KAPPA * Math.log1p(y / z0) : 0, g = new Float64Array(3), Jz = {} as Joint, Jt = {} as Joint, A = {} as Point, B = {} as Point, low = new Float64Array(NB), seg = new Float64Array(COLS * 7), gain = {} as Gain, rel = { w: 0, r: 0, lip: 0, hl: 0, hz: 0, ht: 0 } as Knoll; let line = new Int32Array(64); const one = [0, 0, 0] as unknown as Float64Array<ArrayBuffer>; let Za = {} as Point, Zb = {} as Point, Ta = {} as Point, Tb = {} as Point, swell = 0; // scratch, and the highest chop
  const open = !!field?.open, follow = s.waves, seen = {} as Under; // open water (src/sea.js) has waves but no breaking one
  const air = field && s.waves && !open ? { a: airTable(field.atlas, field.ia), b: airTable(field.atlas, field.ib) } : null;
  const chop = field ? (x: number, z: number, t: number) => field.chop(x, z, t) : () => 0, rough = field && !open ? Math.max(0.5, 5 * field.R.hs[1]) : 1;
  if (air) for (let i = 0; i < 4000; i++) swell = Math.max(swell, 1.5 * Math.abs(field!.chop(400 * hash(i, 1), 400 * hash(i, 2), 60 * hash(i, 3)))); if (air) swell += field!.R.relief.top; // src/relief.js
  if (field && !open) swell += field.R.boils.reduce((q, b) => Math.max(q, b[3]), 0);

  function gusts(x: number, y: number, z: number, t: number, lee: number) { // y above the local surface. lee: extra spread, m/s, from air that has come off the crest
    g[0] = g[1] = g[2] = 0; if (y <= 0 || !(sigma || lee)) return; const l = ca * x + sa * z - U10 * t, c = ca * z - sa * x, hi = clamp((Math.log(Math.max(y, 0.05)) - H0) / (H1 - H0), 0, 1) * (HN - 1.001), h = Math.floor(hi), hf = hi - h;
    const near = U10 > 0 ? 1 - (1 - Math.min(1, mean(y) / (0.55 * U10))) ** 2 : 1, sg = sigma * near, up = Math.min(y, 80) * 1.2, le = lee * Math.min(1, y / 0.5) ** 2 * (3 - 2 * Math.min(1, y / 0.5)); let al = 0, ac = 0, ay = 0;
    for (let i = 0; i < NH; i++) { const o = i * 7, q = Math.sin(m[o] * (l + up) + m[o + 1] * c + m[o + 4] - m[o + 5] * U10 * t) * (m[o + 2] * mix(f[i * HN + h], f[i * HN + h + 1], hf) * sg + m[o + 6] * le); al += q; ac += q * m[o + 3]; }
    if (lull) for (let i = 0; i < NSLOW; i++) { const o = i * 6, q = Math.sin(slow[o] * (ca * x + sa * z + up) + slow[o + 1] * c + slow[o + 4] - slow[o + 5] * t) * slow[o + 2] * lull * near; al += q; ac += q * slow[o + 3]; }
    const e = 0.5 * (sigma + lee); for (let i = 0; i < NV; i++) { const o = i * 7, L2 = v[o + 6] * v[o + 6], d = y * y + L2, ph = v[o] * l + v[o + 1] * c + v[o + 3] - v[o + 4] * U10 * t, q = v[o + 2] * e, sn = q * 2 * y * L2 / (d * d) * v[o + 5] * Math.sin(ph); ay += q * y * y / d * Math.cos(ph); al -= sn; ac -= sn * v[o + 1] / v[o]; }
    g[0] = ca * al - sa * ac; g[1] = ay; g[2] = sa * al + ca * ac;
  }

  // The pull of the real water surface on the air near it: nothing flows through the surface, and the last few centimetres move with the water. Every piece of the outline between two columns
  // that is about as close as the closest one has a say, weighted by distance. Taking only the closest would make the air jump where two parts of the surface are equally far, as in a tube.
  function skin(x: number, y: number, z: number, t: number, V: Float64Array, w: Wave, j: Joint) {
    const F = field!, L = w.L, reach = 0.13 * L, high = swell + (w.shelf ? w.shelf.A : 0), // the most that any bump can move this wave's surface
       base = j.xr + j.shift + L * F.fetch(META, j.row, j, 0), slack = Math.abs(j.away) + L * Math.abs(j.lag), top = F.chop(x, z, t), lumps = j.billow ? j.billow * BILLOW_TOP * L + j.roll * Math.max(0, ROLL_TOP * j.yc + 0.1 * L) : 0, far = j.fx + L * Math.max(j.lead + 0.12, j.roll ? 0.58 : 0) + slack; if (y > 1.25 * L * j.amp + reach + 3 * rough + lumps) return; // lumps: how far those of the whitewater can move a column, as in WaveField.layers(); far: there are none beyond, src/billows.js
    const x0 = Math.max(j.rear, base + j.away + L * F.fetch(0, j.row, j, 0)), x1 = Math.min(j.front, base + j.away + L * F.fetch(COLS - 1, j.row, j, 0)), edge = smooth(reach, L, x - x0) * smooth(reach, L, x1 - x) * smooth(0, 0.3, j.life); if (!edge) return; // the pull goes with the wave
    // Rule out blocks of columns that cannot matter: roughly how far each block's middle is, less how far its columns can be from there.
    const D = F.atlas.data, S = F.atlas.stride, r0 = Math.floor(j.row), f = j.row - r0, w0 = (1 - j.m) * (1 - f), w1 = (1 - j.m) * f, w2 = j.m * (1 - f), w3 = j.m * f, a = F.ia * S + r0 * WIDTH * CH, b = F.ib * S + r0 * WIDTH * CH, row = WIDTH * CH, Ra = air!.a.reach, Rb = air!.b.reach, H = L * j.amp, ry = top - y, rag = F.ragged(w, j, z); let near = Infinity;
    for (let q = 0; q < NB; q++) {
      const c = Math.min(COLS - 1, q * BLOCK + 2) * CH, u = (r0 * NB + q) * 2, v = u + NB * 2, dx = base - x + L * (w0 * D[a + c] + w1 * D[a + row + c] + w2 * D[b + c] + w3 * D[b + row + c]), up = H * (w0 * D[a + c + 1] + w1 * D[a + row + c + 1] + w2 * D[b + c + 1] + w3 * D[b + row + c + 1]), dy = ry + up, bx = L * (w0 * Ra[u] + w1 * Ra[v] + w2 * Rb[u] + w3 * Rb[v]), by = H * (w0 * Ra[u + 1] + w1 * Ra[v + 1] + w2 * Rb[u + 1] + w3 * Rb[v + 1]);
      const d = Math.sqrt(dx * dx + dy * dy), sunk = x + dx - bx < j.rear + 0.9 * L || x + dx + bx > j.front - 0.9 * L ? Math.abs(up) + by : 0, own = (q * BLOCK < 45 || (q + 1) * BLOCK > 156 ? slack : 0) + (lumps && ((q + 1) * BLOCK >= BILLOW_FROM && q * BLOCK <= LM.tip || (q + 1) * BLOCK >= 142 && x + dx - bx < far) ? lumps : 0), r = Math.sqrt(bx * bx + by * by) + sunk + own, at = rag && Math.abs(q * BLOCK - LM.tip) < 40 ? d + r : d + sunk + own; if (at < near) near = at; low[q] = d - r - 2 * high; // the ragged lip, and water flattened near a joint, are not where d says, but no further off than r
    }
    // First where the columns are without the relief, which can lift each by no more than its highest, then with it for the pieces that may be near enough. How their water moves is asked further down, of the few that have a say.
    const limit = Math.min(reach, 1.15 * (near + 2 * high) + 0.004 * L), sl = F.slice(w, j, z, t, rag), { X, Y } = sl, wide = limit + F.R.relief.top; let n = 0, dmin = reach;
    for (let b = 0; b < NB; b++) if (low[b] < limit) for (let c = b * BLOCK, e = Math.min(COLS - 1, c + BLOCK); c < e; c++) {
      F.bumpy(sl, c, true); F.bumpy(sl, c + 1, true); if (piece(X[c], Y[c], X[c + 1], Y[c + 1], x, y) >= wide) continue; F.bumpy(sl, c); F.bumpy(sl, c + 1); const d = piece(X[c], Y[c], X[c + 1], Y[c + 1], x, y); if (d >= limit) continue; dmin = Math.min(dmin, d);
      const o = n++ * 7; seg[o] = c; seg[o + 1] = d; seg[o + 2] = foot; seg[o + 3] = X[c]; seg[o + 4] = Y[c]; seg[o + 5] = X[c + 1] - X[c]; seg[o + 6] = Y[c + 1] - Y[c];
    }
    if (dmin >= reach) return; const band = 0.15 * dmin + 0.004 * L, e = 0.01 * L, et = 0.01 * w.tu, film = 0.3 * reach, lf = Math.log1p(film / z0); let all = 0, du = 0, dv = 0, dw = 0, zc = -1, wc = -1; F.joints(w, z + e, t, Jz); F.joints(w, z, t + et, Jt); const Q = F.R.relief, mid = (c: number) => { const s = F.slice(w, j, z, t, rag); F.bumpy(s, c); return s; }; // asked for anew each time: the field keeps only a few slices and may have given this one's place to another
    const rz = F.ragged(w, Jz, z + e), rt = F.ragged(w, Jt, z);
    // How the relief at column c moves along z and in time, put on the two points beside it. It is too sharp for differences over e and et, so its own slopes are used.
    const put = (T: ReturnType<WaveField['slice']>, J: Joint, c: number) => rises(Q, c, J.te, w.td, mix(1, T.q[c], T.f[c]), T.tx[c], T.f[c], rel), ridge = (c: number, Zb: Point, Tb: Point) => { if (!Q.H) return; const S0 = mid(c); if (put(S0, j, c).w + rel.r <= 0) return; const l = S0.l[c], h = relief(Q, l, z, t, rel, rel), { hl, hz, ht } = rel; put(F.slice(w, Jz, z + e, t, rz), Jz, c); Zb.y += e * hz + hl * (Zb.label - l) + beside(Q, l, z, t, rel) - h; put(F.slice(w, Jt, z, t + et, rt), Jt, c); Tb.y += et * ht + hl * (Tb.label - l) + beside(Q, l, z, t, rel) - h; };
    for (let i = 0; i < n; i++) {
      const o = i * 7, c = seg[o], d = seg[o + 1], k = seg[o + 2], tx = seg[o + 5], ty = seg[o + 6]; if (d >= dmin + band || d >= reach) continue; if (wc !== c) F.point(w, j, c, z, t, B, rag); const au = B.u, av = B.v; F.point(w, j, wc = c + 1, z, t, B, rag);
      if (zc === c) { const a = Za; Za = Zb; Zb = a; const b = Ta; Ta = Tb; Tb = b; } else { F.point(w, Jz, c, z + e, t, Za, rz, true); F.point(w, Jt, c, z, t + et, Ta, rt, true); ridge(c, Za, Ta); } F.point(w, Jz, c + 1, z + e, t, Zb, rz, true); F.point(w, Jt, c + 1, z, t + et, Tb, rt, true); ridge(c + 1, Zb, Tb); zc = c + 1;
      const px = seg[o + 3] + k * tx, py = mix(mid(c).B[c], mid(c + 1).B[c + 1], k), zx = (mix(Za.x, Zb.x, k) - px) / e, zy = (mix(Za.y, Zb.y, k) - py) / e, mx = (mix(Ta.x, Tb.x, k) - px) / et, my = (mix(Ta.y, Tb.y, k) - py) / et;
      let nx = -ty, ny = tx, nz = ty * zx - tx * zy; const l = Math.hypot(nx, ny, nz); if (!(l > 1e-9)) continue; nx /= l; ny /= l; nz /= l;
      const fade = 1 - smooth(0, reach, d), keep = edge * smooth(0, 0.5 * L, px - j.rear) * smooth(0, 0.5 * L, j.front - px), wn = keep * fade, wt = d < film ? keep * (1 - Math.log1p(d / z0) / lf) : 0, gap = mx * nx + my * ny - (V[0] * nx + V[1] * ny + V[2] * nz), ru = au + k * (B.u - au) - V[0], rv = av + k * (B.v - av) - V[1], rw = -V[2], rn = ru * nx + rv * ny + rw * nz;
      const share = (1 - smooth(0, band, d - dmin)) * fade * Math.hypot(tx, ty) / (d * d + 1e-7 * L * L) ** 2; all += share;
      du += share * (wn * gap * nx + wt * (ru - rn * nx)); dv += share * (wn * gap * ny + wt * (rv - rn * ny)); dw += share * (wn * gap * nz + wt * (rw - rn * nz));
    }
    if (all) { V[0] += du / all; V[1] += dv / all; V[2] += dw / all; }
  }

  function wind(x: number, y: number, z: number, t: number, out = new Float64Array(3)) {
    if (!field) { const q = mean(y); gusts(x, y, z, t, 0); out[0] = ca * q + g[0]; out[1] = g[1]; out[2] = sa * q + g[2]; return out; }
    if (field.s !== made) throw new Error('wind: the field has been set again; make a new wind');
    if (open) { // the air rises and sinks with the waves under it, less and less with height: a wave of number k lifts the air at height s by exp(-k s)
      const o = field.under!(x, z, t, seen), q = follow ? Math.exp(-field.kmean! * Math.max(0, y - o.h)) : 0, Y = Math.max(0, y - o.h * q), U = mean(Y); gusts(x, Y, z, t, 0); const u = ca * U + g[0], w = sa * U + g[2]; out[0] = u; out[1] = g[1] + q * (o.t + u * o.x + w * o.z); out[2] = w; return out; }
    // Which wave covers x, how far along its outline we are, and how that outline is moving. The outline fades out toward the joints with the neighbouring waves exactly as the water does.
    const F = field, { w, j } = F.owner(x, z, t), L = w.L, px = (x - j.crest) / L; let h = 0, dh = 0, label = 0, amp = 0, fall = 0;
    if (air) { const a = smooth(0, 0.9 * L, x - j.rear), b = smooth(0, 0.9 * L, j.front - x), r = j.amp * a * b; outline(air, j, j.row, px, ground); label = ground[2] * L; if (px > X0 && px < X1 && r) { amp = r; fall = j.amp * (dss(0, 0.9 * L, x - j.rear) * b - a * dss(0, 0.9 * L, j.front - x)) * L; h = ground[0] * L * amp; dh = ground[1] * amp + ground[0] * fall; } }
    // Small chop lifts the air just above it.
    const q = 1 - smooth(0, rough, y - h); let up = 0, bob = 0, bx = 0, bz = 0;
    if (q > 0) { const e = 0.05, fd = F.fade(j, x), strong = gains(F.R, x, z, -1, -99, 1, 1, 1, 0, gain).g, sea = (X: number, Z: number, T: number) => strong * (fd ? mix(chop(X, Z, T), chop(X + label, Z, T), fd) : chop(X, Z, T)), c0 = sea(x, z, t); up = c0 * q; bob = (sea(x, z, t + e) - c0) / e * q; bx = (sea(x + e, z, t) - c0) / e * q; bz = (sea(x, z + e, t) - c0) / e * q; }
    if (!amp) { const Y = Math.max(0, y - up), U = mean(Y); gusts(x, Y, z, t, 0); const bu = ca * U + g[0], bw = sa * U + g[2]; out[0] = bu; out[1] = g[1] + bob + bu * bx + bw * bz; out[2] = bw; return out; }
    const et = 0.12 * w.tu, ez = 0.12 * L; F.stand(w, z, t + et, Jt); F.stand(w, z + ez, t, Jz); const c = (Jt.crest - j.crest) / et, cz = (Jz.crest - j.crest) / ez, grow = field.def.ledge && j.amp > 1e-3 ? (Jt.amp - j.amp) / (et * j.amp) : 0, rt = (Jt.row - j.row) / et, rz = (Jz.row - j.row) / ez;
    const s = y - up - h, k = Math.max(0, s) / L; lift.fill(0); sample(air!.a, j.row, px, k, lift, 1 - j.m); sample(air!.b, j.row, px, k, lift, j.m); const D = lift[0] * amp * L, dx = lift[1] * amp + lift[0] * fall, ds = lift[2] * amp;
    // Air that has come over a steep or breaking crest lets go of the surface and travels with the wave for a few crest heights. rel: the wind the wave feels, across its crest.
    const rel = U10 * ca - c - cz * U10 * sa, crest = Math.max(0.02 * L, rowMix(air!, j, j.row, 2) * j.amp * L), way = rel < 0 ? -1 : 1, d = way * px * L / crest, back = rowMix(air!, j, j.row, 0) * amp, face = rowMix(air!, j, j.row, 1) * amp;
    const sep = 1.25 * (rel > 0 ? smooth(0.27, 0.45, face) : Math.max(smooth(0.27, 0.45, back), smooth(1, 2.2, face))), on = smooth(-0.3, 1, d), off = 1 - smooth(2.5, 6, d), lee = sep * on * off, dlee = sep * (dss(-0.3, 1, d) * off - on * dss(2.5, 6, d)) * way / crest, T = 0.45 * crest, r = Math.max(0, s) / T, ex = Math.exp(-r);
    const Y = Math.max(0, y - up - D), U = mean(Y); gusts(x, Y, z, t, 0.13 * Math.abs(rel) * lee * Math.exp(-0.5 * r * r)); const bu = ca * U + g[0], bw = sa * U + g[2], A = bu - c - cz * bw, rate = rt + bw * rz, wake = rel * lee * (1 - r) * ex, pull = (-A * ds - wake) / (1 + cz * cz), side = rate * lift[4] * amp * L;
    out[0] = bu + pull + side; out[1] = g[1] + bob + bu * bx + bw * bz + A * (dx - ds * dh) + rel * T * dlee * r * ex - wake * dh + rate * lift[3] * amp * L + side * dh + grow * D; out[2] = bw - pull * cz;
    // Under the outline of a breaking wave there is only the air in the tube, or in the pocket below the lip. A tube that keeps its shape while it travels carries its air with it.
    const tube = smooth(0, 0.15 * L, -s) * smooth(0.08, 0.2, h / L) * smooth(-0.8, 0, j.te) * (1 - smooth(1.5, 3, j.te - w.td));
    if (tube) { along(F, w, z, t, blow as unknown as number[]); const p = mix(w.dir * F.tubeSpeed(w, j.along), blow[0], blow[1]), q = mix(tube, 1 - (1 - tube) ** 4, blow[1]); // once the lip has landed, what the closing tube drives out: src/spit.js
      out[0] = mix(out[0], c + cz * p, q); out[1] = mix(out[1], 0, q); out[2] = mix(out[2], p, q); }
    if (follow) jet(F, x, y, z, t, out); // the blast in front of the opening
    skin(x, y, z, t, out, w, j); return out;
  }
  // Many places at one moment: x y z one after another in P, the answers in out the same way. The same numbers as one by one, and sooner where places share a z, for they are taken line by line.
  wind.many = (P: ArrayLike<number>, t: number, out: number[] | Float32Array | Float64Array, n = P.length / 3) => {
    if (line.length < n) line = new Int32Array(2 * n); let rows = 0; const o = line.subarray(0, n); for (let i = 0; i < n; i++) { o[i] = i; if (i && P[i * 3 + 2] !== P[i * 3 - 1]) rows++; }
    if (rows && field && !open) o.sort((a, b) => P[a * 3 + 2] - P[b * 3 + 2] || a - b); for (let i = 0; i < n; i++) { const k = o[i] * 3; wind(P[k], P[k + 1], P[k + 2], t, one); out[k] = one[0]; out[k + 1] = one[1]; out[k + 2] = one[2]; } return out;
  };
  wind.settings = s; wind.mean = mean; wind.z0 = z0; wind.ustar = ustar; wind.sigma = sigma; wind.surface = surfaceWind(s); wind.gustAt = (x: number, y: number, z: number, t: number, o = new Float64Array(3)) => { gusts(x, y, z, t, 0); o.set(g); return o; };
  return wind;
}
