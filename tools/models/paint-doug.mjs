// The colour, the gloss and the fine lines of Doug's skin, worked out once for every point of his maps. Millimetres as in doug-head.mjs.
import { clamp, ss, noise, cells, tube, line } from './sculpt.mjs'; import { EYE, R, lipY, opening, inEar, grown } from './doug-head.mjs';
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), mul = (a, b) => a.map((v, i) => v * b[i]), G = (x, y, z, cx, cy, cz, rx, ry, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2));
const fbm = (x, y, z, f) => (noise(x * f, y * f, z * f) * 0.55 + noise(x * f * 2.1 + 9, y * f * 2.1, z * f * 2.1) * 0.3 + noise(x * f * 4.3, y * f * 4.3 + 5, z * f * 4.3) * 0.15);
// how much a point is red of the lips: the bow above, the full one below
export const lipRed = (x, y, z) => { const a = Math.abs(z), d = y - lipY(a), t = ss(27.5, 19, a), hi = (4.7 - 1.2 * Math.exp(-((a / 2.6) ** 2)) + 1.0 * Math.exp(-(((a - 6) / 4) ** 2))) * t + 0.3, lo = (6.3 - 0.0045 * a * a) * t + 0.3; return x < 62 ? 0 : (d > 0 ? ss(hi + 0.7, hi - 0.7, d) : ss(lo + 1.0, lo - 1.0, -d)) * ss(27.5, 25, a); };
// furrows of age: signed height in mm
const LINES = [];
for (const [y, w, o] of [[52, 0.62, 0], [61, 0.75, 1.7], [70.5, 0.7, 3.1], [79, 0.45, 4.4]]) LINES.push([line([-46, -30, -15, 0, 15, 30, 46].map((z, i) => [84 - 0.0085 * z * z - (y - 52) * 0.12, y + 2.2 * Math.cos(z / 21 + o * 0.3) - 0.0022 * z * z + 1.2 * Math.sin(i * 2.1 + o), z, 0]), 8), 1.5, w, false]);
for (const [a, l, w] of [[0.62, 17, 0.34], [0.32, 21, 0.42], [0.02, 22, 0.40], [-0.30, 20, 0.36], [-0.62, 16, 0.28]]) LINES.push([line([0, 0.35, 0.7, 1].map(t => [62 - 11 * t - 4, EYE[1] - 1 + Math.sin(a) * (4 + l * t) - 2.4 * t * t, 46.5 + Math.cos(a) * l * 0.55 * t + 1.5, 0]), 6), 1.15, w, true]);
LINES.push([line([[86, 28, 5.5, 0], [87.5, 37, 6.2, 0], [86.5, 45, 7.5, 0]], 6), 1.4, 0.34, true]);
const TUBES = LINES.map(([L, w, d, two]) => { let c = [0, 0, 0], r = 0; for (const p of L) for (let i = 0; i < 3; i++) c[i] += p[i] / L.length; for (const p of L) r = Math.max(r, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])); return { f: tube(L), w, d, two, c, r: r + 3 * w }; });
export const wrinkle = (x, y, z) => { let h = 0; for (const { f, w, d, two, c, r } of TUBES) { const Z = two ? Math.abs(z) : z; if (Math.hypot(x - c[0], y - c[1], Z - c[2]) > r + 8) continue; /* the skin lies a few mm before or behind the line */ const e = f(x, y, Z); if (e < 3.4 * w + 4) h -= d * Math.exp(-((Math.max(0, e - 0.0) / (w + 1.2)) ** 2)) * (0.65 + 0.5 * noise(x * 0.2, y * 0.2, z * 0.2)); }
  const neck = ss(-110, -124, y) * ss(-182, -160, y); if (neck > 0) h += neck * 0.20 * Math.sin(y * 0.40 + 11 * noise(x * 0.035, y * 0.05, z * 0.035)) * noise(x * 0.05, y * 0.09, z * 0.05); return h; };
// relief finer than the sculpture, mm: furrows, pores, the lines of the lips, a little unevenness
export function relief(x, y, z) { const red = lipRed(x, y, z), nose = G(x, y, Math.abs(z), 100, -14, 5, 14, 14, 14), cheek = G(x, y, Math.abs(z), 70, -26, 34, 16, 20, 16), [c] = cells(x * 0.95, y * 0.95, z * 0.95), pore = ss(0.34, 0.05, c); let h = wrinkle(x, y, z) + 0.22 * fbm(x, y, z, 0.35) - pore * (0.075 + 0.15 * nose + 0.12 * cheek) * (1 - red);
  if (red > 0) h -= red * 0.16 * (0.5 + 0.5 * Math.sin(Math.atan2(z, 40) * 95 + 2.4 * noise(z * 0.5, y * 0.35, 3))) * (0.5 + 0.5 * noise(z * 0.7, y * 0.2, 1)); return h; }
