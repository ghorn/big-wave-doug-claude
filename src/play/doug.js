// Uncle Doug: his shape, clothes, ukulele, seven shirts and longboard. The body machinery is in body.js.
import { sub, add, scale, dot, cross, norm, mixv } from '../math.js';
import { Shape, Figure, pack, unbake, figureProgram, figureCode, ahead, makeRig, skin, thin, clip, rim, lines, gradient, settle, clamp, ss, qaxis, qmul, qrot, facing, GLASS } from './body.js';
import { createChord } from './chord.js'; import { gunzip } from '../atlas.js'; import { pull } from '../pull.js'; import { PRINTS, printCanvas, nextShirt } from './prints.js';
export const MAT = { skin: 0, shirt: 1, shorts: 2, hair: 3, eye: 4, wood: 5, leather: 6, metal: 7, string: 8, mouth: 9, frame: 10, throat: 11, lens: GLASS };
export const RIG = makeRig(), J = RIG.J, HC = [0.016, 1.632, 0]; // HC: between the ears
const h = (x, y, z) => [HC[0] + x, HC[1] + y, HC[2] + z];

// ---------- the man
function trunk(s, k = 0) { // k: how much wider than the body, for clothes
  return s.group([0, 1.2, 0.05], 0.52).ball([-0.012, 1.285, 0], [0.122 + k, 0.215, 0.168 + k], 0.05).cone([-0.03, 1.395, 0], [-0.016, 1.405, 0.150], 0.082 + k, 0.062 + k, 0.06)
    .ball([0.066, 1.315, 0.078], [0.052 + k, 0.066, 0.088], 0.05).ball([0.040, 1.095, 0], [0.128 + k, 0.150, 0.158 + k], 0.09).ball([-0.02, 1.06, 0.055], [0.108 + k, 0.14, 0.118 + k], 0.06)
    .cone([-0.062, 1.33, 0.095], [-0.045, 1.13, 0.085], 0.062 + k, 0.062 + k, 0.06).ball([-0.008, 0.955, 0], [0.120 + k, 0.115, 0.172 + k], 0.07);
}
export const BODY = trunk(new Shape()).ball([-0.062, 0.895, 0.078], [0.090, 0.095, 0.088], 0.05)
  .cone([-0.035, 1.535, 0.022], [-0.022, 1.445, 0.125], 0.040, 0.036, 0.05).cone([-0.030, 1.44, 0], [0.002, 1.58, 0], 0.066, 0.061, 0.05).cone([0.052, 1.445, 0.022], [0.012, 1.56, 0.052], 0.012, 0.013, 0.035) // shoulders into the neck, neck, the cord from ear to breastbone
  .cone([0.058, 1.43, 0.03], [0.022, 1.445, 0.15], 0.012, 0.011, 0.03) // collarbone
  .ball([0.122, 1.29, 0.083], [0.006, 0.0075, 0.0075], 0.006).ball([0.176, 1.055, 0], [0.018, 0.011, 0.009], 0.012, 1) // navel
// Arms, legs, feet and hands, for any rider on this skeleton. m: how much thicker than Doug's.
export function limbs(BODY, m = 0) { BODY
  .group([0, 1.22, 0.36], 0.32).ball(add(J.shoulder, [0, -0.012, 0.004]), [0.066, 0.070, 0.064], 0.05).cone(J.shoulder, J.elbow, 0.053 + m, 0.041 + m, 0.04).cone([0.016, 1.345, 0.262], [0.012, 1.265, 0.330], 0.036 + m, 0.034 + m, 0.03).cone([-0.040, 1.35, 0.245], [-0.040, 1.25, 0.335], 0.036 + m, 0.030 + m, 0.03)
  .cone(J.elbow, J.wrist, 0.040 + m, 0.026 + 0.5 * m, 0.02).cone([0.010, 1.185, 0.405], [0.018, 1.115, 0.480], 0.036 + m, 0.027 + m, 0.035).cone([-0.030, 1.180, 0.400], [-0.008, 1.10, 0.483], 0.032, 0.026, 0.03).ball([-0.050, 1.196, 0.379], 0.021, 0.02).ball([0.006, 1.04, 0.560], [0.022, 0.018, 0.018], 0.02)
  .group([0, 0.5, 0.12], 0.52).cone([0, 0.90, 0.096], J.knee, 0.094 + m, 0.060 + m, 0.04).ball([0.036, 0.72, 0.108], [0.060, 0.17, 0.066], 0.05).ball([-0.034, 0.70, 0.102], [0.052, 0.16, 0.058], 0.05).ball([0.034, 0.515, 0.119], [0.034, 0.036, 0.032], 0.03)
  .cone([0.000, 0.49, 0.118], J.ankle, 0.050 + m, 0.031 + 0.5 * m, 0.03).ball([-0.042, 0.375, 0.128], [0.042 + m, 0.105, 0.050 + m], 0.045).cone([0.026, 0.45, 0.120], [0.008, 0.16, 0.134], 0.026, 0.022, 0.03).ball([-0.018, 0.098, 0.165], 0.014, 0.018).ball([-0.012, 0.106, 0.106], 0.015, 0.018).cone([-0.060, 0.17, 0.134], [-0.066, 0.06, 0.133], 0.011, 0.018, 0.03);
// Foot: heel, arch, ball and five toes. Flat below.
{ BODY.group([0.05, 0.04, 0.14], 0.17).ball([-0.056, 0.032, 0.134], [0.036, 0.034, 0.033], 0.03).cone([-0.02, 0.055, 0.136], [0.085, 0.036, 0.139], 0.036, 0.022, 0.04).cone([-0.05, 0.022, 0.146], [0.096, 0.020, 0.176], 0.022, 0.018, 0.035).ball([0.108, 0.024, 0.128], [0.030, 0.022, 0.024], 0.03);
  const T = [[0.120, 0.119, 0.176, 0.118, 0.0145], [0.128, 0.142, 0.176, 0.146, 0.0095], [0.122, 0.158, 0.165, 0.166, 0.009], [0.114, 0.173, 0.150, 0.183, 0.0085], [0.100, 0.187, 0.132, 0.198, 0.0085]]; for (const [x, z, X, Z, r] of T) BODY.cone([x - 0.03, 0.022, z - 0.004], [X, r + 0.0005, Z], r + 0.002, r, 0.009); }
// Hand, in the frame of the wrist: fingers slightly bent and apart, so the skin between them stays separate.
{ const d = norm(sub(J.knuckle, J.wrist)), T = [1, 0, 0], f = norm(sub(T, scale(d, dot(T, d)))), n = norm(cross(f, d)), W = (a, b, c) => add(J.wrist, add(scale(d, a), add(scale(f, b), scale(n, c)))); // along the fingers, toward the thumb, out of the palm
  BODY.group(W(0.09, 0.01, 0.01), 0.15).cone(J.wrist, W(0.03, 0.0, 0), 0.025, 0.022, 0.02);
  for (const [b, w] of [[0.028, 0.0135], [0.010, 0.0145], [-0.009, 0.0135], [-0.027, 0.0125]]) BODY.cone(W(0.012, b * 0.62, 0), W(0.090, b, -0.001), w + 0.003, w - 0.001, 0.018);
  BODY.ball(W(0.040, 0.026, 0.012), 0.0165, 0.025).ball(W(0.045, -0.022, 0.010), 0.015, 0.02);
  for (const [b, l, w, sp] of [[0.031, 0.070, 0.0092, 0.10], [0.0105, 0.080, 0.0096, 0.02], [-0.010, 0.073, 0.0090, -0.06], [-0.030, 0.057, 0.0080, -0.15]]) { const a = W(0.090, b, 0), m = W(0.090 + 0.45 * l, b + 0.45 * l * sp, 0.004), e = W(0.090 + l, b + l * sp, 0.016); BODY.cone(a, m, w + 0.0006, w, 0.007).cone(m, e, w, w * 0.84, 0.005); }
  const a = W(0.022, 0.028, 0.008), m = W(0.062, 0.058, 0.020), e = W(0.098, 0.066, 0.026); BODY.cone(a, m, 0.017, 0.0115, 0.015).cone(m, e, 0.0115, 0.009, 0.006); BODY.thumb = p => dot(sub(p, J.wrist), f) > 0.0485 - 0.25 * Math.max(0, 0.075 - dot(sub(p, J.wrist), d)) && dot(sub(p, J.wrist), d) > 0.025; BODY.hand = p => dot(sub(p, J.wrist), d); }
  return BODY; }
