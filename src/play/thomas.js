// Thomas Van Worstenbroodje: a man of forty, Flemish, at home in California now. Hair gone back at the temples and thin on top, a long broad nose, grey-blue eyes, three days of sandy stubble. A black suit whose panels are the Belgian flag. Fries on his belt, and the hand-rolled one in his left. A face of our own invention; not a portrait of anyone.
import { Shape, ss, qrot, MOODS, small, lines, skin } from './body.js';
import { add, sub, scale, norm, cross } from '../math.js';
import { merge } from './doug.js';
import { createKeep, POUCH } from './keep.js';
import { things } from './theirs.js';
import { Mesh as Prop } from '../life/figures.js';
import { earsOn, earPaint } from './face.js';
import { M, maker, rash, tights, lids, neck, bodyWith, browPaint, local, h, HC, smin, RIG, PLACES, TOOLS, skinPaint, eyePaint, teethPaint, strands, lycra } from './person.js';
// He rides as Florida Ryan does. size: 7.6 cm less than Ryan's 1.77 m; the head stays a touch larger, as it does in shorter men.
export const way = { small: small(RIG, { size: 0.957, head: 1.02, neck: 1.02 }), keeps: { cone: 'waist', roll: 'L' }, deep: 1.25, quick: 1.45, tall: 0.12, back: -0.01, out: 0.01, high: 0.02, fwd: 0.05, knees: 0.06, low: 0.02, lie: -0.001, pace: 1.0, chin: 0.02, easy: { R: [0.32, 0.29, 0.16], L: [0.08, -0.04, 0.42], turn: 0.10, bow: -0.03 } };
export const moods = { calm: { ...MOODS.calm, in: 0.30, smile: 0.55, lid: 0.44, out: 0.05 }, joy: { ...MOODS.joy, arms: 0.75 } };
const trunk = s => s.group([0, 1.2, 0.05], 0.52).ball([-0.014, 1.290, 0], [0.117, 0.205, 0.163], 0.05).cone([-0.03, 1.400, 0], [-0.016, 1.410, 0.152], 0.080, 0.064, 0.06)
  .ball([0.058, 1.325, 0.072], [0.050, 0.056, 0.080], 0.05).ball([0.026, 1.085, 0], [0.108, 0.135, 0.146], 0.09).cone([-0.062, 1.34, 0.095], [-0.045, 1.14, 0.080], 0.060, 0.058, 0.06).cone([-0.02, 1.33, 0.130], [-0.006, 1.10, 0.112], 0.055, 0.052, 0.06).ball([-0.006, 0.965, 0], [0.112, 0.112, 0.162], 0.07);
const BODY = bodyWith(trunk, 0.0035, 0.066);
// Head: a high forehead, long; a strong nose with a round tip; full cheeks, a soft square chin with a dent.
const HEAD = neck(lids(new Shape().group(h(0, 0, 0), 0.2).ball(h(-0.014, 0.030, 0), [0.097, 0.081, 0.0765], 0.02).ball(h(0.020, 0.038, 0), [0.063, 0.068, 0.064], 0.05).ball(h(0.026, -0.030, 0), [0.057, 0.082, 0.0585], 0.03)
  .cone(h(-0.010, -0.052, 0.049), h(0.052, -0.101, 0.020), 0.0190, 0.0200, 0.045).ball(h(0.0710, -0.1050, 0.007), [0.0180, 0.0165, 0.0170], 0.016).ball(h(0.026, -0.094, 0), [0.052, 0.020, 0.042], 0.03)
  .cone(h(0.056, -0.022, 0.0445), h(0.012, -0.012, 0.0640), 0.0140, 0.0105, 0.034).ball(h(0.0595, -0.048, 0.035), [0.0235, 0.030, 0.0225], 0.035)
  .cone(h(0.0760, 0.034, 0.009), h(0.061, 0.036, 0.043), 0.0100, 0.0088, 0.022).ball(h(0.054, 0.056, 0.008), [0.032, 0.036, 0.035], 0.05)
  .ball(h(0.084, 0.0085, 0.0315), [0.0150, 0.0118, 0.0172], 0.016, 1)
  .cone(h(0.0785, 0.024, 0), h(0.0985, 0.000, 0), 0.0074, 0.0092, 0.012).cone(h(0.0985, 0.000, 0), h(0.1080, -0.0265, 0), 0.0092, 0.0098, 0.012).ball(h(0.1070, -0.0310, 0), [0.0126, 0.0108, 0.0122], 0.009).ball(h(0.0935, -0.0340, 0.0128), [0.0112, 0.0086, 0.0070], 0.008).ball(h(0.0985, -0.0430, 0.0070), [0.0060, 0.0038, 0.0036], 0.003, 1)
  .ball(h(0.0800, -0.0180, 0.0130), [0.0130, 0.0150, 0.0100], 0.016)
  .cone(h(0.0790, -0.054, 0), h(0.0700, -0.057, 0.020), 0.0145, 0.0122, 0.018).ball(h(0.0855, -0.0590, 0.006), [0.0062, 0.0040, 0.0125], 0.007).cone(h(0.0832, -0.0750, 0), h(0.0725, -0.0715, 0.020), 0.0094, 0.0062, 0.010)
  .ball(h(0.080, -0.0655, 0), [0.022, 0.0034, 0.0222], 0.004, 1)), 0.0655);
