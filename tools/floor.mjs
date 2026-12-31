// node tools/floor.mjs SOURCES     builds data/floor.bin.gz and data/floor.json from the survey grids (kept out of the repo)
// node tools/floor.mjs --peel      prints the real depth under each authored peel line, as in docs/FLOOR.md
// SOURCES holds seafloor-us/, seafloor-us/raw_pipeline/ and seafloor-world/grids/; each file must match its hash below. Everything made by hand is in the four functions named after the breaks.
import { readFileSync, writeFileSync, existsSync } from 'fs'; import { gzipSync, gunzipSync, inflateSync } from 'zlib'; import { createHash } from 'crypto'; import { join } from 'path';
import { decodeFloor, addFloor, OWN, SeaFloor, FLOORS } from '../src/floor.js';
const DATA = new URL('../data/', import.meta.url), DETAIL = 0.02, COARSE = 4;
const SAND = 0, ROCK = 1, ALGAE = 2, CORAL = 3, SURVEYED = 0, INTERPOLATED = 1, ESTIMATED = 2, HANDMADE = 3;
const FILES = {
  mavericks: ['seafloor-us/mavericks_xz_1m.f32', '52e3b372cf651cb639dbdbce7821a910390c6409c35a2d161a865f79d63a3677'],
  mavericksGap: ['seafloor-us/mavericks_xz_gap_1m.u8', 'b6d9214a30c42977bd0a814bd205758c862f31db76a12837dd8cf34a72ef9021'],
  pipeline: ['seafloor-us/pipeline_xz_1m.f32', '3c367878e57cfe17eda4afbb083a880c85b7a70833b84a26381db4a395e3dd12'],
  pipelineTile1: ['seafloor-us/raw_pipeline/2013_NCMP_HI_Oahu_4QEJ9795_BareEarth_1mGrid.tif', '10fde81543487069a9c3dbd893ac52647a2a34df31093f0eb6d94609519bef50'],
  pipelineTile2: ['seafloor-us/raw_pipeline/2013_NCMP_HI_Oahu_4QEJ9796_BareEarth_1mGrid.tif', '3001b7865bbf7fd794615a2b56062506b01b57baa8ee04dd250e5c0f7c93dae7'],
  pipelineTile3: ['seafloor-us/raw_pipeline/2013_NCMP_HI_Oahu_4QEJ9895_BareEarth_1mGrid.tif', 'cdc1ca707b2c1ef3c9fc7349a9bbff601679a224a82930ada58b2d2ec47dfa2c'],
  pipelineTile4: ['seafloor-us/raw_pipeline/2013_NCMP_HI_Oahu_4QEJ9896_BareEarth_1mGrid.tif', '4f96c2f3ee72c3c15a3821dc12a3728646dd0477f30a01e255bf24919a1a30e8'],
  teahupoo: ['seafloor-world/grids/teahupoo_xz.f32', 'f0b15c96bdb59e10e89e0dcc1944fb0c655b44098718a9d4b173562b452c1b20'],
  teahupooEstimated: ['seafloor-world/grids/teahupoo_xz.estimated.u8', 'c503b91c2892beb8daa15130495c57132bfbfed51da0d4b4302f02b0ab145a4d'],
  nazare: ['seafloor-world/grids/nazare_xz.f32', 'c99d2aded80bbbfc1cf3cb0308e2fed4175079b5576bd11165685fe1708d7dd0'],
};
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const random = s => () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// A grid: d[j * w + i] is the value at (x0 + i * cell, z0 + j * cell), metres above the map's zero.
const grid = (x0, z0, cell, w, h, f) => { const g = { x0, z0, cell, w, h, d: new Float32Array(w * h) }; if (f) for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) g.d[k] = f(x0 + i * cell, z0 + j * cell, k); return g; };
const like = (g, f) => grid(g.x0, g.z0, g.cell, g.w, g.h, f);
function at(g, x, z) { const u = clamp((x - g.x0) / g.cell, 0, g.w - 1), v = clamp((z - g.z0) / g.cell, 0, g.h - 1), i = Math.min(u | 0, g.w - 2), j = Math.min(v | 0, g.h - 2), f = u - i, q = v - j, a = j * g.w + i, b = a + g.w; return mix(mix(g.d[a], g.d[a + 1], f), mix(g.d[b], g.d[b + 1], f), q); }
const near = (g, x, z) => g.d[clamp(Math.round((z - g.z0) / g.cell), 0, g.h - 1) * g.w + clamp(Math.round((x - g.x0) / g.cell), 0, g.w - 1)];
function blur(g, sigma) { // three box passes each way, close to a Gaussian of sigma metres; edges repeat
  const r = Math.max(1, Math.round((Math.sqrt(4 * (sigma / g.cell) ** 2 + 1) - 1) / 2)), d = Float64Array.from(g.d), line = new Float64Array(Math.max(g.w, g.h));
  for (const [n, m, s, t] of [[g.w, g.h, 1, g.w], [g.h, g.w, g.w, 1]]) for (let k = 0; k < m; k++) for (let pass = 0; pass < 3; pass++) {
    const o = k * t, v = i => d[o + clamp(i, 0, n - 1) * s]; let a = 0; for (let i = -r; i <= r; i++) a += v(i);
    for (let i = 0; i < n; i++) { line[i] = a / (2 * r + 1); a += v(i + r + 1) - v(i - r); } for (let i = 0; i < n; i++) d[o + i * s] = line[i];
  }
  return { ...g, d: Float32Array.from(d) };
}
const minus = (a, b) => ({ ...a, d: a.d.map((v, i) => v - b.d[i]) }), rms = (g, sigma) => { const b = blur({ ...g, d: g.d.map(v => v * v) }, sigma); return { ...b, d: b.d.map(v => Math.sqrt(Math.max(0, v))) }; };
function distance(g, inside) { // metres to the nearest cell where inside() holds, by two sweeps
  const d = g.d.map((v, k) => inside(v, k) ? 0 : 1e9), { w, h, cell } = g, D = cell * Math.SQRT2, t = (k, i, j, a, b, s) => { if (i + a >= 0 && i + a < w && j + b >= 0 && j + b < h) d[k] = Math.min(d[k], d[k + b * w + a] + s); };
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { t(k, i, j, -1, 0, cell); t(k, i, j, 0, -1, cell); t(k, i, j, -1, -1, D); t(k, i, j, 1, -1, D); }
  for (let j = h - 1, k = w * h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--, k--) { t(k, i, j, 1, 0, cell); t(k, i, j, 0, 1, cell); t(k, i, j, 1, 1, D); t(k, i, j, -1, 1, D); }
  return { ...g, d };
}
const mean = (g, x0, z0, cell, w, h) => { const r = Math.floor(cell / g.cell / 2 - 0.25); return grid(x0, z0, cell, w, h, (x, z) => { let a = 0, n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const f = (Math.abs(i) === r && cell / g.cell % 2 === 0 ? 0.5 : 1) * (Math.abs(j) === r && cell / g.cell % 2 === 0 ? 0.5 : 1); a += f * near(g, x + i * g.cell, z + j * g.cell); n += f; } return a / n; }); }; // average over one cell
const lost = (fine, g, sigma) => rms(like(fine, (x, z, k) => fine.d[k] - at(g, x, z)), sigma); // rms relief that a coarser copy cannot hold, measured round each spot
const noise = (seed, lo, hi) => { const r = random(seed), w = Array.from({ length: 14 }, () => { const L = lo * (hi / lo) ** r(), a = 6.2832 * r(); return [Math.cos(a) * 6.2832 / L, Math.sin(a) * 6.2832 / L, 6.2832 * r()]; }); return (x, z) => w.reduce((s, q) => s + Math.sin(q[0] * x + q[1] * z + q[2]), 0) / Math.sqrt(7); }; // rms 1
const along = (line, z) => { if (z <= line[0][1]) return line[0][0]; for (let i = 1; i < line.length; i++) if (z <= line[i][1]) return mix(line[i - 1][0], line[i][0], (z - line[i - 1][1]) / (line[i][1] - line[i - 1][1])); return line.at(-1)[0]; };
const toLine = (P, x, z) => { let best = Infinity, side = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], u = P[i][0] - a, v = P[i][1] - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1), d = Math.hypot(x - a - t * u, z - b - t * v); if (d < best) { best = d; side = u * (z - b) - v * (x - a); } } return side < 0 ? -best : best; }; // distance, + to the right of the line's direction (toward +z when it runs toward +x)
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const layer = (name, h, kind, detail, extra = {}) => ({ name, step: 0.05, ...h, kind: like(h, kind), detail: like(h, detail), ...extra });

