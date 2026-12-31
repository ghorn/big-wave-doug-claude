// The drawn ground: beach, cliffs, rocks and the reef's edge as real geometry from the seafloor map, plus the few buildings that stand on them.
// What lies under water is drawn by the water itself (WATER_FS in src/shaders.js); this mesh starts a little below the waterline, so rocks bare as the water drops.
import { shadedVS } from './clouds.glsl.js'; import { cover } from './floor.js'; import { finish } from './steps.js'; import { FLOOR_GLSL } from './floor.glsl.js'; import { TONE, NOISE, SKY_FN } from './shaders.js'; import { HAZE } from './haze.js'; import { HEX_GLSL, MEAN } from './hex.js';
import type { Layer, SeaFloor } from './floor.js';
export interface Block { start: number; n: number; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
// The outer lines of the drawn ground: their box, the points of each side in map metres, and the same points as drawn, by 'X,Z'
export interface Edge { rect: number[]; sides: number[][][]; world: Map<string, number[]> }
// Simple bodies: where x and z are, then heights and sizes, and the colour
type Box = [y0: number, y1: number, sx: number, sz: number, lean: number, colour: number[]];
type Tube = [y0: number, y1: number, r0: number, r1: number, colour: number[], sides?: number];
type Ball = [y: number, r: number, colour: number[]];
// from one point to another
type Rail = [y: number, x1: number, z1: number, y1: number, r: number, colour: number[]];
export type Shape = ['box', number, number, ...Box] | ['tube', number, number, ...Tube] | ['ball', number, number, ...Ball] | ['rail', number, number, ...Rail] | ['strip', number, number, number[], number[], number[], number[], number[]];
export type HeightAt = (x: number, z: number) => number;
// Lines of the mesh along x and z in the map's own axes, as [from, to, step]: fine where the shore is. They stop at the map's edge, where src/coast.js takes over, point for point.
// wet: height the swash keeps dark, metres. green: plants grow shoreward of map x = green[0] and above green[1] metres. Both assumed, not surveyed.
// beds: a cliff of level beds: their mean thickness, the height where soil lies on the rock, how far hard beds stand out, how high the sea has undercut the foot; metres, estimated from descriptions. Drawn only: the shape one can touch stays the survey's.
// dry: takes the place of FIT.dry, for a place with much rough ground of which only the cliff is ever near.
export const GROUNDS: Record<string, { x: number[][]; z: number[][]; wet: number; green: number[]; beds?: number[]; dry?: number }> = {
  teahupoo: { x: [[-80, 200, 4], [210, 690, 10], [700, 1000, 10]], z: [[-700, -310, 10], [-300, 100, 4], [110, 800, 10]], wet: 0.6, green: [-1e4, 1.3] },
  pipeline: { x: [[20, 211, 3.5]], z: [[-380, 449, 5]], wet: 1.3, green: [204, 4.5] },
  mavericks: { x: [[177, 307, 6], [309, 487, 1.5], [491, 673, 5]], z: [[-598, -395, 6], [-389, -211, 9], [-205, -41, 1.5], [-35, 235, 9]], wet: 2.2, green: [-1e4, 17] },
  jaws: { x: [[-60, 140, 8], [148, 404, 3], [412, 640, 6]], z: [[-440, -148, 6], [-142, 398, 3], [404, 580, 6]], wet: 3, green: [-1e4, 9], dry: 0.1 },
  waimea: { x: [[88, 172, 6], [176, 560, 3], [566, 644, 6]], z: [[-560, -176, 8], [-170, 40, 3], [46, 316, 9], [320, 716, 4]], wet: 3, green: [-1e4, 6], dry: 0.2 },
  wedge: { x: [[-620, -26, 6], [-20, 60, 4], [68, 390, 8]], z: [[-712, -140, 11], [-132, 28, 8], [32, 330, 4], [336, 628, 8]], wet: 1.6, green: [130, 4], dry: 0.12 },
  sunset: { x: [[236, 804, 4], [812, 876, 8]], z: [[-560, -256, 8], [-248, 408, 4], [416, 720, 8]], wet: 1.2, green: [-1e4, 3.8], dry: 0.09 },
  rincon: { x: [[-60, -20, 8], [-12, 260, 4], [268, 540, 8]], z: [[-480, -248, 8], [-240, 232, 4], [240, 696, 8]], wet: 1.1, green: [-1e4, 2.6], dry: 0.09 },
  steamer: { x: [[-60, 64, 4], [66, 430, 2], [434, 680, 4]], z: [[-400, -204, 4], [-200, 248, 2], [252, 592, 5]], wet: 1.1, green: [-1e4, 5], beds: [0.55, 7.6, 0.3, 1.5] },
  nazare: { x: [[570, 765, 7], [771, 1000, 3], [1010, 1100, 10]], z: [[-1000, 90, 10], [99, 420, 3]], wet: 3, green: [-1e4, 9], dry: 0.06, beds: [1.5, 99, 0.3, 1.2] },
};
const LOW = -2.6, BLOCK = 32; // ground lower than LOW stays under water at all times. BLOCK: lines in each piece that is drawn or left out as one, a power of two
// How far the drawn ground may be from the full grid at a point it leaves out: metres where dry, more for each metre under still water, where a trough bares it for a moment; and its slope and its shares of sand and growth, as numbers.
export const FIT = { dry: 0.04, wet: 0.3, looks: 0.15 };
export const lines = (l: number[][]) => { const o: number[] = []; for (const [a, b, s] of l) for (let v = a; v <= b + 1e-6; v += s) if (!o.length || v > o.at(-1)!) o.push(v); return o; };
// Shares of sand and growth at a point, smoothed as the GPU smooths them.
function share(l: Layer, m: number, X: number, Z: number, s: Float32Array, k: number) { // adds m times one layer's
  const u = Math.max(0, Math.min(l.w - 1, (X - l.x0) / l.cell)), v = Math.max(0, Math.min(l.h - 1, (Z - l.z0) / l.cell)), i = Math.min(u | 0, l.w - 2), j = Math.min(v | 0, l.h - 2), f = u - i, g = v - j, D = l.data, a = (j * l.w + i) * 4, b = a + l.w * 4;
  for (let c = 2; c < 4; c++) s[k + c] += m * ((D[a + c] * (1 - f) + D[a + 4 + c] * f) * (1 - g) + (D[b + c] * (1 - f) + D[b + 4 + c] * f) * g);
}
function shares(F: SeaFloor, x: number, z: number, s: Float32Array, k: number) { const X = F.mapX(x, z), Z = F.mapZ(x, z), m = F.fine ? cover(F.fine, X, Z) : 0; if (m < 1) share(F.base, 1 - m, X, Z, s, k); if (m > 0) share(F.fine!, m, X, Z, s, k); }
// v: x, height, z of each corner. s: slope along x and z, share of sand, share of growth. All worked out here, so that drawing reads no texture for the shape.
// Laid out along the map's axes and turned into the wave's. edge: the outer lines, for the far land to join on to, in map metres and as drawn.
export const landMesh = (floor: SeaFloor) => finish(landMeshSteps(floor));
export function* landMeshSteps(floor: SeaFloor) {
  const c = GROUNDS[floor.key], X = lines(c.x), Z = lines(c.z), nx = X.length, nz = Z.length, h = new Float32Array(nx * nz), v = new Float32Array(nx * nz * 3), s = new Float32Array(nx * nz * 4), ix: number[] = [], blocks: Block[] = [], C = floor.c, S = floor.s; let tris = 0;
  for (let j = 0, k = 0; j < nz; j++) { if (!(j & 7)) yield; for (let i = 0; i < nx; i++, k++) { const a = X[i] - floor.ax, b = Z[j] - floor.az, x = C * a + S * b, z = C * b - S * a; h[k] = floor.height(x, z); v[k * 3] = x; v[k * 3 + 1] = h[k]; v[k * 3 + 2] = z; shares(floor, x, z, s, k * 4); } }
  yield; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const a = i ? 1 : 0, b = i < nx - 1 ? 1 : 0, c = j ? 1 : 0, d = j < nz - 1 ? 1 : 0, p = (h[k + b] - h[k - a]) / (X[i + b] - X[i - a]), q = (h[k + d * nx] - h[k - c * nx]) / (Z[j + d] - Z[j - c]); s[k * 4] = C * p + S * q; s[k * 4 + 1] = C * q - S * p; }
  const world = new Map<string, number[]>(), side = (n: number, f: (m: number) => number[]) => Array.from({ length: n }, (_, m) => { const [i, j] = f(m), k = j * nx + i; world.set(X[i] + ',' + Z[j], [v[k * 3], v[k * 3 + 1], v[k * 3 + 2]]); return [X[i], h[k] + floor.tide, Z[j]]; });
  const edge = { rect: [X[0], Z[0], X[nx - 1], Z[nz - 1]], sides: [side(nz, m => [0, m]), side(nz, m => [nx - 1, m]), side(nx, m => [m, 0]), side(nx, m => [m, nz - 1])], world };
  // Right-angled triangles halved until FIT holds, as in src/coast.js; the grid is filled up to whole blocks. The outer lines stay whole for the far land to join.
  const w = Math.ceil((nx - 1) / BLOCK) * BLOCK + 1, t = Math.ceil((nz - 1) / BLOCK) * BLOCK + 1, err = new Float32Array(w * t);
  const flat = (k: number) => Math.abs(h[k] - h[k + nx + 1]) < Math.abs(h[k + 1] - h[k + nx]), mid = new Float32Array(nx * nz); for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; mid[k] = flat(k) ? (h[k] + h[k + nx + 1]) / 2 : (h[k + 1] + h[k + nx]) / 2; } // which diagonal a whole square gets, and the height in its middle
  const miss = (y: number, m: number) => { if (m < LOW) return y < LOW ? 0 : (y - LOW) / 0.1; const deep = Math.min(-y, -m); return Math.abs(y - m) / ((c.dry ?? FIT.dry) + (deep > 0 ? FIT.wet * deep : 0)); };
  const looks = (k: number, d: number) => { const p = (k - d) * 4, q = (k + d) * 4, deep = Math.max(0, -h[k]); let e = 0; for (let n = 0; n < 4; n++) e = Math.max(e, Math.abs(s[k * 4 + n] - (s[p + n] + s[q + n]) / 2)); return h[k] < LOW ? 0 : e / (FIT.looks * (1 + 4 * deep)); };
  // The worst miss at the points and middles under a triangle with its right angle at k, legs of n steps of du and dv.
  // Measured in metres, not in steps: the lines lie closer together in some parts of the grid than in others.
  const P = new Float64Array(2 * BLOCK + 1), Q = new Float64Array(BLOCK + 1), along = (o: Float64Array, k: number, d: number, from: number, to: number) => { const x = d === 1 || d === -1, l = x ? X : Z, at = x ? k % nx : k / nx | 0, g = Math.sign(d); for (let u = from; u <= to; u++) o[u - from] = l[at + g * u] - l[at]; };
  const under = (k: number, du: number, dv: number, n: number, e: number) => { const y = h[k]; along(P, k, du, 0, n); along(Q, k, dv, 0, n); const a = (h[k + n * du] - y) / P[n], b = (h[k + n * dv] - y) / Q[n], c = Math.min(0, du) + Math.min(0, dv); for (let v = 0; v <= n && e <= 1; v++) for (let u = 0, q = k + v * dv; u + v <= n; u++, q += du) { let x = miss(h[q], y + P[u] * a + Q[v] * b); if (x > e) e = x; if (u + v < n && (x = miss(mid[q + c], y + (P[u] + P[u + 1]) / 2 * a + (Q[v] + Q[v + 1]) / 2 * b)) > e) e = x; } return e; };
  // The same for one with its long side along a grid line: right angle at k, dn toward that side, n steps away, du along it.
  const below = (k: number, du: number, dn: number, n: number, e: number) => { const y = h[k], r = h[k + n * (dn + du)]; along(P, k, du, -n, n); along(Q, k, dn, 0, n); const a = (r - h[k + n * (dn - du)]) / (P[2 * n] - P[0]), b = (r - y - P[2 * n] * a) / Q[n], c = Math.min(0, dn); for (let v = 0; v <= n && e <= 1; v++) for (let u = -v, q = k + v * dn - v * du; u <= v; u++, q += du) { const p = P[u + n]; let x = miss(h[q], y + p * a + Q[v] * b); if (x > e) e = x; if (v < n) { const m = y + (Q[v] + Q[v + 1]) / 2 * b; if ((x = miss(mid[q + c], m + (p + P[u + n + 1]) / 2 * a)) > e) e = x; if (u === -v && (x = miss(mid[q + c - du], m + (p + P[u + n - 1]) / 2 * a)) > e) e = x; } } return e; };
  yield; // A square left half whole keeps the diagonal of the pattern. Where that is the wrong one, both corners beside it ask for whole squares.
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, down = !(i + j & 1); if (down === flat(k)) continue; const e = miss(mid[k], down ? (h[k] + h[k + nx + 1]) / 2 : (h[k + 1] + h[k + nx]) / 2), a = j * w + i + (down ? 1 : 0), b = (j + 1) * w + i + (down ? 0 : 1); if (e > err[a]) err[a] = e; if (e > err[b]) err[b] = e; }
  const up = (k: number, i: number, j: number, a: number, b: number) => { let e = err[k]; if (i >= a && j >= b) e = Math.max(e, err[k - b * w - a]); if (i + a < w && j >= b) e = Math.max(e, err[k - b * w + a]); if (i >= a && j + b < t) e = Math.max(e, err[k + b * w - a]); if (i + a < w && j + b < t) e = Math.max(e, err[k + b * w + a]); return e; }; // the points whose triangles would be lost too
  const rim = (i: number, j: number, z: number) => !i || !j || i + z > nx - 1 || j + z > nz - 1;
  for (let z = 1; z < BLOCK; z *= 2) { for (let j = 0; j < t; j += z) { if (!(j & 15)) yield; for (let i = j / z & 1 ? 0 : z; i < w; i += 2 * z) { const g = j * w + i, k = j * nx + i, d = i / z & 1 ? 1 : nx, o = nx + 1 - d; let e = z > 1 ? up(g, i, j, z / 2, z / 2) : err[g]; if (rim(i, j, z)) e = 9e9; if (e <= 1) e = below(k - z * o, d, o, z, below(k + z * o, d, -o, z, Math.max(e, looks(k, z * d)))); err[g] = e; } }
    for (let j = z; j < t; j += 2 * z) { if (!(j - z & 15)) yield; for (let i = z; i < w; i += 2 * z) { const g = j * w + i, k = j * nx + i, down = !(((i - z) / (2 * z) + (j - z) / (2 * z)) & 1), D = down ? 1 : -1; let e = Math.max(up(g, i, j, z, 0), up(g, i, j, 0, z)); if (rim(i, j, z)) e = 9e9; // long side from one corner to the other: down, from the first; the right angles are at the other two
      if (e <= 1) { const a = k - z * nx + D * z, b = k + z * nx - D * z; e = under(a, -D, nx, 2 * z, under(b, D, -nx, 2 * z, Math.max(e, looks(k, z * (nx + D))))); } err[g] = e; } } }
  let b: Block; const pair = new Int32Array(nx * nz).fill(-1), three = (n: number, a: number, c: number, e: number) => { ix[n] = a; ix[n + 1] = c; ix[n + 2] = e; };
  const go = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => { if (Math.min(ax, bx, cx) >= nx - 1 || Math.min(ay, by, cy) >= nz - 1) return; const mx = ax + bx >> 1, my = ay + by >> 1, small = Math.abs(ax - cx) + Math.abs(ay - cy) === 1; if (!small && err[my * w + mx] > 1) { go(cx, cy, ax, ay, mx, my); go(bx, by, cx, cy, mx, my); return; }
    const p = ay * nx + ax, q = by * nx + bx, r = cy * nx + cx, y0 = Math.min(h[p], h[q], h[r]), y1 = Math.max(h[p], h[q], h[r]); if (y1 < LOW) return; const n = ix.length; ix.push(p, q, r); b.y0 = Math.min(b.y0, y0); b.y1 = Math.max(b.y1, y1);
    if (small) { const a = Math.min(ay, by, cy) * nx + Math.min(ax, bx, cx), m = pair[a]; if (m < 0) pair[a] = n; else if (flat(a)) { three(m, a, a + nx + 1, a + 1); three(n, a, a + nx, a + nx + 1); } else { three(m, a, a + nx, a + 1); three(n, a + 1, a + nx, a + nx + 1); } } }; // in a whole square the diagonal follows the flatter pair, or ridges turn into saw teeth
  for (let J = 0; J < nz - 1; J += BLOCK) for (let I = 0; I < nx - 1; I += BLOCK) { if (!I) yield; b = { start: ix.length, n: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }; const X = I + BLOCK, Y = J + BLOCK;
    if ((I + J) / BLOCK & 1) { go(I, Y, X, J, X, Y); go(X, J, I, Y, I, J); } else { go(I, J, X, Y, X, J); go(X, Y, I, J, I, Y); }
    b.n = ix.length - b.start; if (!b.n) continue; for (let n = b.start; n < ix.length; n++) { const x = v[ix[n] * 3], z = v[ix[n] * 3 + 2]; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (z < b.z0) b.z0 = z; if (z > b.z1) b.z1 = z; } b.y0 -= 1; b.y1 += 1; blocks.push(b); tris += b.n / 3; }
  // Only the corners in use and those of the outer lines are kept.
  yield; const to = new Int32Array(nx * nz).fill(-1), index = new Uint32Array(ix.length); let n = 0; for (const k of ix) to[k] = 0; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) if (!to[k] || !i || !j || i === nx - 1 || j === nz - 1) { to[k] = n; for (let c = 0; c < 3; c++) v[n * 3 + c] = v[k * 3 + c]; for (let c = 0; c < 4; c++) s[n * 4 + c] = s[k * 4 + c]; n++; } for (let i = 0; i < ix.length; i++) index[i] = to[ix[i]];
  return { v: v.slice(0, n * 3), s: s.slice(0, n * 4), tide: floor.tide, index, blocks, tris, edge };
}
export function boxSeen(m: ArrayLike<number>, b: Omit<Block, 'start' | 'n'>) { let out = 63; for (let c = 0; c < 8 && out; c++) { const x = c & 1 ? b.x1 : b.x0, y = c & 2 ? b.y1 : b.y0, z = c & 4 ? b.z1 : b.z0, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15]; out &= +(X < -W) | +(X > W) << 1 | +(Y < -W) << 2 | +(Y > W) << 3 | +(W < 0) << 4; } return !out; }

