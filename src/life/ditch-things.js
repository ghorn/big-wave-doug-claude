// What stands and runs beside Doug's Ditch, as meshes for src/life/ditch.js. Own designs: no builder, no names, no numbers. An engine: x ahead from the middle driving axle, y up from the top of the rails, z away from the canal, m. The plough: s from where it meets the bank, y from still water, q as in the canal.
import { Mesh } from './figures.js';
export const PITCH = 17.4; // from engine to engine in a long train, m
const PLAIN = 0, GLOSS = 1, METAL = 2, ART = 3, LEAF = 4, GREEN = [30, 66, 44], RED = [150, 34, 26], BLACK = [26, 26, 28], SOOT = [38, 37, 37], BRASS = [176, 142, 78], STEEL = [140, 142, 145], CREAM = [226, 214, 178], COPPER = [150, 88, 60], WOOD = [96, 66, 42];
const both = f => { f(1); f(-1); }, turn = (n, f, from = 0, to = 2 * Math.PI) => Array.from({ length: n }, (_, i) => { const a = from + (to - from) * (i + 0.5) / n; return f(Math.cos(a), Math.sin(a)); });
const thing = () => Object.assign(new Mesh(), { moves: [] }), rest = (m, k = [0, 0, 0, 0]) => { while (m.moves.length < m.n * 4) m.moves.push(...k); return m; }; // what was added since the last call moves like this
// A round body lying along x: [x, y of its middle, radius]
const barrel = (m, S, rgb, own, k = 18) => m.loft(S.map(([x, y, r]) => turn(k, (c, s) => [x, y + r * s, r * c])), rgb, own);
const upright = (m, x, z, S, rgb, own, k = 14) => m.loft(S.map(([y, r]) => turn(k, (c, s) => [x + r * c, y, z + r * s])), rgb, own);
function wheel(m, x, z, r, spokes, crank = 0) { const o = z > 0 ? 1 : -1, w = 0.07, ring = (a, b, h, rgb, own, k = 24) => { for (let i = 0; i < k; i++) { const p = (j, q, d) => { const t = j / k * 2 * Math.PI; return [x + q * Math.cos(t), r + q * Math.sin(t), z + o * d]; }; m.skin([p(i, b, h), p(i + 1, b, h), p(i + 1, a, h), p(i, a, h), p(i, b, -h), p(i + 1, b, -h), p(i + 1, a, -h), p(i, a, -h)], [[0, 1, 2], [0, 2, 3], [0, 5, 1], [0, 4, 5], [2, 6, 7], [2, 7, 3]], rgb, own, 0, true); } };
  ring(r * 0.93, r, w, STEEL, METAL); ring(r * 0.80, r * 0.94, w * 0.8, RED, GLOSS); m.loft([-1, 1].map(d => turn(10, (c, s) => [x + 0.2 * r * c, r + 0.2 * r * s, z + o * d * 0.09])), RED, GLOSS);
  for (let i = 0; i < spokes; i++) { const a = i / spokes * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 0.045 * r + 0.008, q = (d, h, u) => [x + d * c - h * s, r + d * s + h * c, z + o * u]; m.loft([0.17 * r, 0.83 * r].map((d, j) => [q(d, e * (1.3 - 0.5 * j), 0.035), q(d, -e * (1.3 - 0.5 * j), 0.035), q(d, -e * (1.3 - 0.5 * j), -0.035), q(d, e * (1.3 - 0.5 * j), -0.035)]), RED, GLOSS, 0, { caps: false, sharp: true }); }
  if (crank) { const a = z < 0 ? Math.PI / 2 : 0, c = Math.cos(a), s = Math.sin(a); m.loft([-1, 1].map(d => turn(8, (u, v) => [x + crank * c + 0.13 * u, r + crank * s + 0.13 * v, z + o * (0.10 + 0.03 * d)])), STEEL, METAL); const P = turn(9, (u, v) => [x + r * 0.88 * u, r + r * 0.88 * v, z + o * 0.06], a + Math.PI * 0.72, a + Math.PI * 1.28); m.loft([P, P.map(p => [p[0], p[1], p[2] + o * 0.05])], RED, GLOSS, 0, { sharp: true }); }
  rest(m, [x, r, 1, r]); }
const DRIVE = [-1.95, 0, 1.95], R = 0.85, CRANK = 0.32, GAUGE = 0.76;
const person = (m, x, y, z, shirt, cap, turned = 1, arm = null) => { m.tube([[x, y - 0.85, z], [x, y - 0.42, z], [x, y, z]], [0.13, 0.15, 0.16], [48, 58, 84], PLAIN, 0, 8); m.tube([[x, y - 0.02, z], [x, y + 0.3, z], [x + 0.01, y + 0.5, z], [x + 0.01, y + 0.58, z]], [[0.15, 0.19], [0.14, 0.22], [0.1, 0.19], [0.05, 0.06]], shirt, PLAIN, 0, 10); m.ball([x + 0.02, y + 0.72, z], [0.10, 0.125, 0.09], [206, 150, 116], PLAIN, 0, 10); m.ball([x, y + 0.79, z], [0.115, 0.085, 0.105], cap, PLAIN, 0, 10); m.box([x, y + 0.75, z + (turned > 0 ? 0.05 : -0.18)], [x + 0.12, y + 0.78, z + (turned > 0 ? 0.18 : -0.05)], cap, PLAIN);
  const a = arm || [x + 0.30, y + 0.12, z + 0.32 * turned]; m.tube([[x + 0.02, y + 0.45, z + 0.19 * turned], [(x + a[0]) / 2 + 0.04, (y + 0.45 + a[1]) / 2 - 0.10, (z + 0.19 * turned + a[2]) / 2 + 0.06 * turned], a], [0.06, 0.05, 0.04], shirt, PLAIN, 0, 6); m.tube([[x + 0.02, y + 0.45, z - 0.19 * turned], [x + 0.06, y + 0.18, z - 0.27 * turned], [x + 0.14, y - 0.04, z - 0.22 * turned]], [0.06, 0.05, 0.04], shirt, PLAIN, 0, 6); };