function mavericks(src) {
  const G = grid(-879.5, -599.5, 1, 1560, 1440), raw = { ...G, d: src('mavericks', Float32Array) }, gap = { ...G, d: Float32Array.from(src('mavericksGap', Uint8Array)) }, m = { ...raw, d: raw.d.slice() };
  // By hand: 7% of this map is a smooth fill between sonar and lidar, in front of and around the rocks. Keep the fill's broad shape and lay relief copied from the surveyed inner reef next to it on top.
  const relief = minus(raw, blur(raw, 18)), known = blur({ ...gap, d: gap.d.map(v => 1 - v) }, 5), edge = distance(gap, v => !v);
  for (let j = 0, k = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, k++) if (gap.d[k]) {
    const x = G.x0 + i, z = G.z0 + j, e = raw.d[k]; let left = 1, r = 0, sum = 0;
    for (let n = 1; n < 8 && left > 0.01; n++) { const X = x - 110 * n, Z = z + 70 * n, q = smooth(0.9, 1, at(known, X, Z)) * left; r += q * at(relief, X, Z); sum += q * q; left -= q; }
    const v = e + r / Math.sqrt(sum || 1) * smooth(0, 14, edge.d[k]) * mix(0.5, 1, smooth(0.3, 3, -e)); m.d[k] = Math.min(v, Math.max(e, -0.7)); // nothing new breaks the surface
  }
  // By hand: the lidar clips Sail Rock at about 5 m. The chart gives 32 ft above high water, so stretch what stands clear of the water at (365, -132).
  const rock = [], seen = new Set(), P = 10.35; let peak = 0, start = 0; for (let z = -146; z < -110; z++) for (let x = 352; x < 380; x++) { const k = (z + 600) * G.w + x + 880; if (m.d[k] > peak) { peak = m.d[k]; start = k; } }
  for (const todo = [start]; todo.length;) { const k = todo.pop(); if (seen.has(k) || m.d[k] < 0.8) continue; seen.add(k); rock.push(k); todo.push(k - 1, k + 1, k - G.w, k + G.w); }
  for (const k of rock) m.d[k] = 0.8 + (m.d[k] - 0.8) * (P - 0.8) / (peak - 0.8);
  const rough = rms(minus(m, blur(m, 5)), 8), raised = new Set(rock);
  const kind = (x, z) => { const k = clamp(Math.round(z - G.z0), 0, G.h - 1) * G.w + clamp(Math.round(x - G.x0), 0, G.w - 1), e = m.d[k], o = raised.has(k) ? HANDMADE : gap.d[k] ? INTERPOLATED : SURVEYED; return (!gap.d[k] && rough.d[k] < 0.09 && e < 3 ? SAND : e < 0.3 && e > -12 ? ALGAE : ROCK) + 4 * o; };
  const main = mean(m, -602, -598, 4, 320, 269), miss = lost(m, main, 8), rocks = grid(296.5, -210.5, 1, 185, 171, (x, z) => near(m, x, z));
  return { place: 'Mavericks', zero: 'mean sea level', cell: '1 m map from 2 m sonar and lidar', x: 90.302, growth: 'algae', tile: { style: 'ledges', grain: 31, seed: 3 }, source: 'usgs',
    layers: [layer('reef', main, kind, (x, z) => Math.min(0.6, at(miss, x, z)), { step: 0.1 }), layer('rocks', rocks, kind, (x, z) => (kind(x, z) & 3) === SAND ? -0.02 : 0.08, { blend: 8 })], check: { fine: m, raw, gap } };
}