const EAR = { x: -0.007, y: 0.000, a: 0.0172, b: 0.0300, lean: 0.18, out: 0.42 }, { ear, Z0 } = earsOn((x, y, z) => HEAD.d(...h(x, y, z)), EAR);
// Hair: cropped at the sides, a narrow tongue left in the middle over the forehead, bare high up at both temples.
const front = (Z, Y) => 0.064 - 0.050 * ss(0.014, 0.042, Z) + 0.034 * ss(0.050, 0.070, Z) * ss(0.075, 0.045, Y); // how far ahead it grows
const hairline = (x, y, z) => { const [X, Y, Z] = local(x, y, z), low = X > -0.026 ? 0.016 - 0.016 * ss(0.002, 0.016, X) : -0.080, ear = Math.hypot((X + 0.0065) / 0.0225, (Y - 0.001) / 0.0350) - 1, a = Y - low, b = front(Z, Y) - X, k = X > 0 ? Math.max(0.012 - Math.abs(a - b), 0) / 0.012 : 0; return Math.min(Math.min(a, b) - k * k * 0.003, Z > 0.05 ? ear * 0.02 : 1); };
const tuft = (x, y, z) => { const [X, Y] = local(x, y, z), a = Math.atan2(z, Y + 0.02), b = Math.sin(X * 90 + 2.0 * Math.sin(a * 4 + 1) + Y * 60); return (0.0016 * Math.abs(Math.sin(a * 13 + 0.8 * b)) + 0.0005 * b - 0.0008) * (0.25 + 0.75 * ss(0.045, 0.080, Y)); };
const hairField = (x, y, z) => { const k = hairline(x, y, z), [X, Y, Z] = local(x, y, z), crown = ss(0.060, 0.090, Y), tongue = ss(0.030, 0.008, Z) * ss(-0.02, 0.03, X); return Math.min(HEAD.d(x, y, z), 0.07) - (0.0105 - 0.0045 * crown + 0.0060 * tongue) * ss(-0.003, 0.016, k) + 0.004 * (1 - ss(-0.008, 0.001, k)) + tuft(x, y, z) * ss(0.0, 0.014, k); };
const legs = tights(BODY), top = rash(BODY, HEAD, { over: legs.field, low: 0.962, collar: 1.496, side: 0.036, thick: 0.0050 });
// The cone and roll are baked on the two held bones. keep.js places them on the belt and between his fingers.
export const HOLD = { R: [...RIG.thumb.grip], L: [RIG.thumb.grip[0], RIG.thumb.grip[1], -RIG.thumb.grip[2]] };
const CONE = { low: -0.105, high: 0.112, r0: 0.0035, r1: 0.054 }, wide = y => CONE.r0 + (CONE.r1 - CONE.r0) * (y - CONE.low) / (CONE.high - CONE.low);
const inR = p => add(HOLD.R, p), inL = p => add(HOLD.L, p), rnd = s => { let a = s; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
// The paper: a sheet rolled up, its edge lying outside, a corner standing up over the rim at the back.
const rim = a => CONE.high + 0.030 * Math.exp(-(((Math.atan2(Math.sin(a - 2.6), Math.cos(a - 2.6))) / 0.75) ** 2)) - 0.005 * Math.cos(a * 2 + 0.6);
function paper(n, k) { const o = { pos: [], tri: [] }, turns = 1.16 * 6.28318; for (const [side, off] of [[0, 0], [1, -0.0014]]) { const b = o.pos.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * turns, lift = 0.0012 * a / turns; for (let j = 0; j <= k; j++) { const v = j / k, y = CONE.low + (rim(a) - CONE.low) * v, r = Math.max(0.0008, wide(y) + lift + off + 0.0010 * Math.sin(a * 3 + 5 * v) * v); o.pos.push(...inR([r * Math.cos(a), y, r * Math.sin(a)])); if (i && j) { const q = b + i * (k + 1) + j, t = q - k - 1, T = [q, q - 1, t, t, q - 1, t - 1]; o.tri.push(...(side ? T.reverse() : T)); } } } } return o; }
// One of them: a square stick with a slight bend and blunt ends. from, to: its ends; w: half its width
function stick(from, to, w, bow, twist, n) { const o = { pos: [], tri: [] }, d = norm(sub(to, from)), x = norm(cross(d, [Math.sin(twist), 0.2, Math.cos(twist)])), y = cross(d, x); for (let i = 0; i <= n; i++) { const u = i / n, p = add(add(from, scale(sub(to, from), u)), scale(x, bow * 4 * u * (1 - u))), r = w * (i === 0 || i === n ? 0.80 : 1); for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) o.pos.push(...add(p, add(scale(x, a * r), scale(y, b * r)))); if (i) for (let j = 0; j < 4; j++) { const a = 4 * i - 4 + j, b = 4 * i - 4 + (j + 1) % 4; o.tri.push(a, a + 4, b, b, a + 4, b + 4); } } const e = 4 * n; o.tri.push(0, 1, 2, 0, 2, 3, e, e + 2, e + 1, e, e + 3, e + 2); return o; }
export { stick };
function fries(n, k) { const R = rnd(77), all = []; for (let i = 0; i < n; i++) { const a = i * 2.39996 + 0.5 * R(), q = Math.sqrt((i + 0.4) / n), r0 = q * 0.030, r1 = q * (0.046 + 0.022 * R()), up = 0.050 + 0.052 * R() * (1.15 - 0.5 * q) + 0.012 * (1 - q), dx = 0.012 * (R() - 0.5), dz = 0.012 * (R() - 0.5); all.push(stick(inR([r0 * Math.cos(a), CONE.high - 0.050, r0 * Math.sin(a)]), inR([r1 * Math.cos(a) + dx, CONE.high + up * 0.72, r1 * Math.sin(a) + dz]), 0.0046 + 0.0010 * R(), 0.004 * (R() - 0.5), R() * 6.28, k)); } return merge(...all); }
// Mayonnaise: a spoonful that has begun to run, ahead and on top.
const DIP = [0.024, CONE.high + 0.026, 0.012], mayo = (x, y, z) => { const p = sub([x, y, z], inR(DIP)), a = Math.atan2(p[2], p[0]), w = 0.0022 * Math.sin(a * 2 + p[1] * 190); let d = Math.hypot(p[0] / 1.12, p[1] / 0.80, p[2] / 1.08) - 0.0265 - w; d = smin(d, Math.hypot(p[0] - 0.004, p[1] - 0.021, p[2]) - 0.0085, 0.014); d = smin(d, Math.hypot(p[0] - 0.024, Math.max(0, Math.abs(p[1] + 0.018) - 0.012), p[2] - 0.008) - 0.0080, 0.012); return d; };
function fork() { const at = add(DIP, [-0.008, 0.010, -0.006]), d = norm([-0.42, 1, -0.50]), s = norm(cross(d, [0.4, 0.2, 1])), t = scale(cross(d, s), 0.0011), o = { pos: [], tri: [] }, P = [[-0.018, 0.0042], [0.002, 0.0060], [0.016, 0.0058], [0.030, 0.0038], [0.058, 0.0044], [0.070, 0.0052], [0.075, 0.0034]]; P.forEach(([l, w], i) => { const c = add(at, scale(d, l)); for (const [a, b] of [[w, 1], [w, -1], [-w, -1], [-w, 1]]) o.pos.push(...inR(add(c, add(scale(s, a), scale(t, b))))); if (i) for (let j = 0; j < 4; j++) { const a = 4 * i - 4 + j, b = 4 * i - 4 + (j + 1) % 4; o.tri.push(a, b, a + 4, b, b + 4, a + 4); } }); const e = 4 * (P.length - 1); o.tri.push(e, e + 1, e + 2, e, e + 2, e + 3); return o; }
// The hand-rolled one: thin at the mouth, thick at the end that burns, and not quite straight.
export const ROLL = { from: -0.034, to: 0.082 }, bent = v => [0.0030 * Math.sin(v * 5.2), ROLL.from + (ROLL.to - ROLL.from) * v, 0.0022 * Math.sin(v * 8 + 1) - 0.0018];
function roll(n, k) { const o = { pos: [], tri: [] }, U = [0, 0.004, ...Array.from({ length: n }, (_, i) => (i + 1) / n * 0.90), 0.915, 0.985, 1], r = v => (v < 0.003 || v >= 1 ? 0.45 : 1) * (0.0034 + 0.0044 * v ** 0.8) * (1 + 0.05 * Math.sin(v * 31)); U.forEach((v, i) => { const c = bent(v); for (let j = 0; j < k; j++) { const a = j / k * 6.28318, q = r(v) * (1 + 0.06 * Math.sin(a * 2 + v * 12)); o.pos.push(...inL([c[0] + q * Math.cos(a), c[1], c[2] + q * Math.sin(a)])); if (i) { const p = (i - 1) * k + j, s = (i - 1) * k + (j + 1) % k; o.tri.push(p, p + k, s, s, p + k, s + k); } } }); const e = (U.length - 1) * k; for (let j = 2; j < k; j++) o.tri.push(0, j - 1, j, e, e + j, e + j - 1); return o; }
Object.assign(M, { paper: 23, fry: 24, mayo: 25, fork: 26, roll: 27 });
const more = (put, { fine, tiny }) => { const R = { tag: () => 'heldR', lit: 0.8 }, L = { tag: () => 'heldL', lit: 0.8 }, D = inR(DIP), st = fine ? 0.0050 : tiny ? 0.016 : 0.0095;
  put(M.paper, paper(fine ? 34 : tiny ? 7 : 14, fine ? 5 : 1), null, R); put(M.fry, fries(fine ? 34 : tiny ? 9 : 22, fine ? 3 : 1), null, R);
  const f = skinOf(mayo, D, st); put(M.mayo, f, mayo, { ...R }); if (!tiny) put(M.fork, fork(), null, R); put(M.roll, roll(fine ? 9 : 3, fine ? 10 : tiny ? 3 : 6), null, L); };