export function train() {
  const m = thing(), f = true;
  // frames, boiler, smokebox, firebox
  m.box([-4.3, 0.78, -0.58], [5.35, 1.22, 0.58], BLACK, PLAIN); barrel(m, [[-1.7, 2.45, 0.84], [-1.2, 2.45, 0.84], [1.4, 2.45, 0.80], [3.75, 2.45, 0.77]], GREEN, GLOSS, 26); barrel(m, [[3.75, 2.45, 0.80], [5.05, 2.45, 0.80]], SOOT, PLAIN, 26); barrel(m, [[5.05, 2.45, 0.80], [5.09, 2.45, 0.74], [5.17, 2.45, 0.62], [5.25, 2.45, 0.32], [5.27, 2.45, 0.02]], SOOT, PLAIN, 26); barrel(m, [[5.22, 2.45, 0.09], [5.36, 2.45, 0.06]], BRASS, METAL, 8);
  for (const [x, r] of [[-1.15, 0.85], [0.1, 0.832], [1.4, 0.812], [2.6, 0.80], [3.72, 0.80]]) barrel(m, [[x - 0.035, 2.45, r], [x - 0.03, 2.45, r + 0.012], [x + 0.03, 2.45, r + 0.012], [x + 0.035, 2.45, r]], BRASS, METAL, 26);
  m.box([-2.5, 1.25, -0.80], [-1.2, 2.45, 0.80], GREEN, GLOSS); m.box([3.95, 1.22, -0.62], [4.95, 1.85, 0.62], SOOT, PLAIN);
  // chimney with a copper cap, sand box, brass dome, safety valves, whistle
  upright(m, 4.62, 0, [[3.12, 0.40], [3.22, 0.26], [3.3, 0.235], [3.92, 0.265]], SOOT, PLAIN, 18); upright(m, 4.62, 0, [[3.92, 0.27], [3.95, 0.34], [4.03, 0.37], [4.12, 0.335], [4.12, 0.25], [3.98, 0.23]], COPPER, METAL, 18); upright(m, 1.15, 0, [[3.10, 0.46], [3.24, 0.35], [3.52, 0.345], [3.72, 0.28], [3.83, 0.15], [3.86, 0.02]], BRASS, METAL, 18); upright(m, 2.95, 0, [[3.12, 0.33], [3.22, 0.25], [3.42, 0.25], [3.52, 0.16], [3.55, 0.02]], GREEN, GLOSS, 14); upright(m, -1.0, 0, [[3.2, 0.22], [3.32, 0.16], [3.62, 0.11], [3.66, 0.14], [3.68, 0.02]], BRASS, METAL, 12); upright(m, -1.35, 0.3, [[3.15, 0.03], [3.5, 0.03], [3.5, 0.06], [3.68, 0.06], [3.7, 0.01]], BRASS, METAL, 8);
  // running boards with a red edge, splashers over the wheels, handrails, pipes
  both(z => { m.box([-2.5, 1.58, z > 0 ? 0.62 : -1.32], [5.35, 1.63, z > 0 ? 1.32 : -0.62], BLACK, PLAIN); m.box([-2.5, 1.50, z > 0 ? 1.30 : -1.345], [5.35, 1.645, z > 0 ? 1.345 : -1.30], RED, GLOSS); for (const x of DRIVE) { const P = [...turn(12, (c, s) => [x + 0.95 * c, 0.86 + 0.95 * s], 0.88, Math.PI - 0.88), [x - 0.6, 1.62], [x + 0.6, 1.62]]; m.loft([[...P.map(([a, b]) => [a, b, 0.64 * z])], P.map(([a, b]) => [a, b, 0.92 * z])], GREEN, GLOSS, 0, { sharp: true }); }
    m.tube([[-1.7, 2.72, 0.90 * z], [4.9, 2.72, 0.86 * z]], 0.018, BRASS, METAL, 0, 6); for (const x of [-1.2, 0.8, 2.8, 4.7]) m.tube([[x, 2.70, 0.78 * z], [x, 2.72, 0.89 * z]], 0.02, BRASS, METAL, 0, 5); m.tube([[1.2, 3.05, 0.5 * z], [2.6, 2.95, 0.65 * z], [3.6, 2.6, 0.83 * z], [4.1, 1.7, 0.86 * z]], 0.045, COPPER, METAL, 0, 7);
    // cylinder, valve chest, guide bars
    barrel(m, [[3.25, R, 0.34], [3.3, R, 0.36], [4.35, R, 0.36], [4.4, R, 0.34]], GREEN, GLOSS, 16); for (const x of [3.25, 4.4]) barrel(m, [[x - 0.03, R, 0.38], [x + 0.03, R, 0.38]], BRASS, METAL, 16); const v = m.v; for (let i = v.length - 6 * (16 * 4 + 2 + 2 * (16 * 2 + 2)); i < v.length; i += 6) v[i + 2] += 1.12 * z; m.box([3.2, 1.2, z > 0 ? 0.8 : -1.36], [4.45, 1.5, z > 0 ? 1.36 : -0.8], GREEN, GLOSS); m.box([2.0, R + 0.13, 1.12 * z - 0.05], [3.25, R + 0.18, 1.12 * z + 0.05], STEEL, METAL); m.box([2.0, R - 0.18, 1.12 * z - 0.05], [3.25, R - 0.13, 1.12 * z + 0.05], STEEL, METAL); });
  // buffer beam, buffers, coupling, lamps, steps
  m.box([5.35, 0.75, -1.35], [5.5, 1.30, 1.35], RED, GLOSS); both(z => { barrel(m, [[5.5, 1.05, 0.10], [5.85, 1.05, 0.10], [5.86, 1.05, 0.23], [5.93, 1.05, 0.21]], BLACK, PLAIN, 12); const v = m.v; for (let i = v.length - 6 * (12 * 4 + 2); i < v.length; i += 6) v[i + 2] += 0.88 * z; m.box([5.3, 1.65, 0.95 * z - 0.12], [5.52, 1.95, 0.95 * z + 0.12], CREAM, GLOSS); });
  // A glazed headlamp in a brass bezel, the dogs on the smokebox door and the link to the wagon.
  m.box([4.87, 3.12, -0.11], [5.12, 3.44, 0.11], SOOT, PLAIN);
  barrel(m, [[4.82, 3.52, 0.14], [5.05, 3.52, 0.215], [5.16, 3.52, 0.215]], BRASS, METAL, 14);
  barrel(m, [[5.16, 3.52, 0.17], [5.19, 3.52, 0.13], [5.2, 3.52, 0.045]], [255, 239, 189], GLOSS, 14);
  barrel(m, [[5.26, 2.45, 0.135], [5.34, 2.45, 0.12]], BRASS, METAL, 10);
  for (const [y, z] of turn(10, (c, s) => [2.45 + c * 0.66, s * 0.66])) m.ball([5.15, y, z], [0.06, 0.05, 0.05], STEEL, METAL, 0, 5);
  m.box([5.45, 0.9, -0.1], [6.3, 1.1, 0.1], BLACK, PLAIN);
  // cab: sides with a window, front, curved roof; the driver leans out over the water with a cup of tea
  m.box([-2.55, 1.62, -1.35], [-2.48, 3.2, 1.35], GREEN, GLOSS); both(z => { const a = 1.33 * z, b = 1.38 * z, lo = Math.min(a, b), hi = Math.max(a, b); m.box([-4.25, 1.05, lo], [-2.48, 2.35, hi], GREEN, GLOSS); m.box([-2.85, 2.35, lo], [-2.48, 3.35, hi], GREEN, GLOSS); m.box([-4.25, 2.35, lo], [-4.13, 3.35, hi], GREEN, GLOSS); m.box([-4.25, 3.15, lo], [-2.48, 3.35, hi], GREEN, GLOSS); m.box([-4.05, 1.22, z > 0 ? 1.375 : -1.39], [-2.65, 1.26, z > 0 ? 1.39 : -1.375], BRASS, METAL); m.box([-4.05, 2.16, z > 0 ? 1.375 : -1.39], [-2.65, 2.20, z > 0 ? 1.39 : -1.375], BRASS, METAL); m.box([-4.2, 0.5, z > 0 ? 1.1 : -1.4], [-3.8, 0.56, z > 0 ? 1.4 : -1.1], BLACK, PLAIN); });
  m.loft([-4.6, -2.3].map(x => [...turn(11, (c, s) => [x, 3.10 + 0.70 * s, 1.5 * c], 0.22, Math.PI - 0.22), ...turn(11, (c, s) => [x, 3.05 + 0.70 * s, 1.5 * c], 0.22, Math.PI - 0.22).reverse()]), CREAM, PLAIN); m.box([-4.25, 1.1, -1.33], [-2.5, 1.2, 1.33], WOOD, PLAIN); if (f) { person(m, -3.4, 2.12, -1.12, [196, 188, 172], [40, 52, 82], -1, [-3.22, 2.52, -1.62]); m.loft([2.50, 2.60].map((y, i) => turn(8, (c, s) => [-3.22 + (0.035 + 0.012 * i) * c, y, -1.66 + (0.035 + 0.012 * i) * s])), [240, 238, 230], GLOSS); person(m, -3.0, 2.10, 0.6, [120, 60, 44], [52, 48, 46]); }
  // Grab rails and two open treads up to the cab, scaled to the crew.
  both(z => {
    for (const x of [-4.18, -2.8]) m.tube([[x, 1.29, z * 1.36], [x, 1.35, z * 1.46], [x, 2.34, z * 1.46], [x, 2.40, z * 1.36]], 0.027, BRASS, METAL, 0, 6);
    m.box([-4.24, 0.83, 1.29 * z - 0.15], [-3.74, 0.89, 1.29 * z + 0.15], STEEL, METAL);
  });
  m.box([-4.86, 0.88, -0.17], [-4.25, 1.05, 0.17], BLACK, PLAIN);
  // tender: tank, coal, frames
  m.box([-10.6, 0.78, -1.0], [-4.75, 1.15, 1.0], BLACK, PLAIN); m.box([-10.55, 1.15, -1.36], [-4.95, 2.45, 1.36], GREEN, GLOSS); m.box([-10.55, 2.45, -1.40], [-4.95, 2.52, 1.40], RED, GLOSS); both(z => { for (const y of [1.30, 2.26]) m.box([-10.35, y, z > 0 ? 1.355 : -1.372], [-5.15, y + 0.035, z > 0 ? 1.372 : -1.355], BRASS, METAL); }); m.box([-10.7, 0.75, -1.35], [-10.55, 1.25, 1.35], RED, GLOSS);
  for (let i = 0; i < 26; i++) { const a = Math.sin(i * 12.9) * 0.5 + 0.5, b = Math.sin(i * 7.7 + 1), r = 0.28 + 0.22 * a; m.ball([-6.0 - 3.6 * (i / 25), 2.5 + 0.40 * (1 - Math.abs(b)) * (1 - i / 34), 0.95 * b], [r, r * 0.8, r], [30 + 10 * a, 30 + 10 * a, 34 + 10 * a], GLOSS, 0, 5); } rest(m);
  for (const x of DRIVE) both(z => wheel(m, x, GAUGE * z, R, 14, CRANK)); both(z => wheel(m, 4.75, GAUGE * z, 0.48, 9)); for (const x of [-9.6, -7.7, -5.8]) both(z => wheel(m, x, GAUGE * z, 0.52, 9));
  // rods: coupling rod, main rod from the crosshead to the middle wheel, piston rod
  both(z => { const o = d => (GAUGE + d) * z, bar = (a, b, h, k) => { m.loft([[a, 1], [b, 1]].map(([p]) => { const q = p; return [[q[0], q[1] + h, q[2] - 0.025], [q[0], q[1] + h, q[2] + 0.025], [q[0], q[1] - h, q[2] + 0.025], [q[0], q[1] - h, q[2] - 0.025]]; }), STEEL, METAL, 0, { sharp: true }); rest(m, [0, 0, 2, k]); }; bar([-1.95, R, o(0.17)], [1.95, R, o(0.17)], 0.055, 1);
    const n = m.n; m.loft([[0, 0.07], [2.45, 0.055]].map(([x, h]) => [[x, R + h, o(0.25)], [x, R + h, o(0.31)], [x, R - h, o(0.31)], [x, R - h, o(0.25)]]), STEEL, METAL, 0, { sharp: true }); for (let i = n; i < m.n; i++) m.moves.push(0, 0, 2, 1 - m.v[6 * i] / 2.45); m.box([2.3, R - 0.13, 1.12 * z - 0.09], [2.6, R + 0.13, 1.12 * z + 0.09], STEEL, METAL); m.tube([[2.5, R, 1.12 * z], [3.6, R, 1.12 * z]], 0.035, STEEL, METAL, 0, 7); rest(m, [0, 0, 2, 0]); });
  return m; }