// Reads one of the agency's GeoTIFF tiles: 32-bit floats, tiled, deflate, floating-point predictor. Returns height at (longitude, latitude), NaN where there is no data.
function geotiff(bytes) {
  const b = Buffer.from(bytes), size = { 2: 1, 3: 2, 4: 4, 5: 8, 12: 8 }, tag = {}; if (b.toString('latin1', 0, 4) !== 'II*\0') throw new Error('not a little-endian TIFF');
  for (let p = b.readUInt32LE(4), n = b.readUInt16LE(p), k = 0; k < n; k++) { const e = p + 2 + 12 * k, t = b.readUInt16LE(e + 2), c = b.readUInt32LE(e + 4), a = c * size[t] > 4 ? b.readUInt32LE(e + 8) : e + 8; tag[b.readUInt16LE(e)] = Array.from({ length: c }, (_, i) => t === 3 ? b.readUInt16LE(a + 2 * i) : t === 4 ? b.readUInt32LE(a + 4 * i) : t === 12 ? b.readDoubleLE(a + 8 * i) : b[a + i]); }
  const [w] = tag[256], [h] = tag[257], [W] = tag[322], [H] = tag[323], across = Math.ceil(w / W), d = new Float32Array(w * h), [dx, dy] = tag[33550], [, , , lon, lat] = tag[33922]; if (tag[258][0] !== 32 || tag[259][0] !== 8 || tag[317][0] !== 3) throw new Error('unexpected TIFF layout');
  tag[324].forEach((o, n) => { const q = inflateSync(b.subarray(o, o + tag[325][n])), X = n % across * W, Y = Math.floor(n / across) * H, v = Buffer.alloc(4);
    for (let j = 0; j < H && Y + j < h; j++) { const r = j * W * 4; for (let i = 1; i < W * 4; i++) q[r + i] += q[r + i - 1]; for (let i = 0; i < W && X + i < w; i++) { for (let k = 0; k < 4; k++) v[k] = q[r + k * W + i]; const e = v.readFloatBE(0); d[(Y + j) * w + X + i] = e < -1e30 ? NaN : e; } } });
  return (x, y) => { const u = (x - lon) / dx - 0.5, v = (lat - y) / dy - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * w + i; return i < 0 || j < 0 || i > w - 2 || j > h - 2 ? NaN : mix(mix(d[k], d[k + 1], f), mix(d[k + w], d[k + w + 1], f), g); };
}
function lonLat(E, N, lon0) { // from UTM metres north of the equator (GRS80), good to millimetres
  const a = 6378137, e = 0.00669438002290, q = e / (1 - e), r = (1 - Math.sqrt(1 - e)) / (1 + Math.sqrt(1 - e)), m = N / 0.9996 / (a * (1 - e / 4 - 3 * e * e / 64 - 5 * e ** 3 / 256));
  const p = m + (3 * r / 2 - 27 * r ** 3 / 32) * Math.sin(2 * m) + (21 * r * r / 16 - 55 * r ** 4 / 32) * Math.sin(4 * m) + 151 * r ** 3 / 96 * Math.sin(6 * m), s = 1 - e * Math.sin(p) ** 2, n = a / Math.sqrt(s), T = Math.tan(p) ** 2, C = q * Math.cos(p) ** 2, D = (E - 500000) / (n * 0.9996);
  return [lon0 + (D - (1 + 2 * T + C) * D ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * q + 24 * T * T) * D ** 5 / 120) / Math.cos(p) * 180 / Math.PI, (p - n * Math.tan(p) * s / (a * (1 - e)) * (D * D / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * q) * D ** 4 / 24)) * 180 / Math.PI];
}
function pipeline(src) {
  const G = grid(-1079.5, -559.5, 1, 1300, 1200), raw = { ...G, d: src('pipeline', Float32Array) }, m = { ...raw, d: raw.d.slice() }, hole = new Uint8Array(m.d.length);
  // The prepared grid was cut from a window that ended too early, so its shoreward-left corner is empty. The survey does cover it: read it from the original tiles.
  const tiles = [1, 2, 3, 4].map(n => geotiff(src('pipelineTile' + n, Uint8Array))), B = 129 * Math.PI / 180, c = Math.cos(B), s = Math.sin(B); // +x bears 129 on the UTM grid; x below is from true north
  for (let j = 0, k = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, k++) if (Number.isNaN(raw.d[k]) && G.x0 + i > -500) { const x = G.x0 + i, z = G.z0 + j, [lon, lat] = lonLat(597930 + s * x + c * z, 2396045 + c * x - s * z, -159); for (const t of tiles) { const e = t(lon, lat); if (!Number.isNaN(e)) { raw.d[k] = m.d[k] = e; break; } } }
  // Beyond the tiles, which is outside the shipped map: mirror each column along the shore, only so that the filters below have something to read.
  for (let i = 0; i < G.w; i++) { let j = 0; while (Number.isNaN(raw.d[j * G.w + i])) j++; if (!j) continue; j += 2; for (let q = 0; q < j; q++) { m.d[q * G.w + i] = raw.d[(2 * j - q) * G.w + i]; hole[q * G.w + i] = 1; } }
  if (m.d.some(Number.isNaN)) throw new Error('pipeline: hole left');
  const wide = blur(m, 14), rough = rms(minus(m, blur(m, 4)), 7);
  const kind = (x, z) => { const k = clamp(Math.round(z - G.z0), 0, G.h - 1) * G.w + clamp(Math.round(x - G.x0), 0, G.w - 1), e = m.d[k], sand = e > -0.4 || (e > -1.3 && x > 60) || e < wide.d[k] - 0.55 || (rough.d[k] < 0.045 && e < -9) || (x > 40 && rough.d[k] < 0.05); return (sand ? SAND : ALGAE) + 4 * (hole[k] ? ESTIMATED : SURVEYED); };
  const main = mean(m, -481.5, -381.5, 3, 232, 278), miss = lost(m, main, 7);
  return { place: 'Pipeline', zero: 'mean sea level', cell: '1 m lidar', x: 129.35, growth: 'algae', tile: { style: 'pits', grain: 0, seed: 5 }, source: 'usace',
    layers: [layer('reef', main, kind, (x, z) => kind(x, z) === SAND && x > 60 ? 0.02 : Math.min(0.3, at(miss, x, z)))], check: { fine: m, raw } };
}

