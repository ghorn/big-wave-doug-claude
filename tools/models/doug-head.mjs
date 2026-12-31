// Uncle Doug's head, sculpted. Millimetres from the middle between his ears: x ahead, y up, z to his right. In the rest space of src/play/doug.js that place is HC.
import { Clay, clamp, ss, smin, smax, unit, cross, tube, line, noise } from './sculpt.mjs';
export const HC = [0.016, 1.632, 0], EYE = [65.5, 18.5, 31.2], R = 11.8;
// the opening between his lids, seen from the front, for eyes wide awake: inner corner, highest and lowest point, outer corner
const IN = -14.2, OUT = 13.4, open = z => { const t = clamp((z - IN) / (OUT - IN), 0, 1), tilt = -1.6 + 2.6 * t; return [tilt + 6.6 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.80), tilt - 5.4 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.25)), 0.85)]; };
export const lipY = z => -54.4 + 0.0012 * z * z - 0.9 * Math.exp(-((z / 5) ** 2)), MOUTH = 26;
const c = new Clay();
c.ball([-13, 37, 0], [97, 90, 75], 1).ball([28, 58, 0], [56, 52, 60], 24).ball([-62, 22, 0], [47, 50, 60], 34).ball([-58, -28, 0], [34, 30, 46], 30) // skull, forehead, back of the head
  .ball([20, -34, 0], [58, 68, 47], 26) // face
  .stroke([[-6, -14, 55, 9], [-6, -50, 46, 10], [6, -73, 38.5, 10.5], [36, -90, 25, 11], [60, -93, 11, 12]], 24) // jaw
  .ball([66, -91, 0], [17.5, 15, 18], 14).ball([75, -90, 6], [8, 9, 10], 14) // chin
  .stroke([[66, -15, 38, 10.5], [52, -9, 51, 9.5], [24, -6, 61, 6], [-4, -7, 63, 5]], 24).ball([20, -40, 44], [30, 36, 15.5], 22) // cheekbone
  .ball([57, -35, 34], [21, 24, 18], 18).ball([50, -60, 34], [20, 20, 14], 16) // cheek
  .ball([60, -52, 0], [27, 25, 30], 16) // the round of the teeth
  .stroke([[82, 33, 4, 7], [82.5, 37, 18, 7.5], [76, 39, 34, 7], [62, 34, 48, 6]], 13) // brow
  .ball([92, 14, 33], [23, 11.5, 18], 10, { cut: true }).ball([71, 3, 32], [9, 8, 17], 12).ball([66, 27, 45], [12, 7, 9], 10) // socket
  .hand((x, y, z, d) => d + 2.6 * Math.exp(-(((x - 40) / 20) ** 2 + ((y - 30) / 22) ** 2 + ((z - 68) / 14) ** 2)) + 1.6 * Math.exp(-(((x - 48) / 16) ** 2 + ((y + 44) / 15) ** 2 + ((z - 46) / 12) ** 2))) // temple; the hollow of the cheek
// nose
c.stroke([[80, 30, 0, 6.8], [86.5, 17, 0, 6.2], [95, 2, 0, 7.2], [101, -11, 0, 7.6]], 9).ball([83, -8, 8], [15, 19, 9.5], 10).ball([104.5, -16.5, 0], [9, 8.2, 8.6], 6).ball([101.5, -17, 6], [8, 7, 6], 5)
  .ball([92.5, -20.5, 12.6], [10, 7.6, 6.2], 4).stroke([[103, -23, 0, 4.2], [96, -26, 0, 4.0], [88, -29.5, 0, 5]], 6)
  .ball([95.5, -27.5, 7.6], [7.0, 4.6, 3.4], 2.2, { cut: true, axes: [unit([1, 0.1, -0.35]), [0, 1, 0], unit([0.35, 0, 1])] }) // nostril
  .crease([[98, -11, 13.5, 2.2, 0.4], [90.5, -11.5, 17.2, 2, 1.3], [84.5, -18, 18.8, 2, 1.7], [84.5, -26, 17.4, 2, 1.1]]);