// The others of a long train, seen from far off
export function tail() {
  const m = thing();
  m.box([-4.3, 0.78, -0.63], [5.5, 1.2, 0.63], BLACK, PLAIN);
  m.box([-2.5, 1.45, -1.33], [5.45, 1.62, 1.33], RED, GLOSS);
  barrel(m, [[-1.7, 2.45, 0.84], [3.75, 2.45, 0.78]], GREEN, GLOSS, 10);
  barrel(m, [[3.75, 2.45, 0.80], [5.05, 2.45, 0.80], [5.25, 2.45, 0.5]], SOOT, PLAIN, 10);
  upright(m, 4.62, 0, [[3.1, 0.3], [3.92, 0.27], [4.0, 0.36], [4.12, 0.3]], SOOT, PLAIN, 8);
  upright(m, 1.15, 0, [[3.1, 0.42], [3.6, 0.32], [3.85, 0.05]], BRASS, METAL, 8);
  m.box([-4.25, 1.1, -1.36], [-2.48, 2.35, 1.36], GREEN, GLOSS);
  for (const x of [-4.25, -2.87]) m.box([x, 2.35, -1.36], [x + 0.39, 3.38, 1.36], GREEN, GLOSS);
  m.loft([-4.6, -2.3].map(x => [[x, 3.3, -1.45], [x, 3.77, -0.63], [x, 3.77, 0.63], [x, 3.3, 1.45]]), CREAM, PLAIN);
  m.box([-10.65, 0.8, -1.36], [-4.95, 2.5, 1.36], GREEN, GLOSS);
  m.box([-10, 2.5, -1], [-5.6, 2.85, 1], SOOT, PLAIN);
  m.box([5.35, 0.88, -0.12], [PITCH - 10.6, 1.1, 0.12], BLACK, PLAIN);
  m.box([-4.96, 0.88, -0.17], [-4.25, 1.1, 0.17], BLACK, PLAIN);
  // Even from far off all seven axles sit on the rails. Discs take the place of spokes at this distance.
  both(z => {
    const disc = (x, r, rgb, n) => {
      const rim = Array.from({ length: n }, (_, i) => {
        const a = i / n * 2 * Math.PI;
        return [x + r * Math.cos(a), r + r * Math.sin(a), 0.83 * z];
      });
      const points = [...rim, [x, r, 0.83 * z], ...rim.map(p => [p[0], p[1], 0.69 * z])], triangles = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        triangles.push([i, j, n], [j, i, i + n + 1], [j, i + n + 1, j + n + 1]);
      }
      m.skin(points, triangles, rgb, PLAIN);
    };
    for (const x of DRIVE) disc(x, R, RED, 12);
    for (const x of [-9.6, -7.7, -5.8]) disc(x, 0.52, SOOT, 8);
    disc(4.75, 0.48, SOOT, 8);
    rest(m);
    m.box([-1.95, R - 0.06, z > 0 ? 0.86 : -0.92], [1.95, R + 0.06, z > 0 ? 0.92 : -0.86], STEEL, METAL);
    rest(m, [0, 0, 2, 1]);
  });
  return rest(m);
}
export function palm() {
  const m = thing();
  upright(m, 0, 0, [[0, 0.42], [0.62, 0.60], [0.66, 0.68], [0.82, 0.68], [0.82, 0.58], [0.70, 0.55]], [186, 92, 58], PLAIN, 14);
  const trunk = [0.7, 1.2, 2.1, 3.2, 4.1, 4.65, 4.9].map(y => {
    const u = (y - 0.7) / 4.2;
    return [0.42 * u + 0.24 * Math.sin(3.6 * u), y, 0.10 * Math.sin(4 * u)];
  });
  m.tube(trunk, [0.23, 0.17, 0.15, 0.14, 0.13, 0.15, 0.19], p => p[1] > 4.4 ? [112, 118, 59] : [139, 106, 72], PLAIN, 0, 8);
  const top = trunk[trunk.length - 1];
  // Each frond has a folded spine, unequal cuts on its two edges and a curling tip. New ones point up, old ones hang beneath.
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39996 + 0.23 * Math.cos(5 * i), c = Math.cos(a), s = Math.sin(a);
    const age = i / 14, length = 2.38 + 0.44 * Math.sin(5 * i) - 0.37 * Math.cos(7 * age), lift = 1.38 - 1.57 * age;
    const V = [], T = [];
    for (let j = 0; j <= 8; j++) {
      const u = j / 8, r = length * u * (1 - 0.23 * u * u - 0.26 * Math.max(0, lift - 0.65));
      const y = top[1] + length * u * (lift - 0.86 * u), curl = 0.35 * u * u * Math.sin(4 * i);
      const width = 0.33 * Math.sin(Math.PI * (0.04 + 0.96 * u)) ** 0.72 + 0.008;
      for (const side of [0, 1, -1]) {
        const w = side * width * (j % 2 ? 1 : 0.57 + 0.27 * Math.sin(13 * i + 4 * j + side));
        V.push([top[0] + r * c - (w + curl) * s, y - Math.abs(w) * (0.53 + 0.24 * u), top[2] + r * s + (w + curl) * c]);
      }
      if (j) { const q = 3 * j; T.push([q - 3, q, q - 2], [q, q + 1, q - 2], [q - 3, q - 1, q], [q, q - 1, q + 2]); }
    }
    m.skin(V, T, p => {
      const u = Math.min(1, Math.hypot(p[0] - top[0], p[2] - top[2]) / length);
      return i > 12 ? [141 + 27 * u, 112 + 19 * u, 55, LEAF] : [53 + 48 * u + 22 * age, 97 + 43 * u - 24 * age, 46 + 9 * u, LEAF];
    });
  }
  return rest(m);
}
export function pole() { const m = thing(); m.tube([[0, -0.1, 0], [0, 7.2, 0]], [0.13, 0.09], [112, 88, 66], PLAIN, 0, 7); for (const y of [6.8, 6.25]) { m.box([-0.05, y, -0.95], [0.05, y + 0.11, 0.95], [98, 78, 60], PLAIN); for (const z of [-0.85, -0.35, 0.35, 0.85]) m.tube([[0, y + 0.1, z], [0, y + 0.24, z]], [0.045, 0.03], [218, 226, 222], GLOSS, 0, 6); } m.box([-0.14, 1.2, -0.14], [0.14, 2.0, 0.14], CREAM, PLAIN); m.box([-0.142, 1.45, -0.142], [0.142, 1.75, 0.142], RED, PLAIN); return rest(m); }
// The hydrofoil runs lengthwise beside the wall. These proportions are for the picture alone.
// Its leading face curves out into the canal, then tapers back more gradually on the return side.
const reach = H => 0.70 + 0.72 * H, backAt = L => L.wide / 2 - 0.24 - 0.04 * L.face;
// The long trailing taper runs into a level shoulder. The shorter nose turns back towards the bank.
const fullness = u => {
  const t = 2 * u, nose = Math.min(1, (1 - u) / 0.4);
  return u < 0.5 ? t * (1.5 - 0.5 * t * t) : nose * nose * (3 - 2 * nose);
};
// Where the outer enamel meets still water. u runs from the tail to the nose. The bow spray uses the same curve.
export function foilAt(L, u, out = []) {
  const H = L.face, breadth = reach(H);
  out[0] = 0.50 * H + breadth / Math.tan(L.angle) + (u - 0.5) * (6 + 3.4 * H);
  out[1] = 0;
  out[2] = backAt(L) - breadth * (0.025 + 0.975 * fullness(u));
  return out;
}

