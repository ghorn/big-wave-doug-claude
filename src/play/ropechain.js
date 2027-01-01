// A tow rope as it hangs, runs and trails: a chain of points with length and weight, tied to the ski or the boat at one end, with the handle at the other. In his hands it only follows him; once he lets go it is free: the handle drops, skips over the water and is towed away.
// Only for the eye: nothing here pulls at him, that is hands.js. It goes in steps of its own, STEP s, whatever the pictures do, and has no dice, so a replay shows the same.
//   const C = createChain(); C.step(dt, { a: where it is tied, b: his hands or null, long: m of rope, tension: N measured at the rider, water(P, n, O): for n points (x, y, z) in P the height below and the water's way over the ground, 3 numbers each, into O, or null, p, q: place and turn of the ski, so that it does not go through the sled, share: 0 to 1, how much of it is out; back: which way it trails when it was not there before });  then C.points (x, y, z; from a to the knot of the bridle), C.b (the middle of the handle), C.bar (the way the handle runs)
export const ROPES = 24; // pieces of rope between the knots
export const CHAIN = { long: 8.4, bridle: 0.42, rope: 0.045, handle: 0.45, air: 0.14, airHandle: 0.022, wet: 9, along: 0.35, skim: 1.7, drags: 0.75, bounce: 0.35, sag: 0.004, bow: 1.7, thrown: [3, 1.2] };
// long: m from the post to the handle; rope: kg/m, floating line 9.5 mm thick [A]; handle: kg, with its floats and the bridle [A]; air, airHandle: 1/m, drag of the line athwart and of the handle: half of the air's density * thickness * 1.1 / kg per m, and the like; wet, along: 1/m, drag of the line in water, athwart and along itself [A]; skim: 1/m2, how hard the water throws the handle up: times speed squared and how deep it is in; drags: how much of that it takes from its way [chosen by eye: it skips over chop at 15 m/s, lies down at 5]; bounce: how much of its fall it keeps; sag: m that a taut rope is longer than its way; bow: how far apart the ends of two pieces stay, in pieces: 2 straight, 1.7 a bend of 64 degrees, a bow about 0.3 m wide [chosen: a stiff floating line]; thrown: m/s that he gives the handle when he lets go, towards the ski and up [chosen: as in films of tow surfing, he throws it away from his board]
const STEP = 1 / 120, G = 9.81, LOOPS = 10, N = ROPES, LOOK = 4; // LOOK: every so many points one asks for the water
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const turned = (q, x, y, z, s, o) => { const X = q[0] * s, Y = q[1] * s, Z = q[2] * s, w = q[3], a = 2 * (Y * z - Z * y), b = 2 * (Z * x - X * z), c = 2 * (X * y - Y * x); o[0] = x + w * a + Y * c - Z * b; o[1] = y + w * b + Z * a - X * c; o[2] = z + w * c + X * b - Y * a; return o; };
export function createChain(opts) {
  const K = { ...CHAIN, ...opts }, n = N + 2 /* the last one is the handle */, L = 3 * n, p = new Float64Array(L), v = new Float64Array(L), was = new Float64Array(L), end = L - 3, spots = Math.floor(N / LOOK) + 2, ask = new Float64Array(3 * spots), got = new Float64Array(3 * spots), high = new Float64Array(n), flow = new Float64Array(2 * n), a0 = [0, 0, 0], b0 = [0, 0, 0], a1 = [0, 0, 0], b1 = [0, 0, 0], o = [0, 0, 0], u = [0, 0, 0], bar = [0, 0, 1], b = [0, 0, 0]; let left = 0, seed = false, seen = false, held = false, long = K.long, roll = 0, spin = 0, wets = 0, hits = 0;
  const lay = (A, B, back, water) => { for (let i = 0; i < n; i++) { const s = i / (n - 1); for (let k = 0; k < 3; k++) { p[3 * i + k] = B ? A[k] + (B[k] - A[k]) * s : A[k] + back[k] * s * long; v[3 * i + k] = 0; } } if (!B && water) { read(water); for (let i = 1; i < n; i++) p[3 * i + 1] = Math.max(high[i], A[1] - 0.25 * long * i / (n - 1)); } roll = spin = 0; held = !!B; };
  // The water under it, at every fourth point and between them by the way
  const read = water => { for (let j = 0; j < spots; j++) { const i = j === spots - 1 ? n - 1 : j * LOOK; ask[3 * j] = p[3 * i]; ask[3 * j + 1] = p[3 * i + 1] + 0.6; ask[3 * j + 2] = p[3 * i + 2]; } water(ask, spots, got); for (let i = 0; i < n; i++) { const j = i === n - 1 ? spots - 1 : Math.min(Math.floor(i / LOOK), spots - 2), s = i === n - 1 ? 0 : i / LOOK - j, e = i === n - 1 ? j : j + 1 > spots - 2 ? j : j + 1; high[i] = got[3 * j] + (got[3 * e] - got[3 * j]) * s; flow[2 * i] = got[3 * j + 1]; flow[2 * i + 1] = got[3 * j + 2]; } };
  const C = { points: p, knots: N + 1, bar, b, get free() { return seen && !held; }, get held() { return seen && held; }, a: a1, get hits() { return hits; }, get long() { return long; },
    forget() { seen = false; left = 0; },
    step(dt, { a, b: h = null, long: whole = K.long, tension = 0, share = 1, water = null, q = null, p: at = null, back = [-1, 0, 0] }) {
      const want = Math.max(0.6, whole * share); if (!seen || len(a[0] - a1[0], a[1] - a1[1], a[2] - a1[2]) > 2 + 45 * dt || h && !held && seen) { long = want; for (let k = 0; k < 3; k++) { a1[k] = a[k]; b1[k] = h ? h[k] : 0; } lay(a, h, back, water); seed = !!h; seen = true; left = 0; if (!(dt > 0)) { C.ends(h); return C; } } // not here a moment ago, or somewhere else: a film that begins in the middle, or he has it in his hands again
      if (!(dt > 0)) return C; for (let k = 0; k < 3; k++) { a0[k] = a1[k]; a1[k] = a[k]; b0[k] = b1[k]; if (h) b1[k] = h[k]; }
      // A tight line can arrive already at tow speed. Transfer the ends’
      // motion on the first moving sample only when the rider feels a pull.
      // A loose line may still be at rest even as the boat accelerates.
      if (seed && h && (a1[0] !== a0[0] || a1[1] !== a0[1] || a1[2] !== a0[2])) {
        if (tension > 0) for (let i = 1; i < n; i++) {
          const s = i / (n - 1);
          for (let k = 0; k < 3; k++)
            v[i * 3 + k] = clamp(((1 - s) * (a1[k] - a0[k]) + s * (b1[k] - b0[k])) / dt, -60, 60);
        }
        seed = false;
      }
      const freed = held && !h; held = !!h; if (freed) { const l = len(a[0] - p[end], a[1] - p[end + 1], a[2] - p[end + 2]) || 1; for (let k = 0; k < 3; k++) v[end + k] += (a[k] - p[end + k]) / l * K.thrown[0]; v[end + 1] += K.thrown[1]; } /* he throws it from him, clear of his board */ long = want;
      const near = h ? len(h[0] - a[0], h[1] - a[1], h[2] - a[2]) : 0, all = h ? Math.max(want, near + K.sag) : long, piece = (all - K.bridle) / N, tight = h && near > want - 0.1; if (water && !tight) read(water); else high.fill(-1e9);
      left += Math.min(dt, 0.1); const steps = Math.floor(left / STEP + 1e-6), from = left; left -= steps * STEP; for (let s = 1; s <= steps; s++) { const f = clamp(1 - (from - s * STEP) / Math.max(dt, 1e-6), 0, 1); tick(f, h, piece, q, at, tension); } C.ends(h); return C; },
    // drawn where the ends are now, not where they were at the last step
    ends(h) { p[0] = a1[0]; p[1] = a1[1]; p[2] = a1[2]; if (h) { p[end] = h[0]; p[end + 1] = h[1]; p[end + 2] = h[2]; } for (let k = 0; k < 3; k++) b[k] = p[end + k]; const x = p[end] - p[end - 3], y = p[end + 1] - p[end - 2], z = p[end + 2] - p[end - 1], l = Math.hypot(x, z) || 1, m = len(x, y, z) || 1, c = Math.cos(roll), s = Math.sin(roll), X = -z / l, Z = x / l; bar[0] = X * c + -y * x / l / m * s; bar[1] = l / m * s; bar[2] = Z * c + -y * z / l / m * s; } };
  // A measured pull changes the shape even when the distance between the hands and post is unchanged.
  // The ride already owns the spring and damper. Apply its load just once to the drawing of the line.
  // For a small bend, the net pull on a knot is T times the change in slope on its two sides.
  // Solve all the new positions together (implicit Euler). A wave can cross several of these short
  // pieces in a step. An explicit update would go unstable. The bridle is its own, longer piece.
  const upper = new Float64Array(N + 1);
  function tensionStep(load) {
    const span = len(p[end] - p[0], p[end + 1] - p[1], p[end + 2] - p[2]);
    const main = Math.max(0.01, (span - K.bridle) / N);
    const impulse = STEP * STEP * load / K.rope;
    for (let i = 1; i <= N; i++) {
      const right = i === N ? K.bridle : main;
      const q = impulse * 2 / (main + right);
      const a = q / main, c = q / right;
      const inv = 1 / (1 + a * (1 - upper[i - 1]) + c);
      upper[i] = c * inv;
      for (let j = i * 3; j < i * 3 + 3; j++) p[j] = (p[j] + a * p[j - 3]) * inv;
    }
    for (let i = N; i > 0; i--) for (let j = i * 3; j < i * 3 + 3; j++) p[j] += upper[i] * p[j + 3];
  }
  const tick = (f, h, piece, q, at, tension) => {
    was.set(p); let wet = false;
    for (let i = 1; i < n; i++) { const j = 3 * i, last = i === n - 1; if (last && h) break; v[j + 1] -= G * STEP; const deep = high[i] - p[j + 1]; // where it runs: along the line
      const e = j - 3, g = last ? j : j + 3; let x = p[g] - p[e], y = p[g + 1] - p[e + 1], z = p[g + 2] - p[e + 2]; const l = len(x, y, z) || 1; x /= l; y /= l; z /= l;
      if (last) { const w = len(v[j], v[j + 1], v[j + 2]), k = 1 / (1 + K.airHandle * w * STEP); v[j] *= k; v[j + 1] *= k; v[j + 2] *= k; if (deep > 0) { wet = true; const rx = v[j] - flow[2 * i], rz = v[j + 2] - flow[2 * i + 1], r2 = rx * rx + rz * rz, r = Math.sqrt(r2), d = Math.min(deep, 0.12), up = K.skim * r2 * d + 2 * G * clamp(d / 0.05, 0, 1); if (v[j + 1] < 0) v[j + 1] *= 1 - (1 - K.bounce) * Math.min(1, 30 * STEP); else v[j + 1] /= 1 + 5 * STEP; v[j + 1] += up * STEP; const m = 1 / (1 + (K.drags * K.skim * r * d + 1.5) * STEP); v[j] = flow[2 * i] + rx * m; v[j + 2] = flow[2 * i + 1] + rz * m; } }
      else { const k0 = deep > -0.005 ? K.wet : K.air, k1 = deep > -0.005 ? K.along : 0.004, wx = deep > -0.005 ? flow[2 * i] : 0, wz = deep > -0.005 ? flow[2 * i + 1] : 0, rx = v[j] - wx, ry = v[j + 1], rz = v[j + 2] - wz, al = rx * x + ry * y + rz * z, cx = rx - al * x, cy = ry - al * y, cz = rz - al * z, ac = len(cx, cy, cz), m0 = 1 / (1 + k0 * ac * STEP), m1 = 1 / (1 + k1 * Math.abs(al) * STEP); v[j] = wx + al * m1 * x + cx * m0; v[j + 1] = al * m1 * y + cy * m0; v[j + 2] = wz + al * m1 * z + cz * m0; if (deep > 0) v[j + 1] += (Math.min(deep, 0.1) * 160 - v[j + 1] * 12) * STEP; } }
    if (wet && !wets) { hits++; const r = Math.hypot(v[end], v[end + 2]); spin += (hits % 2 ? 1 : -1) * Math.min(7, r * 0.45); } wets = wet ? 0.05 : Math.max(0, wets - STEP); // where it strikes, one end first, it is thrown round
    spin += (-Math.sin(roll) * (wet ? 160 : 12) - spin * (wet ? 14 : 1.2)) * STEP; roll += spin * STEP; if (h) roll = spin = 0;
    for (let j = 3; j < L; j++) p[j] += v[j] * STEP; for (let k = 0; k < 3; k++) { p[k] = a0[k] + (a1[k] - a0[k]) * f; if (h) p[end + k] = b0[k] + (b1[k] - b0[k]) * f; }
    if (h && tension > 0) tensionStep(tension);
    // as long as it is and no longer. The handle weighs as much as thirty pieces of the rope: so it is the rope that gives way
    // Slack it runs in bows and never folds in a sharp corner: two pieces that follow each other keep their far ends apart
    const wr = 1 / (K.rope * piece), wh = h ? 0 : 1 / K.handle; for (let r = 0; r < LOOPS; r++) { for (let i = 2; i < n - 1; i++) { const j = 3 * i, e = j - 6, x = p[j] - p[e], y = p[j + 1] - p[e + 1], z = p[j + 2] - p[e + 2], l = len(x, y, z), least = K.bow * piece; if (l >= least || l < 1e-6) continue; const first = i === 2, c = (least - l) / l * (first ? 1 : 0.5); if (!first) { p[e] -= x * c; p[e + 1] -= y * c; p[e + 2] -= z * c; } p[j] += x * c; p[j + 1] += y * c; p[j + 2] += z * c; }
      for (let m = 1; m < n; m++) { const i = r % 2 ? n - m : m, j = 3 * i, e = j - 3, A = i === 1 ? 0 : wr, B = i === n - 1 ? wh : wr, want = i === n - 1 ? K.bridle : piece; const x = p[j] - p[e], y = p[j + 1] - p[e + 1], z = p[j + 2] - p[e + 2], l = len(x, y, z); if (l <= want || !(A + B)) continue; const c = (l - want) / l / (A + B); p[e] += x * c * A; p[e + 1] += y * c * A; p[e + 2] += z * c * A; p[j] -= x * c * B; p[j + 1] -= y * c * B; p[j + 2] -= z * c * B; } }
    if (q && at) for (let i = 1; i < n; i++) { const j = 3 * i; turned(q, p[j] - at[0], p[j + 1] - at[1], p[j + 2] - at[2], -1, o); if (o[0] < -1.0 && o[0] > -3.55 && Math.abs(o[2]) < 0.56 && o[1] > -0.4) { const low = o[0] > -1.7 ? 0.42 : 0.2; if (o[1] < low) { turned(q, 0, low - o[1], 0, 1, u); for (let k = 0; k < 3; k++) { p[j + k] += u[k]; was[j + k] += u[k]; } /* lifted, not thrown: it takes no speed from it */ } } } // over the sled, not through it
    for (let j = 3; j < L; j++) { v[j] = clamp((p[j] - was[j]) / STEP, -60, 60); }
  };
  return C;
}