const skinOf = (f, D, s) => skin(f, lines(D[0] - 0.045, D[0] + 0.048, s), lines(D[1] - 0.042, D[1] + 0.042, s), lines(D[2] - 0.045, D[2] + 0.045, s), 1);
// A close webbing belt with a metal frame buckle and two loops round the
// straps of a soft, flared chalk bag. Leave the paper and the fork showing.
export function pouch() {
  const m = new Prop(), web = [38, 42, 51], edge = [84, 89, 96], steel = [201, 208, 211], saffron = [247, 177, 19];
  const ring = (n, r, y, z = r, x = 0) => Array.from({ length: n }, (_, i) => {
    const a = i * 2 * Math.PI / n;
    return [x + r * Math.cos(a), y, z * Math.sin(a)];
  });
  const strap = (y, d) => ring(24, 0.137 + d, y, 0.180 + d, 0.008);
  const open = { caps: false };
  m.loft([strap(-0.024, -0.012), strap(-0.022, 0), strap(0.022, 0), strap(0.024, -0.012)], web, 0, 0, open);
  for (const sign of [-1, 1]) {
    const y = sign * 0.019, z = sign * 0.037;
    m.loft([strap(y - 0.002, 0.001), strap(y + 0.002, 0.001)], edge, 0, 0, open);
    m.box([0.140, -0.028, z - 0.005], [0.154, 0.028, z + 0.005], steel);
    m.box([0.140, sign * 0.024 - 0.004, -0.034], [0.154, sign * 0.024 + 0.004, 0.034], steel);
    m.box([0.128, -0.024, sign * 0.061 - 0.007], [0.143, 0.024, sign * 0.061 + 0.007], edge);
    const x = POUCH.pocket[0] + sign * 0.032;
    m.box([x - 0.010, -0.037, 0.160], [x + 0.010, 0.029, 0.196], web);
    m.box([x - 0.014, 0.012, 0.163], [x + 0.014, 0.021, 0.199], steel);
  }
  m.box([0.146, -0.004, -0.040], [0.157, 0.004, 0.011], steel);
  m.box([0.143, -0.017, 0.005], [0.153, 0.017, 0.017], saffron);
  const at = p => add(POUCH.pocket, qrot(POUCH.tilt, p));
  const bag = (r, y) => ring(14, r, y).map(at);
  m.loft([bag(0.029, -0.113), bag(0.049, -0.102), bag(0.057, -0.056), bag(0.064, 0.046)], [186, 26, 41], 0, 0, open);
  m.loft([bag(0.029, -0.114), bag(0.046, -0.107), bag(0.053, -0.089)], web);
  m.loft([bag(0.064, 0.031), bag(0.069, 0.042), bag(0.069, 0.060), bag(0.047, 0.061)], web, 0, 0, open);
  m.loft([bag(0.070, 0.043), bag(0.071, 0.052)], saffron, 0, 0, open);
  // The cinch cord passes through a small toggle on the outside of the lip.
  m.box(at([0.021, 0.032, 0.056]), at([0.047, 0.054, 0.072]), edge);
  for (const sign of [-1, 1]) {
    const x = 0.033 + 0.006 * sign;
    m.tube([[x, 0.040, 0.065], [x, 0.012, 0.063], [x + 0.009 * sign, -0.028 + sign * 0.009, 0.052]].map(at),
      0.003, saffron, 0, 0, 4);
  }
  return m;
}
export function singleFry() {
  const m = new Prop(), cut = (y, r, bend) =>
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => [x * r + bend, y, z * r]);
  m.loft([cut(-0.021, 0.006, 0), cut(-0.013, 0.009, 0), cut(0.040, 0.009, 0.004), cut(0.091, 0.008, 0), cut(0.097, 0.006, 0)],
    p => p[1] > 0.094 || p[1] < -0.018 ? [194, 102, 24] : [255, 198, 58], 0, 0, { sharp: true });
  return m;
}
const made = maker({ BODY, HEAD, ear, hairline, under: 0.030, wry: true, seed: 11, brows: null, top, legs, more, hair: { field: hairField, box: [[-0.135, 0.095], [1.555, 1.790], 0.108], comb: p => p[1] > HC[1] + 0.055 ? norm([0.9, 0.25, 0.25 * Math.sign(p[2])]) : norm([-0.35, -0.95, 0.25 * Math.sign(p[2])]), tips: 340, tip: 0.0085, lit: 0.82, step: 0.0090, most: [3000, 480] } });
export const { build, solid, LEVELS } = made; export { BODY, HEAD }; export const keep = gl => createKeep(gl, { art: things(gl, { band: pouch, fry: singleFry }), point: inR([0, CONE.low, 0]), mouth: h(0.0790, -0.0660, -0.0165) });
const { HCG, SHG, AXG, WRG } = PLACES, vec = v => `vec3(${v.map(k => k.toFixed(4))})`;
// The flag: three upright bands, black, yellow and red, of one width, black at the side of the pole. In front they run from the raglan seams to the hips and narrow with him; behind him the same, so that they read the right way round from there too. Down the outside of arms and legs a narrow one more.
const suit = `float al=dot(a-${SHG},${AXG}),arm=ss(-e,e,z-.170-.30*max(0.,1.36-p.y))*step(.98,p.y);vec3 black=#0b0c0e,yellow=#f2b70a,red=#c4101f,seam=#050506;c=#17191d;float line=1.;
  if(p.y>.90){float W=.150-.030*ss(1.36,1.12,p.y)+.022*ss(1.10,.96,p.y),u=(p.x>-.010?p.z:-p.z)/W,k=e/W,yo=min(.050-al+1.2*max(0.,1.395-p.y),1.482+.036*p.z*p.z/max(1e-5,p.z*p.z+(p.x+.01)*(p.x+.01))+.020*max(0.,-(p.x+.01)/max(.01,length(vec2(p.x+.01,p.z))))-p.y),lo=p.y-.985-.30*max(0.,.10-z)*step(-.010,p.x),on=ss(-e,e,min(yo,lo))*(1.-arm)*ss(1.+k,1.-k,abs(u));
   vec3 f=mix(black,yellow,ss(.3333+k,.3333-k,u));f=mix(f,red,ss(-.3333+k,-.3333-k,u));c=mix(c,f,on);float cut=min(min(abs(u-.3333),abs(u+.3333)),abs(abs(u)-1.))*W;line=min(cut+(1.-on),abs(min(yo,lo))+arm+max(0.,abs(u)-1.));}
  if(arm>.5){float v=dot(a-${SHG},normalize(cross(${AXG},vec3(1.,0.,0.))))*1.+.004,t=(p.z>0.?1.:-1.)*(p.x+.012),o=step(0.,n.y+.25);float s=ss(.012-e,.012+e,al);c=mix(c,yellow,band(-.0115,.0115,t,e)*o*s);c=mix(c,red,band(.0115+.0,.0115,t-.0115,e)*o*s);line=min(abs(t+.0115),min(abs(t-.0115),abs(t-.0345)))+(1.-o*s);}
  if(p.y<=.90){float t=(p.z>0.?1.:-1.)*(p.x+.006)+.0,o=ss(.106,.116,z);c=mix(c,yellow,band(-.0,.0125,-t,e)*o);c=mix(c,red,band(-.025,.0125,-t,e)*o);line=min(min(abs(t+.0125),abs(t-.0125)),abs(t-.0375))+(1.-o);}
  float st=ss(.0014+e,.0014-e,line);c=mix(c,seam,.7*st*mid);s.h-=.0005*st;`;