function hydrofoil(m, L, k) {
  const H = L.face, back = backAt(L), draft = Math.min(0.32 + 0.62 * H, L.depth - 0.38);
  const cream = [241, 229, 194], orange = [239, 115, 37], sea = [26, 116, 119], dark = [18, 68, 75], chine = [91, 113, 116];
  const top = u => (0.14 + 0.22 * H) * (0.42 + 0.58 * fullness(u));
  // Round the two shoulders of the cap. The wet side rolls under to a stainless shoe.
  // Each station is a closed ring. Distances across are fractions of its width.
  const colours = new Map(), stations = 40;
  const rings = Array.from({ length: stations + 1 }, (_, i) => {
    const u = i / stations, [s, , q] = foilAt(L, u), width = back - q;
    const full = fullness(u), h = top(u), d = draft * (0.30 + 0.70 * full);
    const at = (y, across, paint) => {
      // Follow the wall where the blade is deepest. Both end caps stay upright.
      const p = [s, y, back + 0.22 * Math.min(y, 0) * full - width * across];
      colours.set(p, paint);
      return p;
    };
    return [
      at(0, 1, sea), at(0.18 * h, 1.008, sea), at(0.32 * h, 1.012, cream),
      at(0.63 * h, 1.015, cream), at(0.68 * h, 1.015, orange), at(0.82 * h, 1.01, orange),
      at(0.89 * h, 0.993, orange), at(0.96 * h, 0.96, cream), at(h, 0.9, cream),
      at(h, 0.1, cream), at(0.96 * h, 0.045, cream), at(0.84 * h, 0, sea),
      at(0, 0, dark), at(-0.88 * d, 0, dark), at(-0.97 * d, 0.04, chine),
      at(-d, 0.13, chine), at(-d, 0.47, chine), at(-0.95 * d, 0.60, dark),
      at(-0.81 * d, 0.73, dark), at(-0.57 * d, 0.86, sea), at(-0.28 * d, 0.96, sea)
    ];
  });
  m.loft(rings, p => colours.get(p) || sea, GLOSS);

  // A low spine on three pinned shoes. The narrow ends of the blade are free.
  const z = back - 0.31 * reach(H), pins = [0.25, 0.5, 0.75].map(u => {
    const [s] = foilAt(L, u), y = top(u), pin = [s, y + 0.31 * k, z];
    m.box([s - 0.40 * k, y - 0.10 * k, z - 0.20 * k], [s + 0.40 * k, y + 0.09 * k, z + 0.20 * k], sea, GLOSS);
    m.loft([0, 0.28].map(d => turn(10, (a, b) => [s + a * k * (0.34 - d * 0.55), y + (0.06 + d) * k, z + 0.16 * k * b])), dark, GLOSS);
    const bearing = (radius, half, colour) =>
      m.tube([[s, pin[1], z - half * k], [s, pin[1], z + half * k]], radius * k, colour, METAL, 0, 10);
    bearing(0.16, 0.20, STEEL); bearing(0.105, 0.23, BRASS);
    return pin;
  });
  // Keep the lifting frame parallel to the rail. Its upper chord takes the jib,
  // the lower chord spreads the load to the drop struts above the blade.
  const y = L.edge + 0.54 * k + 0.15 * L.rise, high = y + 0.34 + 0.46 * k;
  const cross = (a, b, r, colour = sea) => m.tube([a, b], r * k, colour, GLOSS, 0, 7);
  const at = (t, h) => [pins[0][0] + t * (pins[2][0] - pins[0][0]), h, z];
  cross(at(0, y), at(1, y), 0.095, dark);
  cross(at(0, high), at(1, high), 0.085);
  const bays = 2 * Math.ceil((pins[2][0] - pins[0][0]) / (3.2 * k));
  for (let j = 0; j < bays; j++) {
    const a = j % 2 === 0;
    cross(at(j / bays, a ? y : high), at((j + 1) / bays, a ? high : y), 0.045, cream);
  }
  pins.forEach((p, i) => {
    cross(p, at(i / 2, high), 0.10);
    cross(at(i / 2, y - 0.18 * k), at(i / 2, y + 0.13 * k), 0.135, orange);
    if (i !== 1) cross(p, at(0.5, y), 0.046, STEEL);
  });
  return at(0.5, high);
}