// Buildings. Where they stand is from the map; their sizes are assumed. x and z are in the wave's axes.
// Nazaré: the fort of São Miguel on the tip of the headland, with the red lighthouse on its roof. Pillar Point's station is past the edge of Mavericks' map: src/plants.js.
const CLOTH = [[0.03, 0.04, 0.07], [0.35, 0.33, 0.30], [0.25, 0.05, 0.04], [0.05, 0.10, 0.16], [0.03, 0.03, 0.03], [0.30, 0.22, 0.08]], SKIN = [[0.45, 0.27, 0.18], [0.20, 0.11, 0.07], [0.33, 0.19, 0.12]];
// Somebody who stands and watches from afar: number i of the crowd, h(i, k) his numbers between 0 and 1.
function person(x: number, y: number, z: number, i: number, h: (i: number, k: number) => number): Shape[] { const t = 0.92 + 0.14 * h(i, 4), top = CLOTH[Math.floor(6 * h(i, 5))], legs = CLOTH[Math.floor(3 * h(i, 6))], skin = SKIN[Math.floor(3 * h(i, 7))];
  return [['box', x, z, y - 0.1, y + 0.86 * t, 0.09, 0.15, 0, legs], ['box', x, z, y + 0.84 * t, y + 1.46 * t, 0.12, 0.20, -0.02, top], ['tube', x, z, y + 1.45 * t, y + 1.74 * t, 0.075, 0.09, i % 3 ? skin : top, 8]]; }