function teahupoo(src) {
  const G = grid(-1000, -1000, 10, 201, 201), raw = { ...G, d: src('teahupoo', Float32Array) }, est = src('teahupooEstimated', Uint8Array), rim = distance(raw, v => v < -3), wob = noise(21, 45, 120), hand = new Uint8Array(raw.d.length);
  // By hand: the survey leaves the platform at sea level, and other sources say anything from dry to 3 m. Use 0.3-1 m of water at the rim and 1-2 m inside; deepen() below then lowers the outer part. Land is left alone; the map's 2.7 m islet near (250, -200) goes, because satellite pictures show none.
  const m = like(raw, (x, z, k) => { const e = raw.d[k], deep = mix(0.65, 1.5, smooth(15, 170, rim.d[k])) + 0.22 * clamp(wob(x, z), -1.5, 1.5), v = Math.min(e, mix(-deep, e, x > 500 ? smooth(0.8, 1.5, e) : 0)); hand[k] = v < e - 0.02; return v; });
  const steep = (x, z) => Math.hypot(at(m, x + 15, z) - at(m, x - 15, z), at(m, x, z + 15) - at(m, x, z - 15)) / 30;
  const kind = (x, z) => { const i = clamp(Math.round(x / 10) + 100, 0, 200), j = clamp(Math.round(z / 10) + 100, 0, 200), k = j * 201 + i, e = m.d[k], pass = z < -150 && e < -14 && steep(x, z) < 0.22; return (e > 0.3 || pass || (x > 450 && e < -4) ? SAND : CORAL) + 4 * (est[k] ? ESTIMATED : hand[k] ? HANDMADE : SURVEYED); };
  // By hand: ridges and grooves from the rim down to about 15 m, taken from general reef descriptions. No survey here resolves them.
  const detail = (x, z) => { const e = at(m, x, z); if ((kind(x, z) & 3) === SAND) return -0.04; return e > -2.2 ? -0.12 : e > -15 ? mix(0.42, 0.3, smooth(-4, -14, e)) : mix(0.3, -0.5, smooth(-15, -40, e)); }; // minus: low lumps instead of grooves
  const box = [-700, -700, 10, 171, 151]; return { place: "Teahupo'o", zero: 'mean sea level', cell: '21 m survey grid', x: 35, growth: 'coral', tile: { style: 'grooves', grain: 0, seed: 7 }, source: 'shom',
    layers: [deepen(layer('reef', grid(...box, (x, z) => at(m, x, z)), kind, detail, { step: 0.1 }))], check: { fine: m, raw } };
}
// By hand: the outer 130 m of the platform, 2.9 m deep at the rim and shoaling to 1.3 m. Sources say anything from dry to 3 m; this is the deep end of that. With 0.3-1 m the trough of a breaking wave, 1.5 to 3 m below still water, laid 50 m of reef dry
// in front of the lip, which films of the place do not show: there is always dark water. Only deepens, and leaves land and what is deeper alone, so it can be laid on a map that has it already.
// Up the reef from the peak, z 8 to 175, up to 1.3 m more, but nowhere deeper than those 3 m: there the trough runs over the plate before the wave breaks and is at its deepest, 3.6 m below still water. In the biggest waves some reef still falls dry there for a few seconds.
const DEEPEST = 3;
export function deepen(l) {
  const more = i => { const x = l.x0 + i % l.w * l.cell, z = l.z0 + Math.floor(i / l.w) * l.cell; return 1.3 * smooth(8, 32, z) * (1 - smooth(135, 175, z)) * (1 - smooth(50, 100, x)); }, rim = distance(l, v => v < -DEEPEST - 0.05); // what this deepens itself never counts as the rim, or a second run would dig on
  for (let i = 0; i < l.d.length; i++) { const x = l.x0 + i % l.w * l.cell, far = rim.d[i], e = l.d[i]; if (e > -0.15 || far > 150) continue; const on = (1 - smooth(130, 150, far)) * (1 - smooth(420, 500, x)); l.d[i] = Math.min(e, -on * Math.min(DEEPEST, mix(2.9, 1.3, Math.min(1, far / 130)) + more(i))); } return l;
}