// mouth
c.ball([82, -35, 0], [10, 9, 13], 10).crease([[89, -33, 4.6, 2.2, -0.5], [89.5, -46.5, 5.8, 2.4, -0.7]]).crease([[91, -34, 0, 3.2, 0.5], [91.5, -46, 0, 3.4, 0.6]]) // philtrum
  .stroke([[86.2, -51.6, 0, 3.1], [85.8, -51.1, 5.5, 3.1], [82.6, -51.9, 13, 2.8], [78.2, -53.0, 20, 2.4], [74.8, -54.6, 25.5, 2.2]], 3.2).stroke([[84.6, -58.4, 0, 3.7], [83.9, -58.3, 7, 3.7], [80.1, -57.3, 16, 3.1], [74.8, -55.4, 24.5, 2.4]], 3.2).crease([[89.2, -47.6, 0, 1.5, -0.25], [89.4, -46.5, 5.2, 1.5, -0.32], [85.6, -48.3, 13, 1.4, -0.25], [79, -51.4, 22, 1.4, -0.1]])
  .crease([[91, -55.2, 0, 1.7, 1.5], [90, -54.4, 7, 1.7, 1.4], [85, -54.2, 15, 1.7, 1.4], [77, -54.2, 24, 1.8, 1.5], [73, -55, 28, 2.4, 0.6]])
  .crease([[84, -69, 0, 6, 1.9], [80, -68, 13, 5.5, 1.3], [73, -64, 24, 5, 0.2]]) // under the lower lip
  .crease([[74, -55, 28.5, 3.2, 1.1], [71, -60, 30.5, 3.4, 0.6], [68, -66, 31.5, 3.4, 0.1]]) // corner
  .crease([[84, -19, 21, 2.6, 0.5], [81.5, -30, 27, 3.4, 1.5], [77, -42, 32.5, 3.8, 1.5], [71, -54, 36.5, 4.2, 0.7], [66, -62, 38, 4.4, 0.1]]).crease([[79, -22, 30, 6, -0.7], [77, -32, 35, 7, -1.5], [70, -46, 40, 7, -1.0], [64, -58, 42, 7, -0.1]]) // from the nose past the mouth, and the cheek that hangs over it
  .crease([[72, -62, 31, 3, 0.1], [70, -72, 30.5, 3.4, 0.35], [66, -82, 29, 4, 0.1]]);
// lids: a shell round the ball of the eye, cut open
c.hand((x, y, z, d) => { const ex = x - EYE[0], ey = y - EYE[1], ez = z - EYE[2], r = Math.sqrt(ex * ex + ey * ey + ez * ez); if (r > 34) return d;
  const shell = smax(Math.sqrt(ex * ex + (ey * 0.985) ** 2 + (ez * 0.90) ** 2) - R - 2.3, -ex - 2, 8); d = smin(d, shell, 5.5);
  { const [hi] = open(ez), k = ss(IN - 4, IN + 7, ez) * ss(OUT + 7, OUT - 5, ez); // the fold of the upper lid, and the skin that hangs over it on the outside
    const f = ey - hi - 4.2 - 0.05 * (ez + 4) ** 2 * 0.1; d += ss(-3, 4, ex) * k * (0.95 * Math.exp(-((f / 1.25) ** 2)) - 1.3 * Math.exp(-(((f - 3.4) / 2.6) ** 2)) * (0.6 + 0.8 * ss(-6, 10, ez)));
    const [, lo] = open(ez), g = ey - lo; d += ss(-3, 4, ex) * k * (-0.7 * Math.exp(-(((g + 6.5) / 2.8) ** 2)) + 0.5 * Math.exp(-(((g + 11 + 0.12 * (ez - 2)) / 2.2) ** 2)) + 0.45 * Math.exp(-(((g + 3) / 0.9) ** 2))); }
  if (ex > -3) { const [hi, lo] = open(ez), side = Math.min(ez - IN, OUT - ez), op = Math.min(hi - ey, ey - lo, side * 0.9 + 0.1), floor = r - (R - 1.6), back = ex - (2 + 0.16 * Math.max(0, Math.abs(ez) - 8)), hole = -Math.min(op, floor, back); d = smax(d, -hole, 1.1); } return d; }, [EYE[0], EYE[1], EYE[2], 34]);