export const paint = TOOLS + skinPaint({ light: '#d6ab90', tan: '#cb9274', lip: '#a85f53', flush: 0.85, stubble: 0.62, stub: '#7a5a3e', freckle: 0.22, down: 0.42, downCol: '#8a6742', lines: 0.62, rings: 0.42, extra: `
  {float sm=length(vec2(q.x-.066,(q.y+.052)*.8)),nl=abs(z-.0245-.30*max(0.,-.030-q.y));c*=1.-.13*ss(.0024,.0,nl)*ss(-.028,-.036,q.y)*ss(-.064,-.052,q.y)*face;s.h-=.0004*ss(.0024,.0,nl)*ss(-.028,-.036,q.y)*ss(-.064,-.052,q.y)*face;}
  {float F=.064-.050*ss(.014,.042,z)+.034*ss(.050,.070,z)*ss(.075,.045,q.y),d=q.x-F,near=ss(.016,-.002,d)*ss(.012,.030,q.y);c=mix(c,#7d5c3b,near*(.40+.45*ss(.35,.7,noise(p*vec3(620.,620.,620.)))*fine)*step(-.03,q.x));}
  ${earPaint(EAR, Z0)}
  ${browPaint('#5e4028', { y: 0.0370, w: 0.0036, a: 0.8 })}
  {float bare=ss(.050,.070,q.y);c=mix(c,c*vec3(1.05,.93,.88),bare*.6);s.rough=mix(s.rough,.36,bare);}` }) + `
void look(int m,vec3 p,vec3 n,float px,bool front,inout Surf s){vec3 q=p-${HCG},a=vec3(p.xy,abs(p.z));float z=a.z,mid=1.-ss(.003,.012,px),fine=1.-ss(.0006,.003,px),e=max(px,.0006);
 if(m==0)body(p,n,px,s);
 else if(m==1||m==2){vec3 c;${suit}${lycra.replace('if(!front)', 's.col=c*cl;s.rough=.50;s.f0=.040;if(!front)')}}
 else if(m==3){bool brow=q.x>.045&&q.y<.058&&q.y>.018&&z<.066;float g=sign(p.z);vec3 d=brow?normalize(vec3(-.25,.2,g)):normalize(mix(vec3(mix(.16,-.45,ss(-.085,-.035,q.x)),-.90,.0),vec3(1.,.3,.20*g),ss(.035,.080,q.y))),lo=#7d5b39,hi=#aa8355;
  ${strands('float grey=brow?0.:ss(.055,.02,q.y)*(.35+.65*ss(.30,.70,noise(k*vec3(420.,420.,20.))));lo=mix(lo,#7a6c5c,grey*.45);hi=mix(hi,#b9ac98,grey*.45);if(brow){lo=#6b4c30;hi=#94704a;}', 0).replaceAll('dot(p,', 'dot(q,')}
  if(!brow){float thin=ss(.070,.098,q.y)*(1.-.75*ss(.028,.008,z)*ss(-.02,.03,q.x)),gap=ss(.36,.66,noise(k*vec3(520.,520.,26.)+2.)*.6+.4*noise(p*90.));s.ao=mix(1.,s.ao,.6);s.col=mix(s.col,#c98f72,thin*(.30+.55*gap));s.hair=1.-.8*thin*gap;}}
 else if(m==10){s.col=#101114*(.92+.1*noise(p*90.));s.rough=.6;s.f0=.03;s.h=.0002*sin(atan(p.z,p.x+.01)*150.)*fine;}
 else if(m==4)${eyePaint('#7c847f', '#3b4543')}
 else if(m==23){vec3 r=p-${vec(HOLD.R)};float A=atan(r.z,r.x),y=r.y,k=max(px,.0004)/max(.012,length(r.xz)),t=(A-.35)/.40;vec3 c=#efe8d8;c*=.96+.06*noise(p*160.);
   float on=ss(-.066,-.066+e*2.,y)*ss(k*3.,-k*3.,abs(t)-1.);vec3 f=mix(#15161a,#f2b70a,ss(.3333+k*2.5,.3333-k*2.5,t));f=mix(f,#c4101f,ss(-.3333+k*2.5,-.3333-k*2.5,t));c=mix(c,f,on);
   float fat=ss(.42,.74,noise(p*46.+4.)+.55*ss(.02,.11,y)-.25);c=mix(c,c*vec3(.86,.74,.52),fat*.75);if(!front)c=mix(#e9dfc8,#d9b878,ss(.05,.10,y)*.6)*.72;s.col=c;s.rough=mix(.82,.42,fat);s.f0=.03;s.soft=.35;s.h=.0005*noise(p*vec3(60.,20.,60.))*mid;}
 else if(m==24){vec3 r=p-${vec(HOLD.R)};float v=noise(p*120.),w=noise(p*430.);vec3 c=mix(#f0a01a,#ffd04c,v*.65+.35*w);float up=ss(${(CONE.high + 0.010).toFixed(3)},${(CONE.high + 0.075).toFixed(3)},r.y);c=mix(c*vec3(.74,.55,.34),c,ss(${(CONE.high - 0.022).toFixed(3)},${(CONE.high + 0.022).toFixed(3)},r.y));c=mix(c,#b8701a,ss(.60,.85,noise(p*70.+3.))*.4);s.col=c;s.rough=.92;s.f0=.0;s.soft=.8;s.ao*=.75+.45*ss(${(CONE.high - 0.03).toFixed(3)},${(CONE.high + 0.030).toFixed(3)},r.y);}
 else if(m==25){s.col=#f6ecc0*(.97+.03*noise(p*60.));s.rough=.20;s.f0=.045;s.soft=1.4;}
 else if(m==26){s.col=mix(#d2a56a,#e6c48e,noise(vec3(p.x*700.,p.y*60.,p.z*700.)));s.rough=.75;s.f0=.03;}
 else if(m==27){float v=(p.y-${(HOLD.L[1] + ROLL.from).toFixed(4)})/${(ROLL.to - ROLL.from).toFixed(4)},w=noise(p*900.),x=v+.030*(noise(p*500.)-.5);vec3 c=#ece4d2*(.90+.12*noise(p*vec3(420.,120.,420.)));c=mix(c,c*vec3(.80,.66,.44),ss(.18,.0,v)*.8+.35*ss(.5,.8,noise(p*240.)));c=mix(c,#3a2a1e,ss(.860,.885,x));float hot=band(.922,.036,x,.016);c=mix(c,mix(#4a4744,#a5a19b,w),ss(.955,.980,x));
   s.col=c+vec3(5.2,1.05,.10)*hot*uFace.w*(.55+.8*w);s.rough=.85;s.f0=.02;s.soft=.3;}
 else ${teethPaint}
}`;