// Nazaré, map coordinates. Read off the 2 m shaded relief (positions good to about 5 m): water's edge, the headland, the stack below the fort, and the foot of the cliff with its boulders.
const EDGE = [[639, -936], [660, -532], [690, -334], [769, -144], [851, 208], [868, 262]], HEAD = [[833, 333], [863, 277], [904, 219], [938, 156], [958, 108], [935, 71], [965, 41], [1022, -15], [1032, -99], [1300, -99], [1300, 300], [1129, 277], [1064, 256], [959, 297], [865, 342]];
const STACK = [812, 368, 22, 20], LEME = [817, 327, 7, 8], FOOT = [[838, 318], [863, 268], [902, 212], [934, 156]];
// Where the shelf drops into the canyon, read off the survey map from open sea to the headland. The survey blurs a cliff of about 60 degrees over 20 m into 200-300 m.
const RIM = [[-1100, 1205], [-600, 1165], [-450, 1075], [-300, 1000], [-200, 935], [0, 830], [100, 770], [200, 690], [300, 650], [400, 575], [450, 480], [520, 410], [600, 372], [700, 385], [790, 490], [900, 530], [1150, 530]];
function nazare(src) {
  const raw = { ...grid(-2000, -2000, 20, 201, 201), d: src('nazare', Float32Array) }, soft = blur(raw, 26), r = random(11), wob = noise(5, 90, 260);
  const stones = Array.from({ length: 20 }, () => { const t = r() * 3, i = t | 0, f = t - i, out = 4 + 11 * r(), R = 2.5 + 7 * r() ** 1.6; return [mix(FOOT[i][0], FOOT[i + 1][0], f) - out * 0.89, mix(FOOT[i][1], FOOT[i + 1][1], f) - out * 0.45, R, R * (0.4 + 0.35 * r()), 6 * r()]; });
  const lump = (x, z, [X, Z, R, H, turn = 1], k) => { const a = Math.atan2(z - Z, x - X), d = Math.hypot(x - X, z - Z) / R / (1 + 0.16 * Math.sin(2 * a + turn) + 0.12 * Math.sin(3 * a + 2.3 * turn) + 0.07 * Math.sin(7 * a + turn)); return H * (1 - smooth(k, 1.2, d)) * (1 - 0.25 * d * d) * (1 + 0.2 * Math.sin(a + turn) * Math.min(1, d)); }; // height added to the ground: a leaning, uneven block with a rounded top
  const blocks = [[STACK, 0.6], [LEME, 0.35], ...stones.map(q => [q, 0.2])], edge = z => along(EDGE, z), height = (x, z, rocks) => {
    let e = at(soft, x, z); const d = edge(z) - x, land = toLine(HEAD.concat([HEAD[0]]), x, z), inside = within(HEAD, x, z), off = Math.abs(land), calm = 1 - smooth(20, 260, z);
    { // beach and bar, by hand; fades out toward the headland
      const b = e, f = 1 - smooth(200, 265, z);
      if (d > 0 && d < 260) { e = mix(Math.min(Math.max(e, -0.12 * d), -0.028 * d), e, smooth(130, 260, d)); const s = d + 7 * wob(x * 0.2, z); e += calm * (1.0 * Math.exp(-(((s - 90) / 24) ** 2)) - 0.7 * Math.exp(-(((s - 42) / 17) ** 2))); }
      if (d <= 0) { const face = Math.min(5, -0.12 * d); e = Math.max(face, Math.min(e, face + 0.35 * Math.max(0, -d - 40))); } // steep beach face, slope 0.12
      e = mix(b, e, f);
    }
    if (!inside) e = mix(e, Math.min(e, -1 - 0.035 * off), smooth(200, 265, z) * smooth(500, 700, x)); // the survey smears the headland into the sea
    const s = toLine(RIM, x, z); if (s > 0) e -= 32 * smooth(0, 20, s) * (1 - smooth(50, 260, s)) * smooth(-6, -14, e); // canyon edge, by hand
    if (inside) e = Math.max(Math.min(e, 28), Math.min(1.9 * off, 26 + 0.12 * off + 1.5 * wob(x * 6, z * 6))); // cliff, height by hand
    if (rocks && !inside) { let up = 0; for (const [q, k] of blocks) up = Math.max(up, lump(x, z, q, k)); e += up * (1 + 0.04 * wob(x * 9, z * 9)); }
    return e;
  };
  const steep = (x, z) => Math.hypot(at(soft, x + 10, z) - at(soft, x - 10, z), at(soft, x, z + 10) - at(soft, x, z - 10)) / 20;
  const kind = rocks => (x, z) => { const e = height(x, z, rocks), b = height(x, z, false), s = toLine(RIM, x, z), h = Math.abs(e - at(soft, x, z)) > 0.2 || Math.abs(e - at(raw, x, z)) > 0.75; return (within(HEAD, x, z) || (rocks && Math.abs(toLine(HEAD, x, z)) < 5) || (rocks && e > b + 0.3) || (s > -5 && s < 60 && x < 760) || (s >= 60 && steep(x, z) > 0.35) ? ROCK : SAND) + 4 * (h ? HANDMADE : SURVEYED); };
  const detail = rocks => (x, z) => (kind(rocks)(x, z) & 3) === ROCK ? (rocks ? -0.18 : -0.3) : 0.04;
  const main = grid(-1000, -1000, 10, 211, 221, (x, z) => height(x, z, false)), rocks = grid(772, 100, 3, 76, 106, (x, z) => height(x, z, true));
  return { place: 'Praia do Norte, Nazaré', zero: 'lowest tide', cell: 'about 90 x 116 m survey grid', x: 100, growth: 'algae', tile: { style: 'ripples', grain: 90, seed: 9 }, source: 'emodnet',
    layers: [layer('shelf', main, kind(false), detail(false), { step: 0.1 }), layer('rocks', rocks, kind(true), detail(true), { blend: 9 })], check: { fine: { d: null }, raw } };
}