// The plough and its arm, and the wagon with the dial. All that depends on how large the wave is
export function plough(L) {
  const m = thing(), H = L.face, w = L.wide / 2, rail = L.edge + 0.5 + L.rise, tr = w + 0.22 * L.edge + 6.7, k = Math.max(0.55, Math.min(3, H / 2));
  const tip = hydrofoil(m, L, k);
  // the arm: a lattice jib from a post on the dial wagon, over the edge and down, with a counterweight on the other side
  const foot = [-13.2, rail + 1.25, tr], head = [-13.2, rail + 2.6 + 1.0 * k, tr], mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f), beam = (a, b, r, rgb = [186, 136, 48], own = GLOSS) => m.tube([a, b], r * k, rgb, own, 0, 6);
  upright(m, foot[0], foot[2], [[foot[1], 0.42 * k], [foot[1] + 0.3, 0.34 * k], [head[1], 0.2 * k]], [186, 136, 48], GLOSS, 10); const A = mix(foot, head, 0.35), B = head, N = Math.max(6, Math.round(Math.hypot(tip[0] - A[0], tip[2] - A[2]) / 1.6 / k)); beam(A, tip, 0.10); beam(B, tip, 0.075); for (let i = 0; i < N; i++) { beam(mix(A, tip, i / N), mix(B, tip, (i + 0.5) / N), 0.035); beam(mix(B, tip, (i + 0.5) / N), mix(A, tip, (i + 1) / N), 0.035); } const out = [foot[0], A[1] + 0.3 * k, tr + 1.2 + 1.3 * k]; beam(A, out, 0.10); m.box([out[0] - 0.6 * k, out[1] - 0.8 * k, out[2] - 0.5 * k], [out[0] + 0.6 * k, out[1] + 0.5 * k, out[2] + 0.4 * k], BLACK, PLAIN);
  // the wagon: flat, planked, with the desk and the great dial toward the water, and the man who turned it
  m.box([-19.6, 0.80 + rail, tr - 1.3], [-11.2, 1.12 + rail, tr + 1.3], BLACK, PLAIN); m.box([-19.6, 1.12 + rail, tr - 1.38], [-11.2, 1.24 + rail, tr + 1.38], WOOD, PLAIN); m.box([-19.7, 0.8 + rail, tr - 1.35], [-19.55, 1.28 + rail, tr + 1.35], RED, GLOSS); const y0 = rail + 1.24, zf = tr - 1.30, lean = 0.10, face = (x0, x1, a, b, v0, v1) => { const z = y => zf + lean * (y - y0) - 0.03, f = L.side > 0, l = f ? x1 : x0, r = f ? x0 : x1; m.skin([[l, b, z(b)], [r, b, z(b)], [r, a, z(a)], [l, a, z(a)]], [[0, 1, 2], [0, 2, 3]], p => [p[0] === r ? 255 : 0, p[1] === b ? v0 : v1, 0, ART]); };
  const pane = (x0, x1, a, b) => m.loft([[[x0, a, zf + lean * (a - y0)], [x1, a, zf + lean * (a - y0)], [x1, b, zf + lean * (b - y0)], [x0, b, zf + lean * (b - y0)]], [[x0, a, zf + lean * (a - y0) + 0.14], [x1, a, zf + lean * (a - y0) + 0.14], [x1, b, zf + lean * (b - y0) + 0.14], [x0, b, zf + lean * (b - y0) + 0.14]]], GREEN, GLOSS, 0, { sharp: true });
  // The dial and sign sit side by side on a car of the same loading gauge as the locomotive.
  pane(-18.9, -16.33, y0 + 0.20, y0 + 2.77); face(-18.84, -16.39, y0 + 0.26, y0 + 2.71, 0, 128);
  pane(-16.13, -13.53, y0 + 0.57, y0 + 2.35); face(-16.07, -13.59, y0 + 0.63, y0 + 2.29, 128, 213);
  for (const x of [-18.58, -16.67, -15.88, -13.8]) m.tube([[x, y0, zf + 0.12], [x, y0 + 2.25, zf + 0.35]], 0.055, STEEL, METAL, 0, 6);
  person(m, -19.25, y0 + 0.86, tr - 0.8, [222, 214, 196], [60, 90, 72], -1, [-18.9, y0 + 1.45, tr - 1.2]); rest(m);
  for (const x of [-18.6, -17.2, -13.4, -12.0]) both(z => { const o = thing(); wheel(o, x, GAUGE * z, 0.42, 8); const b = m.n; for (let i = 0; i < o.n; i++) m.v.push(o.v[6 * i], o.v[6 * i + 1] + rail, o.v[6 * i + 2] + tr, ...o.v.slice(6 * i + 3, 6 * i + 6)); m.c.push(...o.c); m.i.push(...o.i.map(i => i + b)); rest(m, [x, 0.42 + rail, 1, 0.42]); });
  // 1.435 m between the inner faces of the rails. Their running surfaces meet the tyres at rail height.
  for (const z of [-0.7525, 0.7525]) { const p = (d, y) => [d + z + tr, L.edge + 0.32 + L.rise + y], S = [[-0.07, 0], [-0.015, 0.03], [-0.015, 0.13], [-0.035, 0.14], [-0.035, 0.18], [0.035, 0.18], [0.035, 0.14], [0.015, 0.13], [0.015, 0.03], [0.07, 0]].map(([d, y]) => p(d, y)); for (let i = -10; i < 10; i++) m.loft([i, i + 1].map(j => S.map(([q, y]) => [j * 100, y, q])), p => p[1] > L.edge + L.rise + 0.44 ? [150, 146, 140, METAL] : [84, 58, 42, PLAIN], PLAIN, 0, { caps: false, sharp: true }); rest(m); } // the rails, a kilometre each way. They run along with the engine: nobody can see that of a smooth bar
  if (L.rise) for (let i = -10; i < 10; i++) for (const [z0, z1, y1, y2] of [[-1.5, 1.5, 0.2, 0.32], [-0.95, -0.6, -0.7, 0.2], [0.6, 0.95, -0.7, 0.2]]) m.box([i * 100, L.edge + L.rise + y1, tr + z0], [i * 100 + 100, L.edge + L.rise + y2, tr + z1], WOOD, PLAIN); // planks and beams of the trestle
  return rest(m); }