limbs(BODY);
// Head. A long, weathered face: heavy brow, small deep-set eyes, wedge nose, strong chin with soft skin under it.
export const EYE = h(0.0655, 0.0125, 0.0310), EYE_R = 0.0118, MOUTH = h(0.088, -0.066, 0);
export const HEAD = new Shape().group(h(0, 0, 0), 0.2).ball(h(-0.012, 0.027, 0), [0.097, 0.077, 0.0765], 0.02).ball(h(0.018, 0.032, 0), [0.066, 0.064, 0.065], 0.05).ball(h(0.026, -0.028, 0), [0.058, 0.080, 0.056], 0.03)
  .cone(h(-0.012, -0.040, 0.050), h(0.062, -0.092, 0.020), 0.017, 0.019, 0.035).ball(h(0.072, -0.097, 0), [0.019, 0.018, 0.024], 0.025).ball(h(0.030, -0.095, 0), [0.050, 0.022, 0.036], 0.04) // jaw, chin, under the chin
  .cone(h(0.056, -0.020, 0.046), h(0.012, -0.010, 0.064), 0.014, 0.010, 0.030).ball(h(0.062, -0.040, 0.034), [0.018, 0.022, 0.016], 0.03) // cheekbone, cheek
  .cone(h(0.0775, 0.034, 0.008), h(0.064, 0.036, 0.044), 0.0115, 0.0095, 0.022).ball(h(0.055, 0.051, 0.016), [0.030, 0.031, 0.034], 0.05) // brow, forehead
  .ball(h(0.084, 0.0085, 0.0315), [0.0155, 0.0125, 0.0175], 0.016, 1) // eye socket
  .cone(h(0.080, 0.024, 0), h(0.1105, -0.024, 0), 0.0075, 0.0105, 0.013).ball(h(0.1085, -0.0285, 0), [0.0135, 0.0115, 0.0125], 0.010).ball(h(0.0945, -0.0325, 0.0125), [0.0125, 0.0092, 0.0080], 0.008).ball(h(0.100, -0.0415, 0.0068), [0.0062, 0.0040, 0.0036], 0.003, 1) // nose, nostril
  .cone(h(0.079, -0.052, 0), h(0.070, -0.055, 0.020), 0.0145, 0.012, 0.018).cone(h(0.0835, -0.0745, 0), h(0.073, -0.071, 0.018), 0.0082, 0.0060, 0.010) // the two lips
  .ball(h(0.080, -0.0655, 0), [0.022, 0.0036, 0.021], 0.004, 1) // mouth
  .ball(EYE, EYE_R + 0.0032, 0.006).ball(add(EYE, [0.011, -0.0010, 0.0006]), [0.0140, 0.0047, 0.0122], 0.0025, 1) // lids and the opening between them
  .group(h(-0.004, 0.004, 0.078), 0.06).ball(h(-0.008, 0.006, 0.0790), [0.0205, 0.0345, 0.0078], 0.006, 0, qaxis([0, 1, 0], 0.45)).ball(h(0.0000, 0.007, 0.0868), [0.0130, 0.0235, 0.0075], 0.005, 1, qaxis([0, 1, 0], 0.45)).ball(h(-0.0055, 0.004, 0.0800), [0.0045, 0.0190, 0.0050], 0.006).ball(h(-0.001, -0.028, 0.0765), [0.0092, 0.0100, 0.0058], 0.006).ball(h(0.0085, -0.002, 0.0780), [0.004, 0.0070, 0.005], 0.004)
  .group([0, 1.5, 0.03], 0.24).cone([-0.026, 1.44, 0], h(-0.022, -0.045, 0), 0.064, 0.058, 0.03).cone([0.052, 1.445, 0.022], [0.010, 1.57, 0.054], 0.011, 0.012, 0.03).cone([0.040, 1.47, 0], [0.050, 1.535, 0], 0.018, 0.020, 0.03);
const warp = (x, y, z) => HEAD.d(x, y - 0.0012 * Math.sin(z * 40), z + 0.0012 * Math.sin((y - 1.6) * 28)); // no face is quite the same on both sides
export const headField = warp, bodyField = (x, y, z) => { const d = BODY.d(x, y, z); if (y > 0.05) return d; const e = 0.0005 - y, k = Math.max(0.006 - Math.abs(d - e), 0) / 0.006; return Math.max(d, e) + k * k * 0.0015; }; // the sole is flat

// ---------- hair. No moustache: a horseshoe of grey hair around a bare crown, eyebrows.
const curl = (x, y, z, f) => Math.sin(x * 310 * f + 3 * Math.sin(z * 90)) * Math.sin(y * 120 * f + z * 170 * f) * 0.0011;
const on = (x, y, z, up) => { let p = h(x, y, z); for (let i = 0; i < 8; i++) { const g = gradient(headShape, ...p); p = sub(p, scale(g.slice(0, 3), HEAD.d(...p) - up)); } return p; }, headShape = (x, y, z) => HEAD.d(x, y, z);
const B0 = on(0.0875, 0.0410, 0.0150, 0.0034), B1 = on(0.082, 0.0450, 0.033, 0.0030), B2 = on(0.066, 0.0365, 0.052, 0.0004), BROW = new Shape().cone(B0, B1, 0.0050, 0.0058, 0.006).cone(B1, B2, 0.0060, 0.0032, 0.006);
const hairline = (x, y, z) => { const X = x - HC[0], Y = y - HC[1], Z = Math.abs(z), top = 0.062 - 0.10 * Math.max(0, X + 0.02) - 0.55 * Math.max(0, X - 0.012), low = X > 0.002 ? 0.004 - 0.9 * Math.max(0, 0.022 - X) : X > -0.03 ? 0.034 : -0.050, ear = Math.hypot((X + 0.004) / 0.021, (Y - 0.0) / 0.034) - 1; return Math.min(top - Y, (Y - low) * 1.0, (0.034 - X) * 1.0, Z > 0.05 ? ear * 0.02 : 1); }; // above 0 where hair grows
const hairField = (x, y, z) => { const k = hairline(x, y, z); return Math.min(HEAD.d(x, y, z), 0.05) - 0.0105 * ss(-0.003, 0.022, k) + 0.004 * (1 - ss(-0.008, 0.002, k)) + curl(x, y, z, 0.8) * 1.3; };
const brows = (x, y, z) => BROW.d(x, y, z) + curl(x, y, z, 1.2) * 0.7;