const SOURCES = {
  usgs: { credit: 'USGS CoNED topobathymetric model, Central Coast of California, 1 m (NOAA Digital Coast 8657); sonar by Fugro Pelagos and CSUMB', licence: 'US Government data, tagged NLPL by NOAA', url: 'https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/CA_Central_CoNED_DEM_2017_8657/index.html' },
  usace: { credit: 'US Army Corps of Engineers (USACE), JALBTCX: 2013 NCMP topobathy lidar, Oahu, 1 m (NOAA Digital Coast 9365)', licence: 'US Government data, tagged NLPL by NOAA', url: 'https://www.fisheries.noaa.gov/inport/item/65476' },
  shom: { credit: 'Shom, 2023. MNT topo-bathymétrique côtier de Tahiti (Projet Météo-France)', licence: 'Licence Ouverte / Open Licence 2.0', url: 'http://dx.doi.org/10.17183/MNT_COTIER_TAHITI_METEO-FRANCE_20m_WGS84' },
  emodnet: { credit: 'EMODnet Bathymetry Consortium (2024): EMODnet Digital Bathymetry (DTM)', licence: 'CC BY 4.0', url: 'https://doi.org/10.12770/cf51df64-56f9-4a99-b1aa-36b8d7b743a1' },
  dgt: { credit: 'Direção-Geral do Território, shaded relief of the 2 m terrain model, coastal zones 2011 (positions of beach, stack and boulders only)', licence: 'CC BY', url: 'https://geo2.dgterritorio.gov.pt/wms/sombreadoMDT2M-2011-litoral' },
};
export function pack(l) { // see decodeFloor() for the layout
  const { w, h, step } = l, n = w * h, q = Int32Array.from(l.d, v => Math.round(v / step)), out = Buffer.alloc(3 * n);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) { const d = q[i] - (k ? q[i - 1] : 0) - (j ? q[i - w] : 0) + (k && j ? q[i - w - 1] : 0), z = (d << 1) ^ (d >> 31); if (z > 65535) throw new Error('step too tall'); out[i] = z >> 8; out[n + i] = z & 255; out[2 * n + i] = l.kind.d[i]; }
  const rw = Math.ceil((w - 1) / COARSE) + 1, rh = Math.ceil((h - 1) / COARSE) + 1, r = Buffer.alloc(rw * rh); for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) r[j * rw + i] = 128 + Math.round(l.detail.d[Math.min(h - 1, j * COARSE) * w + Math.min(w - 1, i * COARSE)] / DETAIL);
  return Buffer.concat([out, r]);
}
export function build(folder) {
  const src = (k, T) => { const b = readFileSync(join(folder, FILES[k][0])), h = createHash('sha256').update(b).digest('hex'); if (h !== FILES[k][1]) throw new Error(`${FILES[k][0]}: hash ${h}, expected ${FILES[k][1]}`); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const made = { teahupoo: teahupoo(src), pipeline: pipeline(src), mavericks: mavericks(src), nazare: nazare(src) }, parts = [], breaks = {};
  for (const [k, { layers, check, ...def }] of Object.entries(made)) breaks[k] = { ...def, layers: layers.map(l => { const b = pack(l); parts.push(b); console.log(k.padEnd(10), l.name.padEnd(6), `${l.w} x ${l.h} at ${l.cell} m`.padEnd(20), (gzipSync(b, { level: 9 }).length / 1000).toFixed(1), 'kB'); return { name: l.name, x0: l.x0, z0: l.z0, cell: l.cell, w: l.w, h: l.h, step: l.step, ...(l.blend && { blend: l.blend }) }; }) };
  const bin = Buffer.concat(parts); return { made, bin, info: { version: 1, detail: DETAIL, coarse: COARSE, warning: 'Not for navigation.', inputs: Object.fromEntries(Object.values(FILES)), sources: SOURCES, breaks } };
}
export const readFloor = () => { const read = n => { const b = gunzipSync(readFileSync(new URL(n + '.bin.gz', DATA))); return [JSON.parse(readFileSync(new URL(n + '.json', DATA))), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)]; }, d = decodeFloor(...read('floor')); for (const k of OWN) addFloor(d, ...read('floor-' + k)); return d; }; // with the places that have a file of their own (tools/steamer.py)