// ear. a: back along it, b: up, n: out of it
const EA = unit([-0.88, 0.08, 0.46]), EB = unit([-0.20, 0.97, 0.06]), EN = unit(cross(EB, EA)).map(v => -v), EO = [-9, -6, 69.5], n0 = EN[2] < 0 ? -1 : 1, E = (a, b, n, ...o) => [0, 1, 2].map(i => EO[i] + EA[i] * a + EB[i] * b + EN[i] * n * n0).concat(o), AX = [EA, unit(cross(EN, EA)), EN];
export const inEar = (x, y, z) => { const p = [x - EO[0], y - EO[1], z - EO[2]], q = v => p[0] * v[0] + p[1] * v[1] + p[2] * v[2]; return [q(EA), q(EB), q(EN) * n0]; };
const ear = new Clay().ball(E(15, 6, 0), [16.5, 27, 2.7], 1, { axes: AX }).ball(E(12, -2, -4.5), [11, 12.5, 4.5], 5, { axes: AX }).ball(E(9, -23, 0.4), [8.5, 9.5, 3.8], 7, { axes: AX }) // plate, lobe
  .stroke([E(10, -1, 1.0, 2.0), E(3, 5, 2.4, 2.4), E(1.5, 15, 3.4, 2.9), E(6, 26, 3.6, 3.1), E(15, 32, 3.4, 3.2), E(25, 28.5, 3.2, 3.2), E(31, 18, 3.0, 3.0), E(31.5, 6, 2.6, 2.7), E(28, -6, 2.0, 2.5), E(21, -16, 1.4, 2.6), E(14, -24, 0.8, 3)], 2.6) // helix
  .stroke([E(12, -14, 1.8, 2.6), E(20, -9, 2.0, 2.5), E(23.5, 1, 2.2, 2.6), E(21, 11, 2.0, 2.8), E(15, 18, 1.4, 2.6), E(9, 23, 1.0, 2)], 4).stroke([E(20, 12, 2.0, 2.4), E(12, 13.5, 1.2, 1.8), E(6, 13, 0.8, 1.5)], 4) // antihelix and its lower branch
  .ball(E(11.5, -2.5, 4.5), [9.5, 10.5, 5.4], 3, { cut: true, axes: AX }).ball(E(2, -4.5, 3.2), [4.2, 6, 3.6], 3.5, { axes: AX }).ball(E(11.5, -13.6, 2.6), [4.6, 3, 3], 3, { axes: AX }); // the bowl, the flap before it, the one below it
c.hand((x, y, z, d) => smin(d, ear.d(x, y, z), 4.5), [...E(14, 4, 0), 46]);
// neck, of the same shape as in doug.js, a little more of it
const Y0 = 1632, W = ([x, y, z, r]) => [x * 1000 - 16, y * 1000 - Y0, z * 1000, r * 1000];
const NECK = new Clay().stroke([W([-0.030, 1.44, 0, 0.0635]), W([-0.010, 1.58, 0, 0.0475])], 40, { n: 1 }).stroke([W([-0.036, 1.516, 0.018, 0.034]), W([-0.022, 1.448, 0.130, 0.038])], 50, { n: 1 })
  .stroke([W([0.050, 1.440, 0.014, 0.0095]), W([0.032, 1.490, 0.034, 0.0105]), W([-0.004, 1.560, 0.049, 0.0115])], 14).stroke([W([0.034, 1.455, 0, 0.013]), W([0.040, 1.500, 0, 0.014]), W([0.046, 1.525, 0, 0.011])], 16).ball([30, -99, 0], [38, 11, 27], 22);
c.hand((x, y, z, d) => smin(d, NECK.d(x, y, z), 20), [-10, -130, 0, 190]);
c.crease([[52, -112, 0, 3.4, 0.8], [40, -112, 30, 3.4, 0.8], [18, -100, 50, 3.4, 0.2]]).crease([[33, -138, 0, 2.2, 0.8], [24, -136, 26, 2.2, 0.7], [8, -128, 46, 2.2, 0.2]]);
{ const d = c.d.bind(c); c.d = (x, y, z) => d(x, y, Math.sqrt(z * z + 3)); } // no ridge down the middle
export const clay = c, field = (x, y, z) => c.d((x - HC[0]) * 1000, (y - HC[1]) * 1000, z * 1000) / 1000, opening = open;
export { ear, E as onEar };
// Where his hair grows, above 0 inside, mm from the edge: the same rule as crop() in src/play/doug.js.
export const crop = (x, y, z) => { const low = Math.max(-60 + 52 * ss(-34, -20, x), -10 + 36 * ss(26, 38, x)); return Math.min(85 - 0.26 * Math.max(0, x + 30) - y, y - low, 64 - 0.9 * Math.max(0, y - 46) - x, z > 60 ? (88.5 - z) * 2 : 1000); };
// The same, as it really grows: no straight edges. The corner at the temple is round, the hair before the ear runs out to a point, and the edge wanders by some millimetres. For the hairs and for what is painted under them
export const grown = (x, y, z) => { const top = 85 - 0.26 * Math.max(0, x + 30) - y, front = 57 - 0.9 * Math.max(0, y - 46) - 0.30 * Math.max(0, 34 - y) - x, k = 22, h = clamp(0.5 + (front - top) / (2 * k), 0, 1), soft = front + (top - front) * h - k * h * (1 - h); return Math.min(crop(x, y, z), soft) - 9 * noise(x * 0.10 + 3, y * 0.10, z * 0.10) - 3 * noise(x * 0.3, y * 0.3, z * 0.3 + 9) + 5; };