// Pipeline and Sunset on a day of waves: people on the high part of the beach in groups, some under parasols, and the lifeguards' tower on its legs. By eye, the same every time.
// from, to: where the dry sand begins is looked for between these x. z0, long: the stretch of beach with people. post: the tower's z.
function onTheBeach(g: HeightAt, { from = 30, to = 400, z0 = -70, long = 300, post = 74 } = {}): Shape[] {
  const out: Shape[] = [], h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, rise = (z: number, y: number) => { let x = from; while (g(x, z) < y && x < to) x++; return x; }, gay = [[0.42, 0.06, 0.04], [0.45, 0.30, 0.05], [0.05, 0.16, 0.30], [0.44, 0.43, 0.40]];
  for (let i = 0; i < 90; i++) { const z = z0 + long * h(i >> 2, 1) + 9 * (h(i, 2) - 0.5), x = rise(z, 2.5) + 2 + 34 * h(i >> 2, 3) ** 1.6 + 8 * h(i, 8); out.push(...person(x, g(x, z), z, i, h)); }
  for (let i = 0; i < 9; i++) { const z = z0 + 10 + (long - 20) * h(i, 31), x = rise(z, 2.5) + 12 + 24 * h(i, 32), y = g(x, z), c = gay[i % 4]; out.push(['tube', x, z, y - 0.2, y + 2.0, 0.025, 0.025, [0.4, 0.4, 0.4]], ['tube', x, z, y + 1.75, y + 2.2, 1.05, 0.05, c]); }
  { const z = post, x = rise(z, 2.5) + 16, y = g(x, z), wood = [0.36, 0.30, 0.17], dark = [0.05, 0.055, 0.06]; for (const a of [-1, 1]) for (const b of [-1, 1]) out.push(['box', x + 1.1 * a, z + 1.1 * b, y - 0.5, y + 2.1, 0.09, 0.09, 0.05, wood]); out.push(['box', x - 0.4, z, y + 2.0, y + 2.2, 2.0, 1.6, 0, wood], ['box', x + 0.2, z, y + 2.2, y + 3.1, 1.2, 1.3, 0, wood], ['box', x + 0.2, z, y + 3.1, y + 4.1, 1.16, 1.26, 0, dark], ['box', x, z, y + 4.1, y + 4.7, 0.5, 0.6, 1.3, [0.40, 0.39, 0.36]]); for (const b of [-1.5, 1.5]) out.push(['rail', x - 2.3, z + b, y + 3.0, x - 1, z + b, y + 3.0, 0.04, wood]); }
  return out;
}
// The Wedge on a day of waves: people on the top of the beach and on the root of the jetty. By eye, the same every time.
function byTheJetty(g: HeightAt): Shape[] {
  const out: Shape[] = [], h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, rise = (z: number, y: number) => { let x = 40; while (g(x, z) < y && x < 160) x++; return x; };
  for (let i = 0; i < 70; i++) { const z = -150 + 225 * h(i >> 2, 1) + 7 * (h(i, 2) - 0.5), x = rise(z, 3) + 2 + 28 * h(i >> 2, 3) ** 1.6 + 6 * h(i, 8); if (Math.abs(z - 34) > 5) out.push(...person(x, g(x, z), z, i, h)); } // nobody in front of the camera that stands there
  return out;
}
// Jaws on a day of big waves: people along the rim of the cliff and the trucks they came in, on the bare ground behind them. The rim is the survey's; who stands where is invented, the same every time.
function onTheCliff(g: HeightAt): Shape[] {
  const out: Shape[] = [], h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, rim = (z: number) => { let x = 660; while ((g(x, z) < 30 || g(x + 4, z) - g(x, z) > 1.2) && x < 860) x++; return x; };
  const back = (z: number) => Math.max(rim(z - 1.5), rim(z), rim(z + 1.5)), paint = [[0.45, 0.45, 0.44], [0.30, 0.31, 0.32], [0.05, 0.05, 0.055], [0.22, 0.03, 0.025], [0.04, 0.08, 0.16], [0.40, 0.37, 0.30]], tyre = [0.02, 0.02, 0.02], glass = [0.03, 0.04, 0.05];
  for (let i = 0; i < 58; i++) { const spot = [4, 77, 142, 162, 182, 203, 225][Math.floor(7 * h(i >> 2, 1))], z = spot + 7 * (h(i, 2) - 0.5) + 6 * (h(i >> 2, 8) - 0.5), x = back(z) + 1 + 4 * h(i, 3) ** 2; out.push(...person(x, g(x, z), z, i, h)); }
  for (let i = 0; i < 15; i++) { const z = 6 + 15.5 * i + 5 * h(i, 11), x = back(z) + 17 + 7 * h(i, 12), y = g(x, z), c = paint[Math.floor(6 * h(i, 13))], up = h(i, 14) < 0.65; // noses to the sea. A box has its sides along the axes, so all are parked straight
    out.push(['box', x, z, y + 0.42, y + 1.0, 2.55, 0.92, 0, c], ['box', x + (up ? -0.45 : 0.35), z, y + 1.0, y + 1.5, up ? 0.85 : 1.65, 0.80, 0.12, glass], ['box', x + (up ? -0.45 : 0.35), z, y + 1.5, y + 1.6, up ? 0.8 : 1.6, 0.78, 0, c]); for (const a of [-1.6, 1.6]) for (const b of [-0.85, 0.85]) out.push(['box', x + a, z + b, y - 0.05, y + 0.68, 0.34, 0.12, 0, tyre]); }
  return out;
}
// Waimea Bay on a big day: people on top of the beach, and others at the rail of the road that climbs round the south side of the bay; the tower of the mission above the road on the point. The road, the beach and the level ground under the tower are the survey's; sizes, colours and who stands where are by eye, the same every time.
function roundTheBay(g: HeightAt): Shape[] {
  const out: Shape[] = [], h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const rim = (z: number) => { let x = 470; while (x < 660 && (g(x, z) < 17 || g(x + 3, z) - g(x, z) > 0.6)) x++; return x; }, back = (z: number) => Math.max(rim(z - 1.5), rim(z), rim(z + 1.5)), top = (z: number) => { let x = 560; while (x < 640 && g(x, z) < 4) x++; return x; };
  for (let i = 0; i < 34; i++) { const z = 60 + 290 * h(i >> 1, 1) + 1.4 * (i & 1), x = top(z) + 1 + 14 * h(i, 3) ** 2; out.push(...person(x, g(x, z), z, i, h)); }
  for (let i = 0; i < 30; i++) { const z = 425 + 90 * h(i >> 2, 21) + 2.4 * (i & 3) + h(i, 2), x = back(z) + 0.8 + 0.9 * h(i, 3); if (Math.abs(z - 497) > 11) out.push(...person(x, g(x, z), z, i + 40, h)); } // nobody in front of the camera that stands there
  { const x = 497, z = -138, y = g(x, z), wall = [0.42, 0.38, 0.30], roof = [0.16, 0.10, 0.075]; out.push(['box', x, z, y - 1, y + 19, 3.4, 3.4, 0, wall], ['box', x, z, y + 19, y + 19.8, 3.8, 3.8, 0, [0.34, 0.31, 0.25]], ['box', x, z, y + 19.8, y + 22.5, 3.0, 3.0, 2.9, roof], ['box', x + 0.5, z - 11, y - 1.5, y + 4.6, 5, 7.5, 0, wall], ['box', x + 0.5, z - 11, y + 4.6, y + 7.4, 5.5, 7.9, 5.2, roof]); }
  return out;
}
// Nazaré on a big day: the fort with a parapet round its roof, a watch turret on each corner toward the sea, the keeper's house and the red lighthouse; people all along the parapet and in groups on the headland beside it. The fort's place is the map's; sizes, openings and who stands where are by eye, the same every time.
function onTheFort(g: HeightAt): Shape[] {
  const X = 902, Z = 284, y = g(X, Z) - 3, top = y + 13, wall = [0.40, 0.34, 0.25], pale = [0.45, 0.40, 0.31], red = [0.42, 0.022, 0.014], dark = [0.03, 0.028, 0.025], h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const out: Shape[] = [['box', X, Z, y - 4, top, 17, 12, 1.2, wall]]; for (const [a, b, u, v] of [[-16.4, 0, 0.6, 12], [16.4, 0, 0.6, 12], [0, -11.4, 15.8, 0.6], [0, 11.4, 15.8, 0.6]]) out.push(['box', X + a, Z + b, top - 0.1, top + 1.05, u, v, 0, wall]);
  for (const b of [-11.6, 11.6]) out.push(['tube', X - 16.6, Z + b, top - 2.2, top - 0.6, 0.4, 1.3, wall, 9], ['tube', X - 16.6, Z + b, top - 0.6, top + 2.1, 1.3, 1.3, wall, 9], ['tube', X - 16.6, Z + b, top + 2.1, top + 3.1, 1.45, 0.15, pale, 9]);
  // dressed stone: a band under the parapet, blocks up each corner, frames round the windows and the door on the town's side. half: how far the leaning wall stands from the middle, for its size at the top
  const stone = [0.50, 0.455, 0.36], half = (r: number, h: number) => r + 1.2 * (top - h) / (top - y + 4); out.push(['box', X, Z, top - 1.5, top - 1.05, 17.32, 12.32, 0, stone]);
  for (let k = 0; k < 9; k++) for (const a of [-1, 1]) for (const b of [-1, 1]) { const h = top - 2.95 - 1.42 * k, u = k & 1 ? 0.5 : 0.95, v = 1.45 - u; out.push(['box', X + a * (half(17.1, h) - u), Z + b * (half(12.1, h) - v), h, h + 1.3, u, v, 0.09, stone]); }
  for (const b of [-8, -2.7, 2.7, 8]) out.push(['box', X + 17.22, Z + b, top - 3.85, top - 2.25, 0.12, 0.72, 0, stone], ['box', X + 17.32, Z + b, top - 3.6, top - 2.5, 0.12, 0.45, 0, dark]); for (const b of [-7, -2.2, 2.6, 7.4]) out.push(['box', X - 17.15, Z + b, top - 3.85, top - 2.25, 0.12, 0.72, 0, stone]); for (const a of [-9, -1, 7]) for (const b of [-1, 1]) out.push(['box', X + a, Z + 12.15 * b, top - 3.85, top - 2.25, 0.72, 0.12, 0, stone]);
  for (const b of [-7, -2.2, 2.6, 7.4]) out.push(['box', X - 17.25, Z + b, top - 3.6, top - 2.5, 0.12, 0.45, 0, dark]); for (const a of [-9, -1, 7]) for (const b of [-1, 1]) out.push(['box', X + a, Z + 12.25 * b, top - 3.6, top - 2.5, 0.45, 0.12, 0, dark]); // narrow windows; the wall leans, so they stand a hand out of it
  out.push(['box', X + 17.8, Z - 2, y + 2.4, y + 6.7, 0.35, 1.75, 0, stone], ['box', X + 17.95, Z - 2, y + 2.4, y + 6.1, 0.35, 1.15, 0, [0.085, 0.045, 0.028]], ['box', X + 8, Z + 3.5, top, top + 3.4, 5.6, 4.2, 0, pale], ['box', X + 8, Z + 3.5, top + 3.4, top + 5.2, 6.0, 4.6, 4.1, [0.27, 0.115, 0.06]]); for (const b of [1.2, 5.8]) out.push(['box', X + 2.38, Z + b, top + 1.1, top + 2.4, 0.05, 0.5, 0, dark]);
  out.push(['box', X - 9, Z, top, top + 3, 2.6, 2.6, 0, pale], ['tube', X - 9, Z, top + 3, top + 8, 1.6, 1.4, red], ['tube', X - 9, Z, top + 8, top + 8.4, 2.2, 2.2, red], ['tube', X - 9, Z, top + 8.4, top + 10.4, 1.05, 1.05, [0.10, 0.12, 0.13]], ['tube', X - 9, Z, top + 10.4, top + 11.6, 1.3, 0.12, red], ['tube', X - 9, Z, top + 11.6, top + 12.6, 0.12, 0.12, red, 5]);
  for (let i = 0; i < 46; i++) { const q = h(i >> 1, 1), side = i % 5 < 3, a = side ? -15.2 : -15 + 27 * q, b = side ? -10 + 20 * q : -10.2; out.push(...person(X + a + (side ? 0.8 * h(i, 3) : 0.7 * (i & 1)), top, Z + b + (side ? 0.8 * (i & 1) : 0.7 * h(i, 3)), i, h)); }
  for (let i = 0, k = 0, x: number, z: number; k < 44 && i < 900; i++) { if (!(k & 3)) { x = 921 + 75 * h(i, 11); z = 214 + 66 * h(i, 12) ** 0.8; } const a = x! + 4.5 * (h(i, 13) - 0.5), b = z! + 4.5 * (h(i, 14) - 0.5), f = g(a, b); if (f < 24 || Math.abs(g(a + 1.5, b) - f) > 0.7 || Math.abs(g(a, b + 1.5) - f) > 0.7 || Math.hypot(a - X, b - Z) < 23) { if (!(k & 3)) continue; x! += 0.4; continue; } out.push(...person(a, f, b, i, h)); k++; }
  { const way = [[1088, 206], [1046, 214], [1010, 226], [974, 226], [946, 238], [930, 262], [926, 278]], P: number[][][] = []; for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, d] = way[i], l = Math.hypot(c - a, d - b), u = (d - b) / l, v = -(c - a) / l, n = Math.ceil(l / 5); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a + (c - a) * k / n, z = b + (d - b) * k / n, m = Math.max(g(x, z), g(x + 1.6 * u, z + 1.6 * v), g(x - 1.6 * u, z - 1.6 * v)) + 0.12; P.push([-2.4, 2.4].map(e => [x + e * u, m, z + e * v])); } } for (let i = 1; i < P.length; i++) out.push(['strip', 0, 0, P[i - 1][0], P[i][0], P[i][1], P[i - 1][1], [0.20, 0.185, 0.16]]); } // the road out to it
  return out;
}
// What stands along the edge of the cliff at Steamer Lane: a pipe railing, a flight of concrete steps down to the water, and people who watch, at rest. Placed by eye along the surveyed edge; the same ones every time.
function alongCliff(g: HeightAt): Shape[] {
  const out: Shape[] = [], pipe = [0.20, 0.19, 0.17], stone = [0.30, 0.28, 0.25], edge = (z: number) => { let x = 60; while (g(x, z) < 7.8 && x < 480) x++; return x + 2.5; }, h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const at: number[][] = []; for (let z = -68; z <= 232; z += 4) { const x = Math.max(edge(z - 2), edge(z), edge(z + 2)); at.push([x, z, g(x, z)]); }
  at.forEach(([x, z, y], i) => { out.push(['box', x, z, y - 0.4, y + 1.1, 0.045, 0.045, 0, pipe]); const n = at[i + 1]; if (n && !(z === 60)) for (const u of [0.55, 1.08]) out.push(['rail', x, z, y + u, n[0], n[1], n[2] + u, 0.03, pipe]); });
  // The path for walkers and West Cliff Drive: they follow the edge and pass behind the lighthouse. How far from the edge, how wide: estimated.
  { const line = [[212, -164], [214, -140], [211, -116], [208, -92], [208, -68], [213, -44], [222, -24]]; for (let z = -8; z <= 232; z += 4) { let s = 0; for (let k = -2; k <= 2; k++) s += edge(z + 6 * k) / 5; line.push([Math.max(s, edge(z) - 4) + 20, z]); }
    for (const [off, half, col] of [[-12.5, 1.6, [0.17, 0.165, 0.155]], [0, 4.4, [0.085, 0.086, 0.09]]] as [number, number, number[]][]) { const P = line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[1] - a[1]) / l, v = -(b[0] - a[0]) / l; let k = 0; for (const low = (e: number) => g(x + u * (off + k + e), z + v * (off + k + e)) < 7.4; k < 14 && (low(-half - 2) || low(-half)); ) k += 0.5; /* inland, where the edge comes near */ return [-half, half].map(d => { const X = x + u * (off + k + d), Z = z + v * (off + k + d); return [X, Math.max(g(X, Z), g(x + u * (off + k), z + v * (off + k)) - 0.1) + 0.2, Z]; }); }); for (let i = 1; i < P.length; i++) out.push(['strip', 0, 0, P[i - 1][0], P[i][0], P[i][1], P[i - 1][1], col]); } }
  { const z = 62, x1 = edge(z) + 0.5, y1 = g(x1, z), N = 24, run = 0.62; for (let i = 0; i < N; i++) { const x = x1 - i * run, y = Math.max(y1 - (i + 1) * (y1 - 0.4) / N, Math.min(y1, g(x, z) + 0.15)); out.push(['box', x, z, Math.min(y - 0.5, g(x, z)) - 0.3, y, run / 2, 0.9, 0, stone]); } }
  for (let i = 0; i < 40; i++) { const a = at[Math.min(at.length - 1, i < 22 ? Math.floor(at.length * (0.1 + 0.8 * h(i >> 1, 1))) : [2, 5, 8, 13, 19][(i - 22) >> 2])], z = a[1] + 0.8 + (i & (i < 22 ? 1 : 3)) * (0.7 + 0.5 * h(i, 2)), x = edge(z) + 0.9 + 0.8 * h(i, 3) + Math.max(0, a[0] - edge(z)); out.push(...person(x, g(x, z), z, i, h)); }
  return out;
}
// Rincon on a morning of waves: people on the cobbles round the point and along the cove, some with boards under the arm or laid beside them. By eye, the same every time.
function onThePoint(g: HeightAt, F: SeaFloor): Shape[] {
  const out: Shape[] = [], h = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, shore = (X: number) => { let Z = 300; const x = X - F.ax; while (g(x, Z - F.az) < 1.7 && Z > -120) Z--; return Z - 1; }, white = [0.52, 0.51, 0.47], cream = [0.46, 0.40, 0.24];
  for (let i = 0; i < 46; i++) { const a = [40, 78, 120, 170, 215, 300, 360, 430][Math.floor(8 * h(i >> 1, 1))], X = a + 12 * (h(i, 2) - 0.5), x = X - F.ax, z = shore(X) - F.az - 4 * h(i, 3), y = g(x, z); out.push(...person(x, y, z, i, h)); if (h(i, 9) < 0.4) out.push(['rail', x - 1.2, z + 0.35, y + 0.95, x + 1.2, z + 0.35, y + 1.02, 0.17, i & 1 ? white : cream]); }
  for (let i = 0; i < 480; i++) { const X = 24 + 330 * h(i, 11), x = X - F.ax, z = shore(X) - F.az + 9 * h(i, 12) - 1, y = g(x, z), r = 0.16 + 0.34 * h(i, 13) ** 2, c = 0.15 + 0.13 * h(i, 14); if (y > 0.1) out.push(['tube', x, z, y - 0.15, y + r * 0.8, r, r * 0.55, [c, c * 0.96, c * 0.88], 5]); } // the biggest of the cobbles; the rest are in the ground's own pattern
  return out;
}
const PROPS: Record<string, (g: HeightAt, F: SeaFloor) => Shape[]> = {
  rincon: onThePoint, jaws: onTheCliff, waimea: roundTheBay, wedge: byTheJetty,
  // Steamer Lane: the small brick lighthouse on the point. Its place is from the 2010 lidar, good to 2 m; its sizes are estimated from its height, given as 39 ft.
  steamer: g => { const x = 138, z = -107, y = g(x, z), brick = [0.17, 0.088, 0.062], tile = [0.105, 0.080, 0.066], white = [0.62, 0.62, 0.59]; return [['box', x, z, y - 1, y + 3.3, 4.6, 4.2, 0, brick], ['box', x, z, y + 3.3, y + 3.6, 5.1, 4.7, 0, white], ['box', x, z, y + 3.6, y + 5.3, 1.9, 1.9, 3.2, tile], ['box', x, z, y + 3.6, y + 8.4, 1.75, 1.75, 0, brick], ['box', x, z, y + 8.4, y + 8.8, 2.25, 2.25, 0, white], ['tube', x, z, y + 8.8, y + 10.7, 1.15, 1.15, white], ['tube', x, z, y + 10.7, y + 11.9, 1.4, 0.1, [0.05, 0.055, 0.06]], ...alongCliff(g)]; },
  nazare: onTheFort,
};
PROPS.pipeline = g => onTheBeach(g); PROPS.sunset = g => onTheBeach(g, { from: 250, to: 860, z0: 40, long: 290, post: 176 });
export function propMesh(floor: SeaFloor) { const list = PROPS[floor.key]; return list ? shapes(list((a, b) => floor.height(a, b), floor)) : null; }
// Boxes, tubes and balls as triangles: position, normal and colour of each corner. Each entry: kind, x, z, then its sizes and colour.
export function shapes(list: Shape[]) {
  const out: number[] = [], cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const quad = (a: number[], b: number[], c: number[], d: number[], col: number[], n?: (p: number[]) => number[]) => { const u = [0, 1, 2].map(i => c[i] - a[i]), w = [0, 1, 2].map(i => d[i] - b[i]), m = cross(u, w), l = Math.hypot(...m) || 1; for (const p of [a, b, c, a, c, d]) out.push(...p, ...(n ? n(p) : m.map(v => v / l)), ...col); };
  const tube = (x: number, z: number, y0: number, y1: number, r0: number, r1: number, col: number[], N = 14) => { for (let i = 0; i < N; i++) { const [a, b] = [i, i + 1].map(k => k * 2 * Math.PI / N), P = (t: number, y: number, r: number) => [x + r * Math.cos(t), y, z + r * Math.sin(t)]; quad(P(a, y0, r0), P(a, y1, r1), P(b, y1, r1), P(b, y0, r0), col); if (r1 > 0.2) quad(P(a, y1, r1), [x, y1, z], [x, y1, z], P(b, y1, r1), col, () => [0, 1, 0]); } };
  for (const [kind, x, z, ...p] of list) {
    if (kind === 'tube') tube(x, z, ...p as Tube);
    else if (kind === 'rail') { const [y, x1, z1, y1, r, col] = p as Rail, l = Math.hypot(x1 - x, z1 - z) || 1, a = -(z1 - z) / l * r, b = (x1 - x) / l * r, C = [[a, r * 0.7, b], [-a, r * 0.7, -b], [0, -r, 0]]; for (let i = 0; i < 3; i++) { const c = C[i], d = C[(i + 1) % 3]; quad([x + c[0], y + c[1], z + c[2]], [x + d[0], y + d[1], z + d[2]], [x1 + d[0], y1 + d[1], z1 + d[2]], [x1 + c[0], y1 + c[1], z1 + c[2]], col); } } // from one point to another
    else if (kind === 'strip') { const [a, b, c, d, col] = p as unknown as number[][]; quad(a, b, c, d, col, () => [0, 1, 0]); } // four corners lying on the ground
    else if (kind === 'ball') { const [y, r, col] = p as Ball, P = (a: number, e: number) => [x + r * Math.cos(e) * Math.cos(a), y + r * Math.sin(e), z + r * Math.cos(e) * Math.sin(a)], n = (q: number[]) => [(q[0] - x) / r, (q[1] - y) / r, (q[2] - z) / r]; for (let j = -3; j < 6; j++) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = a + Math.PI / 8, e = j * Math.PI / 12, f = e + Math.PI / 12; quad(P(a, e), P(a, f), P(b, f), P(b, e), col, n); } }
    else { const [y0, y1, sx, sz, lean, col] = p as Box, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = (i: number, y: number, d: number) => [x + C[i & 3][0] * (sx + d), y, z + C[i & 3][1] * (sz + d)]; for (let i = 0; i < 4; i++) quad(P(i, y0, lean), P(i, y1, 0), P(i + 1, y1, 0), P(i + 1, y0, lean), col); quad(P(0, y1, 0), P(3, y1, 0), P(2, y1, 0), P(1, y1, 0), col, () => [0, 1, 0]); }
  }
  return new Float32Array(out);
}
const LIT = `
uniform highp sampler2D uEnv;uniform sampler2D uFoam;uniform vec3 uEye;uniform float uExp;uniform vec4 uGr;in float vLit; // L haze wet time | share of the sun that the clouds let through
${NOISE}${SKY_FN}${HAZE}
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod).rgb;}
vec3 air(vec3 c,vec3 V,float dist,float y){return haze(c,V,dist,y);}
vec3 lit(vec3 n){return mix(uHor,uZen,.45)*(.52+.48*n.y)+uSunCol*vLit*max(dot(n,uSun),0.);}`;
export const LAND_VS = shadedVS(`#version 300 es
precision highp float;precision highp int;
in vec3 aP;in vec4 aS;uniform mat4 uVP;uniform float uDrop;uniform vec4 uCoast,uCoastR;uniform vec2 uTurn;out vec2 vU;out vec3 vPos;out vec3 vN;out vec4 vG; // uDrop: how far the tide has risen since the mesh was built
void main(){vPos=aP-vec3(0,uDrop,0);vN=vec3(-aS.x,1,-aS.y);vG=vec4(vPos.y,0,aS.zw);vec2 q=mat2(uTurn.x,uTurn.y,-uTurn.y,uTurn.x)*vPos.xz+uCoastR.zw;vU=vec2((atan(q.y,q.x)-uCoast.x)/uCoast.y,(log(1.+uCoastR.y*length(q)/uCoastR.x)/uCoastR.y-uCoast.z)/uCoast.w);gl_Position=uVP*vec4(vPos,1);}`, 'vPos.xz');
export const LAND_FS = `#version 300 es
precision highp float;precision highp int;
in vec3 vPos;in vec3 vN;in vec4 vG;in vec2 vU;out vec4 o;uniform vec2 uGreen;uniform sampler2D uColour;uniform vec4 uBeds;uniform float uMax; // the satellite's colours (src/coast.js), 0 until they have loaded
${FLOOR_GLSL}${LIT}${TONE}${HEX_GLSL}
const vec4 FOAM=${MEAN.foam};
float bedOf(float h){h+=.32*sin(2.3*h)+.21*sin(5.1*h+1.);float i=floor(h),a=fract(sin(i*12.9898)*43758.5453),b=fract(sin((i+1.)*12.9898)*43758.5453);return mix(a,b,smoothstep(.72,1.,h-i));} // how hard the bed at this height is, 0 to 1; h in beds
float hs(float a,float b){return fract(sin(a*12.9898+b*78.233)*43758.5453);}
float stretch(float a,float b){float i=floor(b),f=b-i;return mix(hs(a,i),hs(a,i+1.),f*f*(3.-2.*f));} // runs smoothly along b, another way for each a
void main(){vec3 V=uEye-vPos,gx=dFdx(vPos),gy=dFdy(vPos);float dist=length(V),y=vPos.y,lod=log2(max(length(gx.xz),length(gy.xz))+1e-4);V/=dist;vec2 m=floorMap(vPos.xz);
 floorFine=textureLod(uFloorT,(m+.5)/128.,max(lod,0.)).rg;vec3 n=normalize(vN),c=floorAlbedo(vG,vPos.xz,lod);float side=smoothstep(.85,.55,n.y),rock=1.-clamp(vG.z,0.,1.);
 vec4 r0=texture(uFoam,(m*mat2(.8,.6,-.6,.8))*.0113+.3),r1=mix(hex(uFoam,m*.043,FOAM),r0,.7*smoothstep(uGr.z*2.,uGr.z*4.,y)),r2=mix(hex(uFoam,vec2(vPos.x,y*1.5)*.035,FOAM),hex(uFoam,vec2(vPos.z,y*1.5)*.035+.3,FOAM),n.x*n.x/(n.x*n.x+n.z*n.z+1e-4));float fine=textureLod(uFoam,(side>.5?vec2(m.x+m.y,y*1.4):m)*.19,max(lod+6.6,0.)).a,grit=mix(r1.a+.35*r1.r,r2.a+.4*r2.r,side)*(.5+.9*fine); // cracks and blocks; steep faces are layered
 float under=1.,al=n.x*n.x>n.z*n.z?vPos.z:vPos.x;if(uBeds.x>0.&&side>.01){ // al: metres along the wall
  float h=(y+.012*m.x+.5*(r2.b-.5)+.25*(r1.b-.5))/uBeds.x,px=(abs(gx.y)+abs(gy.y)+abs(gx.x)*.2)/uBeds.x,see=side*rock*(1.-smoothstep(.35,1.2,px)),soil=smoothstep(-.35,.35,y-uBeds.y-1.6*(r1.b-.5)-.9*floorFine.y),e=.16;
  float b=bedOf(h),lo=bedOf(h-e),hi=bedOf(h+e),k=see*(1.-soil),joint=smoothstep(.62,.80,r2.r)*.35,B=floor(h),run=smoothstep(.30,.75,stretch(B,al*.11)),G=floor(h*.42+.9*(r1.b-.5)),wide=3.5+7.*hs(G,3.),bl=(al+2.6*(r2.b-.5)+.5*h)/wide+hs(G,5.)*9.,bi=floor(bl),bf=bl-bi,bw=(.03+.7*fwidth(al))/wide,open=(1.-smoothstep(bw*.4,bw,min(bf,1.-bf)))*smoothstep(.3,.9,hs(G,bi+.5))*k,bt=hs(G+.3,bi)-.5; // a bed stands out for some metres and fades; upright cracks part it into blocks, each a little turned and of its own shade
  n=normalize(n-vec3(0,clamp((hi-lo)*uBeds.z/(2.*e*uBeds.x),-1.1,1.1)*k*mix(.12,.85,run),0)+k*bt*.45*(n.x*n.x>n.z*n.z?vec3(0,0,1):vec3(1,0,0))); // the underside of a bed that stands out looks down
  under=(1.-k*(.46*clamp(1.6*(bedOf(h+.45)-b),0.,1.)*mix(.2,1.,run)+joint))*(1.-.36*open);c*=1.+.20*bt*k;c=mix(c,uFloorLook[1]*(.8+.4*r1.b),.75*side*rock*smoothstep(uGr.z*.7,uGr.z*2.2,y));c*=mix(1.,.72+.56*b,k);c=mix(c,vec3(.215,.150,.082)*(.75+.5*fine),soil*side*rock*.8);
  float foot=1.-smoothstep(uBeds.w*.55,uBeds.w*1.25,y+.7*(r1.b-.5)+.5*floorFine.y);under*=1.-.55*foot*side*rock;}
 if(uBeds.y>50.)c=mix(c,mix(uFloorLook[1]*1.15,vec3(.088,.098,.045),smoothstep(.42,.60,.6*r0.b+.4*r1.b)),.8*(1.-side)*rock*smoothstep(uGr.z*1.5,uGr.z*4.,y)); // on top: pale stone and low scrub
 c*=mix(1.+.12*(r1.b-.5),.25+.95*grit,rock);
 float sway=floorFine.y,wet=1.-smoothstep(uGr.z*.55,uGr.z,y+.18*uGr.z*(sway+2.*r1.b-1.)),green=smoothstep(0.,7.,m.x-uGreen.x+4.*sway)*smoothstep(0.,2.5,y-uGreen.y+sway+(uGreen.x>0.?clamp(.15*(m.x-uGreen.x-15.),0.,4.):0.))*(1.-side);
 float leaf=0.;if(uMax>0.){vec3 q=pow(texture(uColour,(vU+.5+(vec2(r1.b,r1.a)-.5)*3.)/vec2(textureSize(uColour,0))).rgb,vec3(2.2))*uMax;leaf=smoothstep(.02,.2,(q.g-max(q.r,q.b))/max(q.g,1e-3));float lum=dot(q,vec3(.3,.6,.1));q=mix(q,c,.8*(1.-rock)*(1.-leaf)*smoothstep(.07,.14,lum))*mix(1.,.5+fine,.8*smoothstep(.2,.09,lum)*(1.-rock));q=mix(q,q*vec3(1.17,1.05,.76),leaf);c=mix(c,q*mix(mix(.85+.3*r1.b,.35+.95*grit,rock),.5+.5*r1.b+.5*r0.a,leaf),smoothstep(uGr.z*1.3,uGr.z*3.2,y)*(1.-.45*rock*(1.-leaf))*(uBeds.y>50.?1.-.5*rock:1.));}else
 c=mix(c,mix(vec3(.030,.045,.016),vec3(.085,.085,.035),clamp(r1.b*.8+.3*r1.a,0.,1.)),green);c*=mix(1.,.42,wet);c=mix(c,c*vec3(.8,1.,.62),wet*rock*(1.-smoothstep(0.,uGr.z*.6,y))); // wet is dark; weed below that
 c*=under*(lit(n)+uSunCol*vLit*(.08*max(uSun.y,0.)*(1.-n.y)))*mix(1.,.6+.5*grit,rock*(1.-leaf*smoothstep(uGr.z,uGr.z*3.,y)));
 vec3 R=reflect(-V,n);R.y=abs(R.y);c+=wet*env(R,3.)*(.02+.6*pow(1.-max(dot(n,V),0.),5.))*(.4+.6*(1.-rock));
 // White water at the foot of the rock: it climbs with each wave, tears and runs off again. By eye; heights in shares of the band that is always wet, the beat about that of the waves. wl: a place without jumps, for flat ledges too.
 if(rock>.5&&y<uGr.z*1.7&&y>-1.){float wl=.6*vPos.x+.8*vPos.z,ph=uGr.w*.46+wl*.083+3.1*sin(wl*.034),up=pow(.5+.5*sin(ph),3.),top=uGr.z*(.16+(.35+.95*stretch(2.,wl*.13+floor(ph*.15915494+.25)*7.))*up),tear=r2.r*.6+r1.r*.4+.5*(fine-.5),w=smoothstep(top,top*.25-.12,y+uGr.z*.9*(tear-.42))*smoothstep(.5,.8,rock);
  c=mix(c,(mix(uHor,uZen,.4)*.8+uSunCol*vLit*(.25+.55*max(dot(n,uSun),0.)))*.72,w*(.55+.45*up)*smoothstep(.12,.5,tear+.35*up)*(.4+.6*side));}
 float bare=smoothstep(-.05,-.3,y);if(bare>0.){vec2 q=vec2(vPos.x+2.*uGr.w,vPos.z);float a=hex(uFoam,q*vec2(.035,.09)+.6,FOAM).r,b=hex(uFoam,q*vec2(.11,.23)+.2,FOAM).r;vec3 up=lit(vec3(0,1,0));c=mix(c,mix(floorAlbedo(vG,vPos.xz,lod)*up*.9+env(vec3(-V.x,abs(V.y)+.05,-V.z),3.)*(.03+.30*pow(1.-V.y,4.)),up*vec3(.80,.86,.88),smoothstep(.55,1.05,.65*a+.55*b)*.45),bare);} // ground below still water that shows is reef or sand a wave has just drawn bare: a film of water with white streaks still runs off it, towards the wave (drawn only)
 o=vec4(tone(air(c,V,dist,y)),1);}`;
export const PROP_VS = shadedVS(`#version 300 es
in vec3 aP,aN,aC;uniform mat4 uVP;out vec3 vPos;out vec3 vN;out vec3 vC;void main(){vPos=aP;vN=aN;vC=aC;gl_Position=uVP*vec4(aP,1);}`, 'aP.xz');
export const PROP_FS = `#version 300 es
precision highp float;in vec3 vPos;in vec3 vN;in vec3 vC;out vec4 o;${LIT}${TONE}
float wear(vec3 n){vec4 t=texture(uFoam,abs(n.y)>.7?vPos.xz*.03:vec2(vPos.x+vPos.z,vPos.y*.7)*.045);return .72+.34*t.b+.22*t.a;} // walls: courses and stains
void main(){vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec3 n=normalize(vN);if(dot(n,V)<0.)n=-n;o=vec4(tone(air(vC*(lit(n)+uSunCol*vLit*(.10*max(uSun.y,0.)*(1.-n.y)))*wear(n),V,dist,vPos.y)),1);}`;