// Where the crest stands when the lip starts to throw (te = 0), every step metres along the reef, for an average wave.
export function peelLine(field, step = 25) {
  const w = field.wave(0), b = field.def, out = [];
  for (let q = 0; q <= b.reach; q += step) { const z = b.dir * q; let t = w.T; for (let i = 0; i < 6; i++) t -= field.clock(w, z, t).tau * w.tu; out.push([field.crestX(w, z, t), z]); }
  return out;
}
async function peel() {
  const { field, KEYS } = await import('../tests/helpers.mjs'), data = readFloor();
  for (const key of KEYS) { const f = field(key, { sets: 0 }), s = new SeaFloor(data, key), P = peelLine(f, 25), row = (n, g) => console.log(' ', n.padEnd(18), P.map(p => String(g(...p)).padStart(5)).join(''));
    console.log(`${key}  at ${FLOORS[key].at}  turn ${FLOORS[key].turn}  tide ${FLOORS[key].tide}  wave scale ${f.L.toFixed(1)} m`);
    row('z', (x, z) => z); row('x', x => x.toFixed(0)); row('depth', (x, z) => s.depth(x, z).toFixed(1)); for (const d of [25, 50, 100]) row(`depth ${d} m inside`, (x, z) => s.depth(x + d, z).toFixed(1)); row('bottom', (x, z) => ['sand', 'rock', 'alg', 'cor'][s.material(x, z)]); }
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  if (process.argv[2] === '--peel') await peel();
  else if (process.argv[2] === '--deepen') { // the last step of teahupoo() on the map as it is, for those who do not have the surveys
    const info = JSON.parse(readFileSync(new URL('floor.json', DATA))), bin = gunzipSync(readFileSync(new URL('floor.bin.gz', DATA))), g = readFloor().breaks.teahupoo.layers[0], n = g.w * g.h, l = { ...g, d: Float32Array.from({ length: n }, (_, i) => g.data[i * 4]), kind: { d: g.kind }, detail: { d: new Float32Array(n) } };
    if (Object.keys(info.breaks)[0] !== 'teahupoo') throw new Error('not the first map'); pack(deepen(l)).copy(bin, 0, 0, 3 * n); const z = gzipSync(bin, { level: 9 }); writeFileSync(new URL('floor.bin.gz', DATA), z); console.log(`data/floor.bin.gz ${(z.length / 1000).toFixed(1)} kB`); }
  else if (!process.argv[2] || !existsSync(process.argv[2])) { console.error('usage: node tools/floor.mjs SOURCES | --peel | --deepen'); process.exit(1); }
  else { const { bin, info } = build(process.argv[2]), z = gzipSync(bin, { level: 9 }); writeFileSync(new URL('floor.bin.gz', DATA), z); writeFileSync(new URL('floor.json', DATA), JSON.stringify(info, null, 1) + '\n'); console.log(`data/floor.bin.gz ${(z.length / 1000).toFixed(1)} kB`); }
}