// ---------- clothes. Each is a surface a little outside the body, cut along its seams and hems.
const TORSO = trunk(new Shape(), 0).ball([-0.066, 0.915, 0.075], [0.088, 0.10, 0.090], 0.06), SLEEVE = new Shape().cone(add(J.shoulder, [0, 0.004, -0.03]), mixv(J.shoulder, J.elbow, 0.78), 0.068, 0.082, 0.05);
const smin = (a, b, k) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k / 4; };
const UNDER = trunk(new Shape()).cone([-0.035, 1.535, 0.022], [-0.022, 1.445, 0.125], 0.040, 0.036, 0.05).ball(add(J.shoulder, [0, -0.012, 0.004]), [0.066, 0.070, 0.064], 0.05).cone(J.shoulder, J.elbow, 0.055, 0.044, 0.04);
export const shirtField = (x, y, z) => { const Z = Math.abs(z), a = Math.atan2(z, x + 0.02), low = ss(1.36, 0.93, y), drape = 0.007 * Math.sin(a * 9 + 1.3 * Math.sin(y * 9)) * low * low + 0.0035 * Math.sin(y * 34 + 26 * Z + 5 * x) * ss(0.10, 0.2, Z) * ss(1.12, 1.3, y), t = TORSO.d(x, y, z) - 0.012 - 0.034 * low - 0.012 * low * ss(0.03, 0.12, Z) * ss(0, 0.1, x), s = SLEEVE.d(x, y, z); return Math.min(smin(t, s, 0.045) + drape, UNDER.d(x, y, z) - 0.0085); };
const AD = norm(sub(J.elbow, J.shoulder)), along = (x, y, z) => (x - J.shoulder[0]) * AD[0] + (y - J.shoulder[1]) * AD[1] + (Math.abs(z) - J.shoulder[2]) * AD[2];
const HEM = 0.905, neckline = (x, y, z) => { const Z = Math.abs(z); return Math.hypot((x + 0.012) / 0.086, Z / 0.084) - 1; };
const frontEdge = y => 0.034 + 0.075 * ss(1.43, 0.93, y) + 0.016 * ss(1.33, 1.44, y); // half the opening down the front
const inShirt = (x, y, z) => { const Z = Math.abs(z), arm = along(x, y, z); return Math.min(arm > 0.1 && Z > 0.25 ? 1 : y - HEM - 0.022 * Math.cos(Math.atan2(Z, x) * 2) * 1, 0.205 - (Z > 0.2 && Math.hypot(x - J.shoulder[0] - AD[0] * arm, y - J.shoulder[1] - AD[1] * arm, Z - J.shoulder[2] - AD[2] * arm) < 0.125 ? arm : 0), y > 1.36 ? neckline(x, y, z) * 0.085 + 0.0 : 1, x > 0.02 && y < 1.47 ? Z - frontEdge(y) : 1); };
const LEGS = new Shape().ball([-0.008, 0.965, 0], [0.128, 0.115, 0.176], 0.05).ball([0.030, 1.03, 0], [0.128, 0.10, 0.156], 0.05).ball([-0.066, 0.89, 0.078], [0.094, 0.10, 0.094], 0.05).cone([-0.002, 0.875, 0.100], [0.006, 0.56, 0.121], 0.106, 0.094, 0.05);
export const shortsField = (x, y, z) => { const Z = Math.abs(z), a = Math.atan2(Z - 0.115, x), low = ss(0.86, 0.6, y); return LEGS.d(x, y, z) - 0.006 + 0.0055 * Math.sin(a * 7 + y * 11) * low + 0.0022 * Math.sin(y * 48 + 30 * x) * ss(0.95, 0.88, y) * ss(0.74, 0.84, y) * ss(0.04, 0.09, Z); };
const WAIST = (x, z) => 0.992 - 0.022 * ss(0, 0.13, x), CUFF = 0.585, inShorts = (x, y, z) => Math.min(WAIST(x, z) - y, y - CUFF);

// ---------- building
const merge = (...m) => { const o = { pos: [], tri: [] }; for (const q of m) { const n = o.pos.length / 3; for (const v of q.pos) o.pos.push(v); for (const t of q.tri) o.tri.push(t + n); } return o; };
// A turned edge: from every cut edge a narrow strip goes in by the cloth's thickness and back under it.
function hem(m, f, thick, back) { const e = rim(m), id = new Map(), out = { pos: [...m.pos], tri: [...m.tri] }, into = new Map(); for (const [a, b] of e) { const p = i => m.pos.slice(3 * i, 3 * i + 3), d = sub(p(b), p(a)); for (const i of [a, b]) into.set(i, add(into.get(i) || [0, 0, 0], d)); }
  const pt = i => { let o = id.get(i); if (o !== undefined) return o; const p = m.pos.slice(3 * i, 3 * i + 3), g = gradient(f, ...p), n = [g[0], g[1], g[2]], t = norm(cross(n, norm(into.get(i)))); o = out.pos.length / 3; id.set(i, o); const a = sub(p, scale(n, thick)), b = add(a, scale(t, back)); out.pos.push(...a, ...b); return o; };
  for (const [a, b] of e) { const p = pt(a), q = pt(b); out.tri.push(b, a, p, b, p, q, q, p, p + 1, q, p + 1, q + 1); } return out; }
function tube(path, r, n = 6, caps = true) { // a round bar through the points; r: number or one per point
  const m = { pos: [], tri: [] }; let u = null; path.forEach((p, i) => { const d = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])); u = u ? norm(sub(u, scale(d, dot(u, d)))) : norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); const v = cross(d, u), R = Array.isArray(r) ? r[i] : r; for (let k = 0; k < n; k++) { const a = k / n * 6.2832; m.pos.push(...add(p, add(scale(u, R * Math.cos(a)), scale(v, R * Math.sin(a))))); } });
  for (let i = 1; i < path.length; i++) for (let k = 0; k < n; k++) { const a = (i - 1) * n + k, b = (i - 1) * n + (k + 1) % n; m.tri.push(a, b, a + n, b, b + n, a + n); } if (caps) for (const e of [0, path.length - 1]) for (let k = 2; k < n; k++) e ? m.tri.push(e * n, e * n + k - 1, e * n + k) : m.tri.push(0, k, k - 1); return m; }
function box(at, x, y, z) { const m = { pos: [], tri: [] }; for (const [a, b, c] of [[x, y, z], [y, z, x], [z, x, y]]) for (const s of [1, -1]) { const n = m.pos.length / 3; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.pos.push(...add(at, add(scale(a, s), add(scale(b, p), scale(c, q))))); s > 0 ? m.tri.push(n, n + 1, n + 2, n, n + 2, n + 3) : m.tri.push(n, n + 2, n + 1, n, n + 3, n + 2); } return m; }
// The strap runs over the right shoulder, across the chest, round the left side and up the back.
const strapPlane = { c: [0, 1.275, 0], d: norm([0, 0.72, 0.69]) };
function strapPath(n) { const over = (x, y, z) => Math.min(shirtField(x, y, z), BODY.d(x, y, z)) - 0.0035, r = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28318, u = add([Math.cos(a), 0, 0], scale(strapPlane.d, Math.sin(a))); let q = 0.42; for (let s = 0; s < 60; s++) { const e = over(...add(strapPlane.c, scale(u, q))); if (e < 0.0004) break; q -= Math.min(0.02, e * 0.7); } r.push(q); }
  for (let s = 0; s < 3; s++) { const p = [...r]; for (let i = 0; i < n; i++) r[i] = Math.max(p[i], (p[(i + 1) % n] + p[(i + n - 1) % n]) / 2); } return r.map((q, i) => { const a = i / n * 6.28318; return add(strapPlane.c, scale(add([Math.cos(a), 0, 0], scale(strapPlane.d, Math.sin(a))), q)); }); }
