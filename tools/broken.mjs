// The wave after its lip has landed, drawn: the water then splits and mixes with air, which the tank cannot follow. Used by tools/bake.mjs, in section units (lengths L, times sqrt(L / g)).
// Every column moves on a smooth path in time that starts at the place and the speed the tank left it with, so nothing jumps when the lip lands. All numbers are assumed unless they come from the tank.
//  foot   where the lip meets the face. It runs on at the speed at which the falling sheet cuts the water ahead, then becomes the front of the whitewater
//  tube   the air between roof and floor, from the back of the cavity to the foot. The roof comes down on to the floor; what is left is a line inside the water, drawn in to the foot
//  splash water thrown up just ahead of the foot
import { COLS, META, ROWS, ROW_T, LM, tauOf, T_POST } from '../src/layout.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, s5 = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * x * (10 + x * (6 * x - 15)); }, mix = (a, b, f) => a + (b - a) * f;
const softmin = (a, b, k) => { const d = Math.abs(a - b) / k; return Math.min(a, b) - k * Math.log1p(Math.exp(-d)); };
const FILL = 3, KEEP = [4, 9], SETTLE = 0.4, R = ROW_T; // FILL: the trough fades like exp(-t / FILL) once the foam has run into it. KEEP: the drawn wave holds its water until the first time and lets go of it by the second. SETTLE: how soon the water's own motion at the landing gives way to the drawn one
// The front of an old bore. At the landing the roller is round and stands upright at its foot. Laser measurements of broken waves (Carini 2019, University of Washington, table 2.1) find a line through the upper four fifths of the front at 12 to 16 degrees in the middle, 27 at the 95th percentile: so it leans back, from AGE[0] to AGE[1] after the landing, to a front LONG times as long as it is high, whose lowest part, TOE of the height, stays a small round roller (the measured line leaves out the lowest fifth). When it does so is assumed. Not at Nazaré (wall), which is drawn after film.
const LONG = 2.8, TOE = 0.35, AGE = [2, 8];
export function pchip(X, Y) { // monotone cubic
  const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i]; m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); }
  return q => { let a = 0, b = n - 1; while (b - a > 1) { const c = (a + b) >> 1; X[c] <= q ? a = c : b = c; } const h = X[a + 1] - X[a], t = clamp((q - X[a]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return Y[a] * (2 * t3 - 3 * t2 + 1) + h * m[a] * (t3 - 2 * t2 + t) + Y[a + 1] * (3 * t2 - 2 * t3) + h * m[a + 1] * (t3 - t2); };
}
const line = (P, k) => { const X = [], Y = []; for (const p of P) if (!X.length || p[0] > X.at(-1) + 1e-5) { X.push(p[0]); Y.push(p[k]); } return pchip(X, Y); }; // a sheet as a function of x

export function drawBroken({ get, put, td, bed, xV, profile: pr }) {
  const P0 = Array.from({ length: COLS }, (_, i) => [get(R, i, 0), get(R, i, 1), get(R, i, 4)]), Hc = get(R, META, 1), Tt = pr.tube, tau = r => tauOf(r, td), dt = tau(R) - tau(R - 1);
  let ic = LM.cave, near = 9; for (let i = LM.cave + 4; i < COLS; i++) { const q = Math.hypot(P0[i][0] - P0[LM.tip][0], P0[i][1] - P0[LM.tip][1]); if (q < near) { near = q; ic = i; } }
  let kv = LM.tip; for (let i = LM.tip; i < ic; i++) if (P0[i][0] < P0[kv][0]) kv = i;
  const cTD = (get(R, META, 0) - get(R - 6, META, 0)) / (6 * dt), cB = Math.min(cTD, Math.sqrt(bed.reef + 0.55 * Hc)), ref = p => get(R, META, 0) + cB * p + (cTD - cB) * 1.5 * (1 - Math.exp(-p / 1.5));
  // How the sheet moves across itself as it lands, in the frame of the crest: the columns' own motion over the last rows, with the part along the sheet left out.
  const V0 = P0.map((p, i) => [0, 1].map(k => (3 * get(R, i, k) - 4 * get(R - 3, i, k) + get(R - 6, i, k)) / (6 * dt))), dir = (i, w = 2) => { const a = P0[Math.max(0, i - w)], b = P0[Math.min(COLS - 1, i + w)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const across = i => { const [x, y] = dir(i); return -V0[i][0] * y + V0[i][1] * x; };
  // Speed of the foot: where the line of the falling sheet cuts the line of the water ahead, both moving across themselves.
  const mean = (from, to, near) => { let nx = 0, ny = 0, u = 0, w = 0; for (let i = from; i !== to; i += Math.sign(to - from)) { const d = Math.hypot(P0[i][0] - P0[ic][0], P0[i][1] - P0[ic][1]); if (d < 0.03 || d > near) continue; const [a, b] = dir(i), g = 1; nx -= g * b; ny += g * a; u += g * across(i); w += g; } return [nx / w, ny / w, u / w]; }, s1 = mean(LM.tip, LM.crest, 0.16), s2 = mean(ic + 1, COLS - 1, 0.2), det = s1[0] * s2[1] - s1[1] * s2[0], vF = clamp((s1[2] * s2[1] - s1[1] * s2[2]) / det, -0.5, 1.5);
  const cx = P0[ic][0], tx = P0[LM.tip][0], ty = P0[LM.tip][1], tail = P0[COLS - 1][0], xv = P0[kv][0], front0 = P0.slice(ic), stillY = line(front0, 1), stillL = line(front0, 2), floorY = line(P0.slice(kv, ic + 1), 1), dry = P0.map((p, i) => i > LM.tip && i < kv ? Math.max(0, p[1] - floorY(p[0])) : 0);
  const shut = [0.2 * Tt, 1.3 * Tt], gone = [1.25 * Tt, 1.25 * Tt + 1.1], run = pr.tumble || 2 * Tt, area = Q => { let a = 0; for (let i = 1; i < COLS; i++) a += 0.5 * (Q[i][1] + Q[i - 1][1]) * (Q[i][0] - Q[i - 1][0]); return a; }, A0 = area(P0);
  const calm = (y, p, end) => (y > 0 ? y : y * Math.exp(-p / FILL)) * end; // the trough fills up again
  const j3 = p => Math.exp(-p / 0.3); let start = null;
  function shape(p, motion) {
    const wall = pr.wall, m = wall ? s5(...wall.roll, p) : s5(0.35 * Tt, 2.1 * Tt, p), end = 1 - s5(T_POST * 0.6, T_POST, p), Hb = Hc * (0.92 - pr.bore[0] + pr.bore[0] * Math.exp(-p / pr.bore[1])) * end, h = mix(1 - 0.16 * s5(0, Math.max(run, 1.4 * Tt), p), Hb / Hc, pr.tumble ? s5(0.2 * run, 1.4 * run, p) : m);
    const old = wall ? 0 : s5(...AGE, p), reach = 0.95 * Hb + 0.35, F0 = mix(cx + vF * 0.6 * (1 - Math.exp(-p / 0.6)), reach + (wall ? 0.1 : 0), wall ? s5(...wall.join, p) : s5(0, run, p)), F = mix(F0, Math.max(F0, LONG * Hb), old), low = pr.tumble ? 1 - s5(0.3 * run, 1.3 * run, p) : 1, face = x => { const y = stillY(x); return calm(y > 0 ? y * low : y, p, end); }, wS = wall ? wall.wide * Hc * s5(-0.5, wall.up, p) * (1 - 0.6 * s5(...wall.join, p)) : 0.34 * Hc + 0.30 * p * Math.exp(-p / 3), yC = P0[LM.crest][1] * h, splash = (wall ? (yC * wall.top - face(F)) * s5(0, wall.up, p) * (1 - s5(...wall.roll, p)) : pr.splash * Hc * s5(0, 0.75, p) * (1 - s5(0.7, 2, p))) * end, heap = wall ? 0.95 / wall.top * s5(...wall.fill, p) : 0.45 * s5(0.35, 1.2, p), yF = face(F) + splash * heap, high = pr.tumble ? 1 - s5(0.6 * run, 1.8 * run, p) : 0, slope = u => { const d = 1.15 * u * u / (u + 0.15); return mix(yC, yF, d) + 0.2 * (yC - yF) * 2.6 * d * Math.sqrt(1 - Math.min(1, d)); }, in1 = Math.exp(-p / 0.3), Q = P0.map(() => [0, 0]);
    for (let i = 0; i <= LM.tip; i++) { // back and falling sheet, turning into the round front of the roller
      const [x0, y0] = P0[i], f = clamp((i - LM.crest) / (LM.tip - LM.crest), 0, 1), w = ss(LM.crest, LM.tip, i), X = x0 + (F - cx + (cx - tx) * (1 - in1)) * w, Y = mix(y0 * h, y0 + yF - P0[ic][1] + (P0[ic][1] - ty) * (1 - in1), w);
      const g = m * ss(LM.crest, LM.crest + 16, i); Q[i] = i <= LM.crest ? [x0, y0 * h] : [mix(X, F * Math.sin(f * Math.PI / 2) ** (wall ? 0.72 : 0.85), g), mix(Y, mix(yC * Math.cos(f * Math.PI / 2) ** (wall ? 0.72 : 1.15) + yF * f, slope(Math.sin(f * Math.PI / 2) ** 0.85), high), g)];
      if (i > LM.crest && old) { const b = F - 0.9 * TOE * Hb, a = clamp((f - 0.55) / 0.45, 0, 1) * Math.PI / 2, x = f < 0.55 ? b * f / 0.55 : b + (F - b) * Math.sin(a), u = x / F, v = (1 - TOE) * (1 - mix(u, u * u * (3 - 2 * u), 0.6)) + TOE * Math.cos(a); Q[i][0] = mix(Q[i][0], x, old); Q[i][1] = mix(Q[i][1], yF + (yC - yF) * v, old); }
    }
    for (let i = ic; i < COLS; i++) { const f = (i - ic) / (COLS - 1 - ic), x = mix(P0[i][0] + (F - cx) * (1 - f) ** 2, F + (tail - F) * (0.13 * f + 0.87 * f ** 2.6), s5(0, 1.2, p)), q = (x - F) / wS, up = splash * mix(heap, 1, ss(0, 0.75, q)) * (wall ? Math.exp(-1.1 * Math.max(0, q - 0.75) ** 3) : Math.exp(-1.1 * Math.max(0, q - 0.75) ** 2)); Q[i] = [x + (wall ? wall.lean : 0.35) * (up - splash * heap * Math.exp(-q * q)), face(x) + up]; } // it leans forward as it flies
    const top = line(Q.slice(LM.crest - 12, LM.tip + 1), 1), V = mix(xv, F, s5(...gone, p)), back = P0[kv][1], sink = s5(...shut, p), deep = 1 - s5(...gone, p); // the tube: floor, then the roof at what is left of the gap over it
    for (let i = LM.tip + 1; i < ic; i++) {
      const roof = i < kv, s = clamp((P0[i][0] - xv) / ((roof ? tx : cx) - xv), 0, 1), x = mix(V, F + (roof ? (tx - cx) * in1 : 0), s), fy = (roof ? floorY(P0[i][0]) : P0[i][1]) - P0[ic][1], Fy = wall ? mix(yF, face(F) + fy, deep * (1 - s ** 3)) : yF + fy * deep * (1 - 0.25 * sink); let y = Fy;
      if (roof) { const lag = 0.18 * Tt * (1 - s), g = dry[i] * (1 - s5(shut[0] + lag, shut[1] - 0.18 * Tt + lag, p)), room = top(x) - Fy - 0.03 * ss(0, 0.4, p) * (1 - s); y = Fy + Math.max(0, g < 1e-6 ? 0 : g + Math.min(0, softmin(g, room, 0.012) - softmin(g, g + 0.4, 0.012))); }
      Q[i] = [x, y];
    }
    if (motion) for (let i = 0; i < COLS; i++) { const k = motion[i] * p * Math.exp(-p / SETTLE), [a, b] = dir(i); Q[i][0] -= k * b; Q[i][1] += k * a; }
    if (start) for (let i = 0; i < COLS; i++) { Q[i][0] += (P0[i][0] - start[i][0]) * j3(p); Q[i][1] += (P0[i][1] - start[i][1]) * j3(p); } else return Q;
    { const g = s5(0, 0.12, p), x = Q[ic][0]; for (let i = LM.tip + 1; i < kv; i++) if (Q[i][0] > x) Q[i][0] = mix(Q[i][0], x, g); } // the blunt end of a thick lip does not stick out past the place where it meets the water
    const under = deep > 0.1 && line(Q.slice(kv, ic + 1), 1); if (under) for (let i = LM.tip + 1; i < kv; i++) if (Q[i][0] > Q[kv][0]) Q[i][1] = Math.max(Q[i][1], under(Q[i][0])); // the roof rests on the floor, it does not pass through it
    if (pr.thin) for (let i = LM.tip + 1; i < kv; i++) { let y = -9; for (let c = LM.crest - 10; c < LM.tip; c++) { const [a, b] = Q[c], [d, e] = Q[c + 1]; if ((a <= Q[i][0]) !== (d <= Q[i][0])) y = Math.max(y, b + (e - b) * (Q[i][0] - a) / (d - a)); } if (y > -9 && Q[i][1] > y) Q[i][1] = y; } // nor through the sheet over it, where that is thin and steep
    for (let i = LM.crest; i <= LM.tip; i++) { const g = s5(0, 0.12, p), [x, y] = Q[ic]; if (Q[i][0] > x) Q[i][0] = mix(Q[i][0], x, g); if (Q[i][1] < y) Q[i][1] = mix(Q[i][1], y, g); } // the lip ends in the water, not under it
    // No water appears or vanishes: what the splash, the closing tube and the filling trough take or give is spread over the wave above, by an amount that depends on x alone, so sheets keep their distance.
    // Nor may the trough be drawn down on to the reef that the wave runs up: it keeps a quarter of the depth there.
    const [b0, b1] = pr.spread || [-3.2, -0.3], wide = x => s5(b0, b1, x) * (1 - s5(F - 0.25, F + 0.75, x)), depth = x => mix(bed.deep, bed.reef, clamp((x + ref(p) - bed.xs + xV) / (bed.xe - bed.xs), 0, 1)); let W = 0; for (let x = b0; x < 5; x += 0.02) W += 0.02 * wide(x);
    const air = wall ? wall.air * Math.max(0, area(Q) - A0) : 0; Q.air = air; Q.lead = (wall ? 1.9 : 2.2) * wS * Math.min(1, splash / (0.1 * Hc)) + 0.05; // how far the white water reaches ahead of the foot
    for (let n = 0; n < 12; n++) { const d = (area(Q) - A0 - air) * (1 - s5(...KEEP, p)) / W; for (const q of Q) { const y = q[1] - d * wide(q[0]), D = 0.75 * depth(q[0]), e = Math.max(0, -y / D); q[1] = mix(y, y / (1 + e ** 8) ** 0.125, s5(0, 1, p)); } }
    return Q;
  }
  // What the drawn path lacks of the sheet's own speed at the landing. None at the foot, where the lip stops in the water.
  const e = 1e-3, a = shape(0), b = shape(e), motion = P0.map((p, i) => { const [x, y] = dir(i), d = Math.hypot(p[0] - cx, p[1] - P0[ic][1]); return (across(i) + ((b[i][0] - a[i][0]) * y - (b[i][1] - a[i][1]) * x) / e) * (1 - Math.exp(-((d / 0.06) ** 2))) * ss(0, 12, i) * ss(COLS - 1, COLS - 12, i); }), s0 = shape(0, motion); start = s0;
  for (let r = R + 1; r < ROWS; r++) {
    const p = tau(r) - td, Q = shape(p, motion); let hi = -9;
    for (let i = 0; i < COLS; i++) { const [x, y] = Q[i]; put(r, i, 0, x); put(r, i, 1, y); put(r, i, 4, i > ic ? stillL(x) * Math.exp(-p * 1.2) : P0[i][2]); hi = Math.max(hi, y); }
    put(r, META, 0, ref(p)); put(r, META, 1, hi); put(r, META, 5, Q.lead * s5(0, 0.3, p)); put(r, META, 6, Q.air);
  }
  return { ic, Tt, cB, vF, motion, kv };
}