// One of the trestle's feet, as high as the wave asks for
export function trestle(rise) { const m = thing(), n = Math.max(1, Math.round(rise / 6)), at = (y, u) => u * (1.1 + 0.16 * (rise - y)), post = (a, b, r) => m.tube([a, b], r, [118, 88, 60], PLAIN, 0, 5); for (const u of [-1, -0.35, 0.35, 1]) post([0, -0.1, at(0, u)], [0, rise - 0.7, at(rise, u)], 0.2); for (let i = 0; i < n; i++) { const a = i / n * (rise - 0.7), b = (i + 1) / n * (rise - 0.7); post([0.2, b, at(b, -1.06)], [0.2, b, at(b, 1.06)], 0.15); post([-0.2, a, at(a, -1)], [-0.2, b, at(b, 1)], 0.1); post([0.2, a, at(a, 1)], [0.2, b, at(b, -1)], 0.1); } return rest(m); }
// The dial and its sign, in one picture: the dial above, the sign below
export function dialArt(engines) { const c = document.createElement('canvas'), W = 512, H = 1020; c.width = W; c.height = H; const g = c.getContext('2d'), col = r => `rgb(${r})`, o = 256; g.fillStyle = col(GREEN); g.fillRect(0, 0, W, 852); g.fillStyle = '#c69a40'; g.beginPath(); g.arc(o, o, 250, 0, 7); g.fill(); g.fillStyle = '#f2ead2'; g.beginPath(); g.arc(o, o, 234, 0, 7); g.fill();
  const a = v => (0.75 + 1.5 * v / 10) * Math.PI; g.lineCap = 'butt'; g.lineWidth = 40; g.strokeStyle = '#5f8f5c'; g.beginPath(); g.arc(o, o, 200, a(0), a(4)); g.stroke(); g.strokeStyle = '#d9a63a'; g.beginPath(); g.arc(o, o, 200, a(4), a(6)); g.stroke(); g.strokeStyle = '#b3201a'; g.beginPath(); g.arc(o, o, 200, a(6), a(10)); g.stroke(); g.fillStyle = g.strokeStyle = '#1c1c1e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 50px Georgia, serif'; for (let i = 0; i <= 10; i++) { const x = Math.cos(a(i)), y = Math.sin(a(i)); g.lineWidth = 7; g.beginPath(); g.moveTo(o + 178 * x, o + 178 * y); g.lineTo(o + 222 * x, o + 222 * y); g.stroke(); g.fillText(String(i), o + 143 * x, o + 143 * y); } g.font = 'bold 40px Georgia, serif'; g.fillText('WAVE', o, 392);
  g.save(); g.translate(o, o); g.rotate(a(7)); g.fillStyle = '#1c1c1e'; g.beginPath(); g.moveTo(-60, -13); g.lineTo(196, 0); g.lineTo(-60, 13); g.fill(); g.restore(); g.beginPath(); g.arc(o, o, 28, 0, 7); g.fill(); g.fillStyle = '#c69a40'; g.beginPath(); g.arc(o, o, 13, 0, 7); g.fill();
  g.fillStyle = '#f4efdf'; g.fillRect(0, 512, W, 340); g.strokeStyle = '#1c1c1e'; g.lineWidth = 8; g.strokeRect(12, 524, W - 24, 317); g.fillStyle = '#1c1c1e'; g.font = 'bold 60px Georgia, serif'; g.fillText('Please do not', o, 583); g.fillText('turn the dial', o, 650); g.fillStyle = '#b3201a'; g.fillText('past 6.', o, 717); g.fillStyle = '#1c1c1e'; g.font = '33px Georgia, serif'; g.fillText(engines > 1 ? `Engines needed today: ${engines.toLocaleString('en')}` : 'Engines needed today: 1', o, 792); return c; }