// place, way the surface faces, light that reaches it (0..1), how bulging (+) or hollow (-): colour in sRGB 0..1, roughness 0..1, how thin 0..1
export function paint(x, y, z, n, ao, bulge) {
  const a = Math.abs(z), front = ss(5, 45, x), [ea, eb, en] = inEar(x, y, a), ear = ss(-1, 10, ea) * ss(-40, -32, eb) * ss(42, 36, eb) * ss(-14, -4, en) * ss(48, 40, ea) * ss(61, 68, a);
  let c = [0.700, 0.468, 0.370]; const v = fbm(x, y, z, 0.045), w = fbm(x + 40, y, z, 0.16); c = mul(c, [0.93 + 0.13 * v, 0.88 + 0.22 * v, 0.86 + 0.26 * v]); c = mul(c, [0.985 + 0.03 * w, 0.95 + 0.10 * w, 0.94 + 0.12 * w]);
  const tint = (m, k) => { c = mix(c, mul(c, m), clamp(k, 0, 1)); };
  tint([1.03, 0.80, 0.74], front * (0.75 * G(x, y, a, 70, -20, 40, 24, 17, 20) + 0.95 * G(x, y, a, 106, -18, 2, 13, 12, 13) + 0.4 * G(x, y, a, 92, -20, 14, 10, 9, 7) + 0.35 * G(x, y, a, 76, -92, 0, 16, 14, 18))); // blood: cheeks, nose, chin
  tint([1.02, 0.97, 0.92], ss(38, 62, y) * front * 0.7); tint([1.03, 0.86, 0.80], ss(66, 112, y) * 0.85); // forehead golden, the sun on top
  tint([0.86, 0.80, 0.84], 0.60 * G(x, y, a, 76, 6, 29, 14, 7, 14) + 0.5 * G(x, y, a, 78, 22, 17, 12, 9, 6)); tint([0.96, 0.82, 0.78], 0.7 * G(x, y, a, 76, 27, 33, 12, 6, 15)); // round the eyes
  tint([1.04, 0.76, 0.70], ear * 0.85); tint([0.90, 0.72, 0.68], ear * ss(0.75, 0.35, ao));
  tint([1.0, 0.90, 0.86], ss(-105, -135, y) * ss(0.2, 0.7, n[0]) * 0.8 * (0.5 + 0.8 * fbm(x, y, z, 0.12))); // the red triangle of the throat
  // beard, shaved this morning: grey under the skin, and its dots
  const jaw = ss(-40 + 0.25 * Math.max(0, a - 26), -52, y - (a < 24 && y > -47 ? 7 : 0)) * ss(-128, -106, y) * ss(-8, 14, x) * (1 - lipRed(x, y, z)) * (1 - 0.8 * G(x, y, a, 88, -40, 0, 9, 9, 2.6)), [q, id] = cells(x * 1.25 + 7, y * 1.25, z * 1.25), stub = ss(0.30, 0.12, q); c = mix(c, [0.56, 0.455, 0.41], jaw * 0.20); c = mix(c, id > 0.45 ? [0.70, 0.66, 0.62] : [0.36, 0.32, 0.30], jaw * stub * 0.45);
  // sun spots, freckles, fine red veins
  const [f, fi] = cells(x * 0.085 + 3, y * 0.085, z * 0.085), old = ss(0.34 * fi + 0.02, 0.34 * fi - 0.16, f + 0.45 * (fbm(x, y, z, 0.4) - 0.5)) * step(0.70, fi) * (0.35 + 0.65 * ss(30, 80, y)); c = mix(c, [0.58, 0.385, 0.30], old * 0.36); const [g, gi] = cells(x * 0.42, y * 0.42 + 5, z * 0.42); c = mix(c, [0.60, 0.40, 0.30], ss(0.30, 0.12, g) * step(0.55, gi) * 0.30 * (0.4 + 0.6 * v));
  const vein = Math.abs(noise(x * 0.45, y * 0.45, z * 0.45 + 20) - 0.5); c = mix(c, [0.72, 0.36, 0.31], ss(0.035, 0.0, vein) * 0.30 * clamp(G(x, y, a, 74, -20, 38, 14, 14, 12) + G(x, y, a, 98, -18, 10, 9, 9, 7), 0, 1));
  // hollows of the skin are redder and darker, what sticks out is paler
  c = mul(c, mix([1, 1, 1], [0.86, 0.72, 0.68], clamp(-bulge, 0, 1) * 0.75)); c = mul(c, mix([1, 1, 1], [1.03, 1.05, 1.06], clamp(bulge, 0, 1) * 0.6)); { const h = wrinkle(x, y, z); tint([0.84, 0.70, 0.66], clamp(-h * 1.5, 0, 0.75)); }
  const [pc] = cells(x * 0.95, y * 0.95, z * 0.95); tint([0.88, 0.80, 0.78], ss(0.30, 0.05, pc) * (0.22 + 0.5 * G(x, y, a, 100, -14, 5, 14, 14, 14)));
  let rough = 0.50 - 0.10 * G(x, y, a, 100, -12, 0, 14, 22, 14) - 0.09 * ss(30, 60, y) * front - 0.11 * ss(80, 118, y) + 0.05 * jaw + 0.08 * (w - 0.5), thin = Math.max(ear * 0.95 * ss(0.4, 5, ea), 0.55 * G(x, y, a, 94, -21, 14, 7, 7, 5));
  { const red = lipRed(x, y, z), t = Math.abs(y - lipY(a)); c = mix(c, mix([0.64, 0.39, 0.345], [0.70, 0.465, 0.405], noise(x * 0.4, y * 0.4, z * 0.4)), red * 0.50); tint([0.62, 0.42, 0.40], red * ss(1.6, 0.2, t)); rough = rough + (0.36 - rough) * red; }
  if (x > 80 && y < -23 && y > -36 && a < 13) { tint([0.42, 0.27, 0.24], ss(0.55, 0.22, ao)); } // inside the nostrils
  { const ex = x - EYE[0], ey = y - EYE[1], ez = a - EYE[2], r = Math.hypot(ex, ey, ez); if (r < 22 && ex > -3) { const [hi, lo] = opening(ez), op = Math.min(hi - ey, ey - lo), k = ss(-19, -13, ez) * ss(18, 12, ez), rim = ss(-1.7, -0.3, op) * k * ss(R + 3.6, R + 1.6, r); c = mix(c, [0.76, 0.46, 0.41], rim * 0.75); rough += (0.20 - rough) * rim * ss(-1.2, 0, op); c = mix(c, [0.70, 0.36, 0.33], ss(-0.2, 0.8, op) * k); if (op > 0) rough = 0.16; if (ey > 0) c = mix(c, [0.40, 0.26, 0.22], ss(-1.5, -0.5, op) * ss(0.5, -0.5, op) * k * 0.55); } }
  // grey hair, cropped: what is seen of it between and under the hairs
  { const g = grown(x, y, a), lock = noise(x * 0.11 + 7, y * 0.05, z * 0.11), on = ss(-7, y > 20 ? 19 : 8, g + 10 * (lock - 0.5) + 7 * (noise(x * 0.35, y * 0.16, z * 0.35) - 0.5)) * (1 - ear), side = ss(-62, -12, x), s = noise(x * 1.6, y * 0.55, z * 1.6), t = noise(x * 0.5, y * 0.3, z * 0.5); c = mix(c, mix(mix([0.27, 0.262, 0.258], [0.40, 0.392, 0.385], side), mix([0.50, 0.492, 0.485], [0.66, 0.652, 0.64], side), clamp(0.45 * s + 0.35 * t + 0.75 * (lock - 0.35), 0, 1)), on * (0.45 + 0.40 * ss(2, 24, g))); rough += (0.72 - rough) * on; const top = ss(-60, -8, g) * (1 - on) * ss(30, 60, y); c = mix(c, [0.66, 0.60, 0.56], top * ss(0.30, 0.14, q) * 0.35); }
  { const br = brow(x, y, a); c = mix(c, [0.56, 0.48, 0.42], br * 0.42); rough += (0.65 - rough) * br * 0.6; }
  return { c: c.map(v => clamp(v, 0.02, 0.97)), rough: clamp(rough, 0.12, 0.9), thin: clamp(thin, 0, 1) };
}
const step = (a, x) => x < a ? 0 : 1;
export const browLine = z => 40.6 + 3.4 * Math.sin(clamp((z - 8) / 46, 0, 1) * 2.7) - 0.004 * Math.max(0, z - 38) ** 2; // the middle of the brow
export const brow = (x, y, z) => { const w = 3.3 * ss(6, 13, z) * (1 - 0.55 * ss(30, 52, z)); return x < 45 ? 0 : ss(w + 1.2, w - 2.2, Math.abs(y - browLine(z))) * ss(7, 11, z) * ss(54, 46, z); };
