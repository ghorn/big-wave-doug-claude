// node tools/floor-rincon.mjs GRID     builds data/floor-rincon.bin.gz and .json
// GRID.json { e0, n0, cell, w, h, zero, note } and GRID.f32: heights in metres, rows from north to south, centre of the first cell at e0, n0 (UTM zone 11 N, metres). GRID.u8, if there: 1 where the bed was measured, 0 where the survey was filled in.
// zero: how far mean sea level stands above the heights' own zero. The map's axes: +x shoreward along BEARING, +z to the right of it, both from ORIGIN.
import { readFileSync, writeFileSync, existsSync } from 'fs'; import { gzipSync } from 'zlib'; import { pack } from './floor.mjs';
export const BEARING = 27, ORIGIN = [272231.8, 3806239.9], TURN = -1.4; // TURN: how far grid north of the zone stands from true north here, degrees
const DATA = new URL('../data/', import.meta.url), ROCK = 1, SAND = 0, clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function mapped(path) {
  const m = JSON.parse(readFileSync(path + '.json')), raw = readFileSync(path + '.f32'), d = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), known = existsSync(path + '.u8') ? readFileSync(path + '.u8') : null, a = (BEARING - TURN) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
  const spot = (x, z) => { const e = ORIGIN[0] + x * s + z * c, n = ORIGIN[1] + x * c - z * s; return [clamp((e - m.e0) / m.cell, 0, m.w - 1.001), clamp((m.n0 - n) / m.cell, 0, m.h - 1.001)]; };
  const height = (x, z) => { const [u, v] = spot(x, z), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * m.w + i; return (d[k] * (1 - f) + d[k + 1] * f) * (1 - g) + (d[k + m.w] * (1 - f) + d[k + m.w + 1] * f) * g - m.zero; };
  return { height, known: (x, z) => { if (!known) return true; const [u, v] = spot(x, z); return !!known[Math.round(v) * m.w + Math.round(u)]; }, m };
}
export function layerOf(M, name, x0, z0, x1, z1, cell, step, extra = {}) {
  const w = Math.round((x1 - x0) / cell) + 1, h = Math.round((z1 - z0) / cell) + 1, l = { name, x0, z0, cell, w, h, step, d: new Float32Array(w * h), kind: { d: new Uint8Array(w * h) }, detail: { d: new Float32Array(w * h) }, ...extra }, n = Math.max(1, Math.round(cell / M.m.cell)), r = (n - 1) / 2;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    const x = x0 + i * cell, z = z0 + j * cell; let a = 0, b = 0; for (let p = 0; p < n; p++) for (let q = 0; q < n; q++) { const v = M.height(x + (p - r) * cell / n, z + (q - r) * cell / n); a += v; b += v * v; }
    const y = l.d[k] = a / (n * n), lost = Math.sqrt(Math.max(0, b / (n * n) - y * y)), e = cell, steep = Math.hypot(M.height(x + e, z) - M.height(x - e, z), M.height(x, z + e) - M.height(x, z - e)) / (2 * e);
    // By hand: no public map says stone or sand here. Cobble lies on the point's own bank, down to 4 m; deeper, and where the cove is flat, sand with stones showing.
    const stone = smooth(-5, -3, y) * smooth(5, 2.5, y) * smooth(0.008, 0.02, steep) > 0.5;
    l.kind.d[k] = (stone ? ROCK : SAND) + 4 * (M.known(x, z) ? 0 : 1); l.detail.d[k] = clamp((stone ? 0.10 : 0.03) + 0.5 * lost, 0, 0.35) * smooth(6, 3, y);
  }
  return l;
}
const TILE = { style: 'pits', grain: 60, seed: 21 };
export const BOX = { base: [-460, -480, 540, 700], fine: [-150, -200, 330, 340] };
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const M = mapped(process.argv[2]), L = [layerOf(M, 'point', ...BOX.base, 4, 0.1), layerOf(M, 'cobble', ...BOX.fine, 2, 0.05, { blend: 10 })], bin = gzipSync(Buffer.concat(L.map(pack)), { level: 9 });
  const info = { version: 1, detail: 0.02, coarse: 4, warning: 'Not for navigation.', sources: { usgs: { credit: 'USGS CoNED topobathymetric model, Southern California, 1 m (NOAA Digital Coast 8658)', licence: 'US Government data, tagged NLPL by NOAA', url: 'https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/CA_Southern_CoNED_DEM_2016_8658/index.html' } },
    breaks: { rincon: { place: 'Rincon Point, between Santa Barbara and Ventura', zero: 'mean sea level', cell: M.m.note || '', x: BEARING, growth: 'algae', tile: TILE, source: 'usgs', layers: L.map(({ d, kind, detail, ...l }) => l) } } };
  writeFileSync(new URL('floor-rincon.bin.gz', DATA), bin); writeFileSync(new URL('floor-rincon.json', DATA), JSON.stringify(info, null, 1) + '\n'); console.log('data/floor-rincon.bin.gz', (bin.length / 1000).toFixed(1), 'kB');
}