// Ukulele, 62 cm. at: middle of the body; x: along the neck; y: out of its face.
export const UKE = (() => { const x = norm([0.03, 0.76, 0.65]), y0 = [-1, 0.06, 0], y = norm(sub(y0, scale(x, dot(x, y0)))); return { at: [-0.197, 1.205, -0.045], x, y, z: cross(x, y) }; })();
const U = (a, b, c) => add(UKE.at, add(scale(UKE.x, a), add(scale(UKE.y, b), scale(UKE.z, c))));
function ukulele(fine) {
  const n = fine ? 40 : 16, side = [], out = a => { const c = Math.cos(a), s = Math.sin(a), l = c < 0 ? 0.090 : 0.074, w = 0.074 - 0.017 * Math.exp(-(((c - 0.18) / 0.26) ** 2)) - 0.010 * ss(0.1, 0.9, c); return [(c < 0 ? 1 : 1.35) * l * c * 1.12, w * Math.sign(s) * Math.abs(s) ** 0.72 * 1.12]; }, wood = { pos: [], tri: [] }, D = 0.031;
  for (let i = 0; i < n; i++) side.push(out(i / n * 6.28318)); for (const [d, k] of [[D, 1], [D, -1]]) { const o = wood.pos.length / 3; wood.pos.push(...U(-0.02, k * d, 0)); for (const [a, c] of side) wood.pos.push(...U(a, k * d, c)); for (let i = 0; i < n; i++) k > 0 ? wood.tri.push(o, o + 1 + (i + 1) % n, o + 1 + i) : wood.tri.push(o, o + 1 + i, o + 1 + (i + 1) % n); }
  { const o = wood.pos.length / 3; for (const [a, c] of side) wood.pos.push(...U(a, D, c), ...U(a, -D, c)); for (let i = 0; i < n; i++) { const a = o + 2 * i, b = o + 2 * ((i + 1) % n); wood.tri.push(a, b, a + 1, b, b + 1, a + 1); } }
  const X = UKE.x, Y = UKE.y, Z = UKE.z, neck = merge(box(U(0.195, 0.024, 0), scale(X, 0.105), scale(Y, 0.010), scale(Z, 0.0165)), box(U(0.340, 0.018, 0), scale(X, 0.042), scale(Y, 0.007), scale(Z, 0.026)), box(U(-0.058, D + 0.004, 0), scale(X, 0.006), scale(Y, 0.004), scale(Z, 0.032))), dark = merge(box(U(0.160, 0.0355, 0), scale(X, 0.135), scale(Y, 0.0018), scale(Z, 0.0160)));
  const metal = { pos: [], tri: [] }; let M = metal; if (fine) { for (const a of [0.322, 0.358]) for (const s of [1, -1]) M = merge(M, tube([U(a, 0.018, s * 0.024), U(a, 0.018, s * 0.040)], 0.0032, 5), box(U(a, 0.018, s * 0.043), scale(X, 0.007), scale(Y, 0.004), scale(Z, 0.005))); }
  const strings = []; if (fine) for (const c of [-0.0098, -0.0033, 0.0033, 0.0098]) strings.push(tube([U(-0.058, D + 0.0085, c * 1.5), U(0.300, 0.0395, c)], 0.0007, 3, false)); return { wood: merge(wood, neck), dark, metal: M, strings: strings.length ? merge(...strings) : null };
}
// Loose tips that break the outline of hair: thin blades leaving the surface along the way it is combed.
function tips(m, f, n, size, comb, rnd, wide = 0.0012) { const o = { pos: [], tri: [] }, N = m.tri.length / 3; for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * N) * 3, p = [0, 1, 2].map(c => (m.pos[3 * m.tri[k] + c] + m.pos[3 * m.tri[k + 1] + c] + m.pos[3 * m.tri[k + 2] + c]) / 3), g = gradient(f, ...p), nn = g.slice(0, 3), c = comb(p), d = norm(add(add(c, scale(nn, 0.28 + 0.35 * rnd())), [0.3 * (rnd() - 0.5), 0.3 * (rnd() - 0.5), 0.3 * (rnd() - 0.5)])), s = scale(norm(cross(d, nn)), wide * (0.7 + 0.6 * rnd())), L = size * (0.6 + 0.8 * rnd()), a = sub(p, scale(nn, 0.001)), q = o.pos.length / 3; o.pos.push(...sub(a, s), ...add(a, s), ...add(add(a, scale(d, L)), scale(nn, -0.15 * L))); o.tri.push(q, q + 1, q + 2); } return o; }
const combHair = p => norm([-0.45, -0.85, 0.12 * Math.sign(p[2])]), combBrow = p => norm([-0.25, 0.25, Math.sign(p[2])]);
const seeded = s => () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// The collar is a second layer over the shirt around the neck: narrow behind, with a point on each side of the open front.
const collarField = (x, y, z) => shirtField(x, y, z) - 0.0090 - 0.004 * ss(0.05, 0.0, neckline(x, y, z) * 0.085), inCollar = (x, y, z) => { const Z = Math.abs(z), d = neckline(x, y, z) * 0.085, f = ss(0.0, 0.075, x); return y < 1.3 ? -1 : Math.min(d + 0.001, 0.046 + 0.050 * f * ss(0.10, 0.045, Z) - d, x > 0.02 ? Z - frontEdge(y) + 0.002 : 1); };
// All parts of the man, finely or coarsely. rest: a function the caller may await between parts, so that the page stays alive.
export async function buildDoug(fine = true, rest = () => {}, tiny = false) { // tiny: for riders seen at 30 m and more
  const parts = [], put = (mat, mesh, f, o = {}) => { if (tiny && (mat === MAT.eye || mat === MAT.mouth)) return mesh; if (tiny && f && mesh.tri.length > 90) thin(mesh, f, Math.round((o.most || mesh.tri.length / 3) * 0.2), 0.3); else if (o.most) thin(mesh, f, o.most, o.long); parts.push({ mat, mesh, f, ...o }); return mesh; }, g = fine ? 1 : 2.35, rnd = seeded(7);
  const covered = (x, y, z) => { const s = inShirt(x, y, z), a = Math.abs(z), b = inShorts(x, y, z); return Math.max(s > 0 && y > HEM - 0.05 ? Math.min(s, shirtField(x, y, z) < -0.004 ? 1 : 0) : 0, Math.min(b, 1)); };
  // Trunk and limbs, without what the clothes hide, and without head, hands and feet, which get finer grids of their own.
  const c = 0.0175 * g, wr = p => BODY.hand(p), bodyKeep = (x, y, z) => { const a = Math.abs(z), p = [x, y, a]; return Math.min(a > 0.45 ? 0.012 - wr(p) : 1, a < 0.3 && y < 0.3 ? y - 0.105 : 1, y > 1.3 && a < 0.2 ? 1.502 - y : 1, (0.024 - covered(x, y, z))); };
  put(MAT.skin, thin(clip(skin(bodyField, lines(-0.20, 0.22, c), lines(0.06, 1.56, c), lines(-0.66, 0.66, c)), bodyKeep), bodyField, fine ? 3200 : 900, 0.05 * g), bodyField); await rest();
  const hc = 0.0074 * (fine ? 1 : 2.2), tag = p => BODY.thumb([p[0], p[1], Math.abs(p[2])]) ? 'thumb' : 'arm'; for (const s of [1, -1]) { const z = s > 0 ? lines(0.53, 0.76, hc) : lines(-0.76, -0.53, hc); put(MAT.skin, clip(skin(bodyField, lines(-0.06, 0.14, hc), lines(0.82, 1.07, hc), z, 1), (x, y, a) => wr([x, y, Math.abs(a)]) + 0.006), bodyField, { tag, most: fine ? 1500 : 260, long: 0.02 * g }); }
  const fc = 0.0102 * g; for (const s of [1, -1]) put(MAT.skin, clip(skin(bodyField, lines(-0.12, 0.21, fc), lines(-0.02, 0.15, fc * 0.8), s > 0 ? lines(0.07, 0.24, fc) : lines(-0.24, -0.07, fc), 1), (x, y) => 0.128 - y), bodyField, { most: fine ? 1150 : 230, long: 0.03 * g }); await rest();
  // Head: small steps in the face, larger behind the ears.
  const fx = v => (v > HC[0] + 0.045 ? 0.0050 : v > HC[0] - 0.034 && v < HC[0] + 0.018 ? 0.0056 : 0.0100) * g, fy = v => (v < HC[1] - 0.115 ? 0.011 : v < HC[1] + 0.046 ? 0.0048 : 0.0105) * g, fz = v => (Math.abs(v) < 0.052 ? 0.0050 : Math.abs(v) > 0.068 ? 0.0052 : 0.0088) * g;
  const head = put(MAT.skin, clip(skin(warp, lines(-0.13, 0.155, fx), lines(1.425, 1.77, fy), lines(-0.1 - 0.0025, 0.105, fz), 1), (x, y, z) => Math.min(y - 1.478, 0.012 - hairline(x, y, z))), warp, { face: true, most: fine ? 4600 : 1000, long: 0.026 * g }); await rest();
  for (const s of [1, -1]) { const e = [EYE[0], EYE[1], s * EYE[2]], n = fine ? 12 : 6, m = { pos: [], tri: [] }; for (let i = 0; i <= n / 2; i++) for (let k = 0; k < n; k++) { const a = i / (n / 2) * 1.75, b = k / n * 6.28318; m.pos.push(e[0] + EYE_R * Math.cos(a), e[1] + EYE_R * Math.sin(a) * Math.sin(b), e[2] - EYE_R * Math.sin(a) * Math.cos(b)); if (i) { const o = (i - 1) * n, k1 = (k + 1) % n; m.tri.push(o + k, o + n + k, o + k1, o + k1, o + n + k, o + n + k1); } } put(MAT.eye, m, (x, y, z) => Math.hypot(x - e[0], y - e[1], z - e[2]) - EYE_R, { tag: () => 'head' }); }
  const H = () => 'head', wc = 0.0068 * g, bs = put(MAT.hair, skin(brows, lines(HC[0] + 0.052, HC[0] + 0.118, wc * 0.68), lines(HC[1] + 0.024, HC[1] + 0.06, wc * 0.62), lines(-0.0602, 0.062, wc), 1), brows, { tag: H, face: true });
  const hs = put(MAT.hair, clip(skin(hairField, lines(-0.14, 0.08, 0.0125 * g), lines(1.55, 1.72, 0.0125 * g), lines(-0.104, 0.105, 0.0125 * g), 1), (x, y, z) => hairline(x, y, z) + 0.004), hairField, { tag: H, face: true }); await rest();
  if (fine) { put(MAT.hair, tips(bs, brows, 90, 0.0055, combBrow, rnd, 0.0006), brows, { tag: H, face: true }); put(MAT.hair, tips(hs, hairField, 260, 0.014, combHair, rnd), hairField, { tag: H, face: true }); }
  { const T = { pos: [], tri: [] }, n = fine ? 8 : 4; for (let i = 0; i <= n; i++) { const z = (i / n * 2 - 1) * 0.0195, x = 0.0800 - 22 * z * z; T.pos.push(...h(x, -0.0590, z), ...h(x - 0.0004, -0.0800, z)); if (i) { const a = 2 * i - 2; T.tri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } put(MAT.mouth, T, null, { tag: H }); } // upper teeth, behind the lips until the jaw drops
  // Clothes.
  const sc = 0.022 * g, shirt = clip(skin(shirtField, lines(-0.26, 0.26, sc), lines(0.86, 1.52, sc), lines(-19.5 * sc, 0.43, sc)), inShirt); thin(shirt, shirtField, fine ? 2200 : 620, 0.06 * g); const loose = p => { const [x, y, z] = p, a = Math.abs(z); return clamp(Math.max(ss(1.30, 0.92, y) * (0.35 + 0.65 * ss(0.12, 0.0, Math.abs(a - frontEdge(y))) * (x > 0 ? 1 : 0) + 0.25), a > 0.2 ? ss(0.08, 0.21, along(x, y, z)) * 0.45 : 0), 0, 1); };
  put(MAT.shirt, fine ? hem(shirt, shirtField, 0.0032, 0.014) : shirt, shirtField, { loose, cloth: true }); { const m = thin(clip(skin(collarField, lines(-0.16, 0.2, 0.0185 * g), lines(1.3, 1.56, 0.0185 * g), lines(-0.2035 * (fine ? 1 : 0.95), 0.21, 0.0185 * g)), inCollar), collarField, fine ? 420 : 90, 0.045 * g); put(MAT.shirt, fine ? hem(m, collarField, 0.0045, 0.010) : m, collarField, { cloth: true, loose: () => 0.05 }); } await rest();
  const oc = 0.024 * g, shorts = clip(skin(shortsField, lines(-0.22, 0.21, oc), lines(0.54, 1.04, oc), lines(-11.5 * oc, 0.27, oc)), inShorts); thin(shorts, shortsField, fine ? 1500 : 330, 0.06 * g); put(MAT.shorts, fine ? hem(shorts, shortsField, 0.0035, 0.015) : shorts, shortsField, { loose: p => 0.5 * ss(0.78, 0.6, p[1]), cloth: true }); await rest();
  // Strap and ukulele, carried by the chest.
  const N = fine ? 40 : tiny ? 10 : 16, S = strapPath(N), strap = { pos: [], tri: [] }, wide = norm(cross([1, 0, 0], strapPlane.d)); S.forEach((p, i) => { const o = norm(sub(p, strapPlane.c)); for (const [w, t] of [[0.019, 0], [0.019, 0.003], [-0.019, 0.003], [-0.019, 0]]) { let q = add(add(p, scale(wide, w)), scale(o, t)); const e = Math.min(shirtField(...q), BODY.d(...q)) - t; if (e < 0.001) q = add(q, scale(o, 0.001 - e)); strap.pos.push(...q); } const a = 4 * i, b = 4 * ((i + 1) % N); for (let k = 0; k < 3; k++) strap.tri.push(a + k, b + k, a + k + 1, b + k, b + k + 1, a + k + 1); });
  put(MAT.leather, strap, null, { flat: true }); const C = () => 'chest', u = ukulele(fine); put(MAT.wood, u.wood, null, { tag: C, flat: true }); put(MAT.leather, u.dark, null, { tag: C, flat: true, dark: true }); if (fine) { put(MAT.metal, u.metal, null, { tag: C, flat: true }); put(MAT.string, u.strings, null, { tag: C, flat: true }); }
  const bk = S.reduce((b, p, i) => p[0] > 0.05 && Math.abs(p[1] - 1.31) < Math.abs(S[b][1] - 1.31) ? i : b, 0); if (fine) { const p = S[bk], d = norm(sub(S[(bk + 1) % N], S[bk])), o = norm(cross(d, wide)), O = dot(o, sub(p, strapPlane.c)) > 0 ? o : scale(o, -1); put(MAT.metal, merge(...[[1, 0], [-1, 0]].map(([s]) => box(add(add(p, scale(O, 0.005)), scale(d, s * 0.018)), scale(d, 0.0028), scale(O, 0.0022), scale(wide, 0.025))), ...[1, -1].map(s => box(add(add(p, scale(O, 0.005)), scale(wide, s * 0.0235)), scale(d, 0.018), scale(O, 0.0022), scale(wide, 0.0025)))), null, { flat: true }); }
  return parts;
}

// Muscles of the face, as shares per corner: inner brow, outer brow, corner of the mouth, upper lid; and the jaw.
const faceOf = p => { const x = p[0] - HC[0], y = p[1] - HC[1], z = Math.abs(p[2]), e = [p[0] - EYE[0], p[1] - EYE[1], z - EYE[2]], r = Math.hypot(...e), brow = ss(0.020, 0.034, y) * ss(0.092, 0.054, y) * ss(0.03, 0.055, x), lid = ss(0.0205, 0.0150, r) * ss(-0.0005, 0.0030, e[1] + 0.0012) * ss(-0.004, 0.003, e[0]);
  const m = Math.hypot((x - 0.074) / 0.034, (y + 0.058) / 0.036, (z - 0.036) / 0.026), jaw = ss(-0.0625, -0.0685, y + 0.10 * Math.max(0, 0.07 - x)) * ss(0.012, 0.045, x + 0.25 * (-0.06 - y)) * ss(-0.150, -0.112, y);
  return { w: [brow * ss(0.036, 0.012, z), brow * ss(0.018, 0.042, z), ss(1.1, 0.25, m) * ss(0.030, 0.055, x), lid], jaw: p[1] < 1.6 ? jaw : 0, cheek: ss(1.15, 0.2, Math.hypot((x - 0.066) / 0.032, (y + 0.028) / 0.026, (z - 0.038) / 0.026)) * ss(0.004, -0.004, y) }; };
// Colours and small relief. Rest-space places, so that everything stays on the body as it moves. Colours are written as on screen.
const HCG = `vec3(${HC.map(v => v.toFixed(4))})`, EYEG = `vec3(${EYE.map(v => v.toFixed(5))})`, AXG = `vec3(${AD.map(v => v.toFixed(4))})`, SHG = `vec3(${J.shoulder.map(v => v.toFixed(4))})`;
const PAINT = `
float band(float a,float w,float x,float e){return ss(-w-e,-w+e,x-a)*(1.-ss(w-e,w+e,x-a));}
vec2 printAt(vec3 p){vec3 q=vec3(p.xy,abs(p.z))-${SHG};float a=dot(q,${AXG});if(a>.045&&abs(p.z)>.2&&length(q-${AXG}*a)<.13){float u=dot(q,cross(${AXG},vec3(1,0,0))),r=q.x+.03;return abs(r)>abs(u)*.7?vec2(u*sign(r)+(p.z>0.?.3:.77),a):vec2(r*sign(u)+.55,a+(p.z>0.?.1:.4));} // sleeves are cut from cloth of their own
 float x=p.x+.015;return abs(x)>abs(p.z)*.62?vec2(p.z*sign(x)+(x>0.?0.:.21),-p.y):vec2(-p.x*sign(p.z)+(p.z>0.?.31:.68),-p.y);} // front, back and the two sides meet at seams
void look(int m,vec3 p,vec3 n,float px,bool front,inout Surf s){
 vec3 q=p-${HCG},a=vec3(p.xy,abs(p.z));float z=abs(p.z),fine=1.-ss(.0006,.003,px),mid=1.-ss(.003,.012,px);
 if(m==0){ // skin
  float head=ss(1.485,1.53,p.y+.4*max(p.x,0.)),arm=ss(.24,.33,z),leg=ss(.62,.55,p.y),sunny=max(max(head,arm),leg),v=noise(p*38.),w=noise(p*120.);
  vec3 c=mix(#cfaa95,#b3856b,sunny);c*=.88+.17*v+.09*w;c=mix(c,c*vec3(1.05,.86,.80),.55*ss(.45,.8,noise(p*19.+3.)));
  float freckle=ss(.62,.90,noise(p*230.))*ss(.42,.62,noise(p*27.+9.))*(.35+.65*sunny);c=mix(c,#8a5237,freckle*.42*fine);
  s.soft=1.;s.rough=.47;s.f0=.028;s.h=.00016*noise(p*620.)*fine+.0003*noise(p*160.)*mid;
  if(head>.5){float face=ss(.03,.07,q.x);
   float cheek=exp(-dot(vec3(q.xy-vec2(.066,-.022),z-.044)/vec3(.03,.020,.020),vec3(q.xy-vec2(.066,-.022),z-.044)/vec3(.03,.020,.020))),nose=ss(.088,.108,q.x)*ss(.012,-.012,q.y)*ss(.02,.006,z)*ss(-.05,-.043,q.y);c=mix(c,c*vec3(1.10,.70,.64),clamp(.55*cheek+.75*nose,0.,1.));
   c=mix(c,c*vec3(.90,.82,.82),ss(.021,.012,length(vec3(a-${EYEG})*vec3(.7,1.,.8)))*.75);s.ao*=1.+.7*ss(.026,.012,length(vec3(a-${EYEG})*vec3(.7,1.,.8))); // around the eyes
   float ear=ss(.071,.080,z)*ss(.03,.0,abs(q.x));c=mix(c,c*vec3(1.08,.76,.70),ear*.6);
   float stub=ss(-.040,-.062,q.y+.3*max(0.,.03-q.x))*ss(-.135,-.115,q.y)*ss(-.015,.015,q.x);c=mix(c,mix(c,#8b8580,.5),stub*(.5+.5*ss(-.066,-.078,q.y))*(.30+.30*ss(.45,.75,noise(p*900.))*fine)); // yesterday's beard
   float top=ss(.052,.078,q.y);c=mix(c,c*vec3(1.05,.92,.86),top);s.rough=mix(s.rough,.34,top);
   vec2 lp=vec2(q.y+.0725,z);float lip=ss(.0085,.0055,abs(lp.x))*ss(.026,.018,z)*ss(.068,.074,q.x);lip=max(lip,ss(.0036,.0020,abs(q.y+.0600+7.*z*z))*ss(.024,.015,z)*ss(.070,.076,q.x)*.8);c=mix(c,#a35f50,lip*.72);s.rough=mix(s.rough,.36,lip);
   {float inner=ss(.0890,.0865,q.x+16.*z*z)*ss(-.0595,-.0610,q.y)*ss(-.0735,-.0715,q.y)*ss(.0245,.0225,z)*step(.055,q.x);c=mix(c,#240a09,.96*inner);s.ao*=1.-.6*inner;}
   // lines: across the forehead, between the brows, outside the eyes, beside the nose, on the neck
   float w1=sin((q.y+.006*cos(z*46.)+.002*sin(p.z*120.))*620.),fore=ss(.044,.052,q.y)*ss(.082,.070,q.y)*ss(.052,.036,z)*face;fore*=.35+.65*noise(vec3(p.z*60.,q.y*90.,2.));fore*=.45+.75*clamp(max(uFace.x,uFace.y),0.,1.);s.h+=.00030*w1*fore;c*=1.-.09*ss(-.2,-1.,w1)*fore;
   vec2 e=vec2(q.x-.0595,q.y-.0125);float an=atan(e.y,-e.x),r=length(e),crow=ss(.0035,.008,r)*ss(.028,.015,r)*ss(.9,.55,abs(an))*ss(.040,.046,z)*(.5+.8*clamp(uFace.z,0.,1.)),w2=cos(an*13.);s.h-=.00035*max(0.,w2)*crow;c*=1.-.10*ss(.3,1.,w2)*crow;
   float fold=exp(-pow((z-.0215-.42*(-.030-q.y))/.0028,2.))*ss(-.074,-.062,q.y)*ss(-.026,-.036,q.y)*face;s.h-=.0011*fold;c*=1.-.20*fold;float frown=clamp(.10-uFace.x*.75,0.,1.)*exp(-pow((z-.0062)/.0016,2.))*ss(.018,.027,q.y)*ss(.046,.036,q.y)*face;s.h-=.0008*frown;c*=1.-.16*frown;
   float bag=exp(-pow((length((a-${EYEG}).yz*vec2(1.25,1.))-.0170)/.0016,2.))*ss(.0,-.005,q.y-.0125)*face;s.h-=.0006*bag;c*=1.-.12*bag;
   float nk=ss(-.115,-.135,q.y)*face;s.h+=.0005*sin(p.y*420.+4.*noise(p*30.))*nk;
   float shorn=ss(-.012,.004,-q.x)*ss(-.02,.02,q.y)*ss(.062,.05,q.y)*.25;c=mix(c,#8d8a88,shorn);
  }else{float hand=dot(a-vec3(${J.wrist}),vec3(.155,-.722,.674));float knee=ss(.07,.03,abs(p.y-.515))*ss(.02,.05,p.x);c=mix(c,c*vec3(1.05,.84,.78),max(ss(.075,.095,hand)*.5,knee*.4)*step(.2,arm+leg));
   float hair=ss(.52,.72,noise(vec3(p.x*430.,dot(a,z>.24?${AXG}:vec3(0,1,0))*55.+3.*noise(p*40.),(z>.24?dot(a,cross(${AXG},vec3(1,0,0))):p.z)*430.)));float where=ss(.14,.0,abs(p.y-1.31))*ss(.13,.05,z)*ss(.05,.09,p.x)*.55+ss(.10,.02,length(vec2(z*2.,p.y-1.06)))*step(.08,p.x)*.4+(arm*ss(1.22,1.15,p.y)*ss(.0,-.03,hand)*.6+leg*ss(.12,.17,p.y)*.6);c=mix(c,#6d625a,hair*where*fine*.75);
   float nip=ss(.017,.012,length(a-vec3(.120,1.29,.083)));c=mix(c,#8f5745,nip*.75);
   float sole=ss(.012,.004,p.y);c=mix(c,#d9a78d,sole*.7);
   if(p.y<.05&&p.x>.10){float b=abs(fract((z-.131)/.0163)-.5);if(z>.131)c*=1.-.28*ss(.40,.5,b)*step(.108,p.x);}
   if(p.y<.04&&n.y>.55&&p.x>.112+.0*z){float nx=.186-ss(.12,.20,z)*.052,d=length(vec2((p.x-nx+.007)/.0075,(z<.133?(z-.118)/.0095:(fract((z-.1335)/.0163)-.5)*2.2)));float nail=ss(1.,.8,d);c=mix(c,#cf9f88,nail*.55);s.rough=mix(s.rough,.28,nail);}
  }
  s.col=c;
 }else if(m==1){float pit=ss(.125,.07,length((vec3(p.xy,abs(p.z))-vec3(-.015,1.30,.225))*vec3(.8,.9,1.)));vec2 u=printAt(p)/.46;vec3 t=mix(textureLod(uPrint,u,max(log2(max(px*1600.,1.)),4.*pit)).rgb,uCloth,ss(.0,.6,pit));/* under the arm the cloth is bare: a raised arm draws it out to many times its width */float wv=(sin(p.y*5200.)+sin((p.z+p.x)*5200.))*.5;s.col=t*(.93+.07*noise(p*60.));s.rough=.88;s.f0=.022;s.h=.00005*wv*(1.-ss(.0002,.0007,px))+.0011*noise(p*vec3(34,22,34))*mid+.0005*noise(p*95.)*mid;if(!front)s.col=mix(s.col,vec3(dot(s.col,vec3(.33)))+.05,.55)*.75; // the wrong side is paler
  float edge=p.x>.02?z-(.034+.075*ss(1.43,.93,p.y)+.016*ss(1.33,1.44,p.y)):1.;float st=min(abs(edge-.024),p.y>1.?1.:abs(p.y-.930-.022*cos(atan(z,p.x)*2.)));s.h-=.0005*ss(.0016,.0004,st)*mid;s.col*=1.-.12*ss(.0014,.0005,st)*mid;
  for(int i=0;i<5;i++){float y=1.375-.093*float(i),e=.034+.075*ss(1.43,.93,y)+.016*ss(1.33,1.44,y)+.011;if(p.z<0.&&p.x>.02){float d=length(vec2(p.z+e,p.y-y));float b=ss(.0062,.0054,d);s.col=mix(s.col,#efe3c8*(1.-.8*ss(.0014,.0008,abs(length(vec2(p.z+e,p.y-y))-.0018))),b);s.rough=mix(s.rough,.3,b);s.h+=.0012*b;}}
 }else if(m==2){float side=p.x+.004,wv=sin((p.y+p.z)*4200.)*.5;vec3 c=#4f7f9f;float line=ss(.12,.15,z);float e=max(px,.0006);c=mix(c,#cfe0e4,band(0.,.021,side,e)*line);c=mix(c,#f1e8d0,(band(-.027,.0032,side,e)+band(.027,.0032,side,e))*line);c=mix(c,#376180,ss(.606,.606-e,p.y));c=mix(c,#f1e8d0,band(.6085,.0016,p.y,e));
  float fly=band(0.,.0012,p.z,e)*step(0.,p.x)*ss(.83,.86,p.y);c*=1.-.4*fly;float bandw=ss(.955,.957,p.y+.022*ss(0.,.13,p.x)*0.);c=mix(c,c*.86,bandw*step(p.y,1.2));
  if(p.x>.05){float f=.958-p.y,k=ss(.0026,.0016,abs(z-.003-.22*f))*ss(-.001,.001,f)*ss(p.z>0.?.062:.050,p.z>0.?.060:.048,f);k=max(k,ss(.0065,.0055,length(vec2(p.z,f)))) ;c=mix(c,#efe6d2,k);s.h+=.0012*k;}
  s.col=c*(.9+.14*noise(p*70.));s.rough=.88;s.f0=.022;s.h+=.00004*wv*(1.-ss(.0002,.0007,px))+.0009*noise(p*vec3(40,24,40))*mid;if(!front)s.col*=.6;
 }else if(m==3){ // hair: combed streaks, grey over darker grey
  bool brow=q.x>.045;float g=sign(p.z);vec3 d=brow?normalize(vec3(-.25,.2,g)):normalize(vec3(-.45,-.85,.1*g)),b=normalize(cross(d,vec3(.3,.2,1.))),c=cross(d,b);vec3 k=vec3(dot(p,b),dot(p,c),dot(p,d));
  float s1=noise(k*vec3(1500,1500,60)),s2=noise(k*vec3(420,420,24)+5.),st=mix(.5,s1,fine)*.55+s2*.45;vec3 lo=brow?#4a4744:#43413f,hi=brow?#7d7974:#8b8884;s.col=mix(lo,hi,ss(.22,.78,st));
  s.h=.0007*s2*mid+.0002*s1*fine;s.rough=.6;s.f0=.04;s.hair=1.;s.comb=d;s.ao=.72+.28*ss(.2,.6,st);
 }else if(m==4){vec3 e=normalize(a-${EYEG}),g=normalize(uGaze);g.z*=sign(p.z);float d=acos(clamp(dot(e,g),-1.,1.));vec3 c=mix(#bdb0a4,#a87a6c,ss(.55,1.2,length(e.yz))*.7);float iris=ss(.50,.46,d);c=mix(c,mix(#3b5564,#1b2831,ss(.36,.48,d))*(.75+.5*noise(vec3(atan(e.y,e.z)*9.,d*9.,1.))),iris);c=mix(c,vec3(.003),ss(.215,.185,d));s.col=c;s.rough=.09;s.f0=.03;s.ao=ss(.0125,.004,p.y-${EYEG}.y+.0016)*.75+.25;
 }else if(m==5){vec3 u=vec3(${UKE.x.map(v => v.toFixed(4))}),f=vec3(${UKE.y.map(v => v.toFixed(4))}),c=p-vec3(${UKE.at});float l=dot(c,u),t=dot(c,cross(u,f)),y=dot(c,f),top=step(.5,dot(n,f))*step(.028,y);float gr=noise(vec3(t*420.,l*9.,y*200.)),g2=noise(vec3(t*90.,l*4.,y*60.));vec3 w=mix(#7a3a1b,#96502a,gr*.6+g2*.4);w=mix(w,mix(#b9803f,#d6a35c,gr*.55+g2*.45),top*step(l,.13));float hole=length(vec2(l-.035,t));w=mix(w,#2a1410,max(ss(.0235,.0228,hole),band(.0275,.0018,hole,.0006))*top);w=mix(w,#f0e2c0,(ss(.0022,.0012,abs(abs(y)-.0300))*step(l,.13))*step(top,.5));s.col=w;s.rough=.24;s.f0=.045;
 }else if(m==6){float gr=noise(p*260.),d=dot(p-vec3(${strapPlane.c}),normalize(cross(vec3(1,0,0),vec3(${strapPlane.d.map(v => v.toFixed(4))}))));bool board=n.x<-.5&&p.x<-.20;s.col=mix(#4a2715,#6d3d20,gr*.6+.4*noise(p*50.));if(!board)s.col=mix(s.col,#b98a52,ss(.0010,.0004,abs(abs(d)-.0160))*step(.4,fract(dot(p,vec3(90,140,60))))*mid);else s.col*=.4;s.rough=.5;s.h=.0002*gr*fine;s.f0=.04;
 }else if(m==7){s.col=#8a6420;s.rough=.24;s.f0=.55;
 }else if(m==9){float w=abs(fract(p.z/.0072)-.5);s.col=#d8cdb4*(1.-.35*ss(.44,.5,w));s.rough=.25;s.ao=.65;
 }else{s.col=#cfc8b4;s.rough=.35;}
}`;
export { createBoard } from './boards.js';
const pause = () => new Promise(r => setTimeout(r)), packed = {};
export function watch(BODY, fine) {
  const E = [J.elbow, J.wrist].map(p => [p[0], p[1], -p[2]]), d = norm(sub(E[1], E[0])), at = mixv(E[0], E[1], 0.90), n = norm(sub([-0.3, 0.75, -0.6], scale(d, dot([-0.3, 0.75, -0.6], d)))), w = cross(d, n), ring = [], k = fine ? 18 : 8; for (let i = 0; i <= k; i++) { const a = i / k * 6.28318, u = add(scale(n, Math.cos(a)), scale(w, Math.sin(a))); let q = 0.07; for (let s = 0; s < 30; s++) { const e = BODY.d(...add(at, scale(u, q))); if (e < 0.0012) break; q -= e * 0.7; } ring.push(add(at, scale(u, q))); }
  const st = { pos: [], tri: [] }; ring.forEach((p, i) => { const o = norm(sub(p, at)); for (const [a, b] of [[0.010, 0], [0.010, 0.0025], [-0.010, 0.0025], [-0.010, 0]]) st.pos.push(...add(add(p, scale(d, a)), scale(o, b))); if (i) for (let j = 0; j < 3; j++) { const a = 4 * (i - 1) + j, b = 4 * i + j; st.tri.push(a, b, a + 1, b, b + 1, a + 1); } });
  const top = add(ring[0], scale(n, 0.001)); return [st, tube([top, add(top, scale(n, 0.009))], 0.0175, fine ? 14 : 8), tube([add(top, scale(n, 0.008)), add(top, scale(n, 0.0096))], 0.0142, fine ? 14 : 8)];
}
export const LEVELS = async (wait = pause) => { const o = []; for (const [fine, tiny] of [[true], [false], [false, true]]) { const parts = await buildDoug(fine, wait, tiny), solid = (x, y, z) => Math.min(y > 1.46 ? HEAD.d(x, y, z) : 1, BODY.d(x, y, z)); o.push(pack(RIG, parts, faceOf, solid)); await wait(); } return o; };
export { h, PAINT, smin, inShorts, faceOf, merge, hem, tube, box, tips, seeded, curl, HCG, EYEG };
const RIDERS = { doug: async () => ({ LEVELS, paint: PAINT, keep: gl => createChord(gl, { UKE, strap: strapPlane }) }), laird: () => import('./laird.js'), ryan: () => import('./ryan.js'), eleanor: () => import('./eleanor.js'), fabriel: () => import('./fabriel.js'), brent: () => import('./brent.js'), ella: () => import('./ella.js'), savannah: () => import('./savannah.js'), thomas: () => import('./thomas.js') };
const code = rider => { let t; const first = RIDERS[rider](); return Promise.race([first, new Promise((ok, no) => { t = setTimeout(() => import(`./${rider}.js?again`).then(ok, no), 9000); })]).finally(() => clearTimeout(t)); }; // his code does not come: asked for a second time, under another address, or the browser would wait for the first
// The finished mesh comes from data/<rider>.bin.gz (tools/figure.mjs writes them). Without that file it is built here, which takes seconds.
const ready = async (rider, build, say) => { for (;;) { const signal = say.signal?.(); try { return Object.assign(unbake(await gunzip(await pull(new URL(`../../data/${rider}.bin.gz`, import.meta.url), { tick: say.bytes, signal }))), { file: true }); } catch (e) { if (signal?.aborted) continue; /* asked for again */ console.warn(rider + ' is built on the spot: ' + e.message); let n = 0; say.made?.(0, stopsOf(rider)); return build(async () => { say.made?.(++n, stopsOf(rider)); await pause(); }); } } };
const STOPS = { doug: 18, eleanor: 24 }; export const stopsOf = rider => STOPS[rider] || 21; // how often LEVELS of a rider calls wait: tests/loading.test.mjs counts them
// Starts all of a rider that takes time, his file and his program, while the page has other work: createFigure() then finds it. The page is not stopped
export async function expect(gl, rider, say = {}) { const R = await code(rider); packed[rider] ||= ready(rider, R.LEVELS, say); await ahead(gl, [figureCode(R.paint)]); }
// rider: 'doug', 'laird' or 'ryan'. stance: 1 left foot forward, -1 right foot forward. shirt: Doug's, a name from prints.js; without one the next from the bag, which begins with his dark one. build: true to ignore the file.
export async function createFigure(gl, { rider = 'doug', stance = 1, shirt, build = false, say = {} } = {}) { // say: told how far it is, { signal(): to give up a download that stands still, bytes(n, all), made(n, all), dress() }
  if (!Object.hasOwn(RIDERS, rider)) throw new Error('no such rider: ' + rider); const R = await code(rider), step = async v => { const r = await v; await pause(); return r; }; packed[rider] ||= build ? R.LEVELS() : ready(rider, R.LEVELS, say); // the page gets a turn after every step
  const program = figureProgram(gl, R.paint), levels = await step(packed[rider]), dressing = say.dress?.(), P = await step(program), f = await step(new Figure(gl, { rig: RIG, levels, paint: R.paint, eye: R.eye || EYE, stance, program: P, way: R.way, moods: R.moods })); f.rider = rider; f.CAPE = R.CAPE || null; f.keep = R.keep ? R.keep(gl) : null; f.fromFile = !!levels.file; /* false: the file was missing and the page had to build him, with blocks of up to half a second */ if (rider !== 'doug') return f;
  const name = shirt || nextShirt(); await step(f.setPrint(await step(printCanvas(name)))); f.shirt = name; f.wear = n => { f.shirt = n; f.setPrint(printCanvas(n)); }; return f;
}