// A line drawn on the wall in red chalk (white was not to be seen on the pale tiles), with who and how high: below the dial in the same picture, clear where there is no chalk. above: the words stand over the line, or under it where the wall ends too soon
export const CHALK = { from: 852, size: 168 }, chalkSize = edge => { const high = Math.max(0.55, Math.min(2.4, 0.5 * edge)); return { high, long: 7.2 * high }; };
export function chalkMark(slope, side, edge) { const m = thing(), S = chalkSize(edge), a = S.long / 2, z = y => slope * y - 0.13, l = side > 0 ? a : -a; m.skin([[l, S.high, z(S.high)], [-l, S.high, z(S.high)], [-l, 0, z(0)], [l, 0, z(0)]], [[0, 1, 2], [0, 2, 3]], p => [p[0] === -l ? 255 : 0, p[1] > 0 ? 213 : 255, 0, ART]); return m; }
export function chalkArt(who, y, above) { const c = document.createElement('canvas'), W = 512, H = CHALK.size; c.width = W; c.height = H; const g = c.getContext('2d'), line = above ? H - 12 : 12; g.strokeStyle = g.fillStyle = 'rgb(176,44,26)'; g.lineCap = 'round';
  for (let k = 0; k < 3; k++) { g.lineWidth = 12 - 3 * k; g.beginPath(); for (let i = 0; i <= 24; i++) { const x = 10 + (W - 20) * i / 24, q = line + 1.6 * Math.sin(i * 1.7 + k * 2) + (k - 1) * 2; if (i) g.lineTo(x, q); else g.moveTo(x, q); } g.stroke(); }
  g.save(); g.translate(W / 2, above ? H / 2 - 12 : H / 2 + 12); g.scale(0.46, 1); g.rotate(-0.012); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 116px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive'; g.fillText(`${who}  ${y.toFixed(2)} m`, 0, 0, 2 * W - 60); g.restore(); return c; }
