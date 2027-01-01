// Water on a board's bottom: planing lift, crossflow, added mass and slam, buoyancy, friction, rails, fins, and wave drag at displacement speed.
// Everything is a force on a rigid body in body axes (x nose, y deck, z right), found from the velocity relative to the water. docs/RIDE.md gives the laws.
import { AIR, RHO, G, clamp, smooth, set } from './math.js';
export const STATIONS = 8, LANES = 3, GRID = 5; // patches along and across; water is sampled at GRID places along each rail
const END = 1.15; // force coefficient of a blunt end square to the flow, as of a flat plate
// A board that runs leaves a hollow behind: no water comes back over its deck, and its bottom feels the whole depth it runs at instead of its own thickness of water (docs/RIDE.md, "The dry deck"). From when to when, as speed over sqrt(g depth): dry at 2.5, as reported for the flat stern of a ship; from 1.5 on [A]. Only with the nose out of the water, for else it runs over the nose onto the deck.
export const PRESSED = 0.05; // rad [A]: and only where the bottom presses into the water, in full from this angle on. Where it draws away from it, as half a board does that is laid over and swings round, the water does not follow at full depth. Without this the hollow pushed him along in slow steady turns: energy from nothing
export const DRY = [1.5, 2.5], dryDeck = (U, d) => d <= 0 ? 1 : smooth(DRY[0], DRY[1], U / Math.sqrt(G * d));
// The rail that bites: from a certain roll on the water clings to the thick edge that is down and sucks it to its own side, into the turn. From a tank: flat plates with edges 0.09 and 0.18 of the beam thick, Savitsky, Prowse and Lueders 1958, NACA TN 4187, Table II (trim 6 and 12 degrees) and Figure 26. All in degrees, y: yaw toward the low side.
//   it begins at a roll of trim - 2 (4 and 10 in the figure), 1.5 more for every degree of yaw away from that side; it ends where the flow meets the edge and presses on it, at a yaw of 0.53 trim - 1.2 (2 and 5.2 at 15 degrees of roll, further in at less)
//   PULL: share of the planing lift, least squares over all 46 rows with up to 7 degrees of yaw; about .01 uncertain. Single rows run from -.03 to .12, and the authors found no law in them
//   [A]: that it goes on past 15 degrees of roll, where they stopped; that a round rail pulls like a square one (it should hold the water longer: rather too little than too much); over how many degrees it comes and goes (they saw it come at once); that it pulls at the middle of what is wet
export const PULL = 0.039, bites = (roll, yaw, trim) => { const d = 180 / Math.PI, r = roll * d, y = yaw * d, t = trim * d, from = t - 2 + 1.5 * Math.max(0, -y); return smooth(from - 2, from + 2, r) * (1 - smooth(-1.5, 1.5, y - (0.53 * t - 1.2) - 0.5 * Math.max(0, 15 - r))); };
export const SUNK = [0.3, 0.6]; // of the load carried by floating: up to the first a board that planes leaves its waves behind, from the second on it is under water, where there are none to leave: a blunt body
const TUCK = 0.06; // m: rounded rails, narrower by this much below than on top
// skinned: friction coefficient of a smooth plate with a turbulent boundary layer, by the ITTC 1957 line: less the faster and the longer it is; l: half the board, about what is wet of it when it planes. A rough or waxed bottom and rough water only add to it. Never from what was wet a moment ago: the reflexes are worked out from small steps of these forces, and a hull that remembers spoils them.
const CROSS = 1.15, NU = 1.19e-6 /* m2/s, sea water of 15 degrees */, skinned = (U, l) => 0.075 / (Math.log10(1e5 + U * l / NU) - 2) ** 2, FIN = { area: 0.0220, slope: 2.29, peak: 0.76, cd0: 0.015, k: 0.39, depth: 0.09 };
export const beamAt = (b, s) => { const x = clamp(s / b.length, 0, 1); return b.beam * (x < 0.5 ? 1 - (1 - b.tailWide) * Math.pow((0.5 - x) / 0.5, 2.2) : Math.pow(Math.max(0, 1 - Math.pow((x - 0.5) / 0.5, 2.4)), b.tip ?? 0.75)); };
export const rockerAt = (b, s) => { const x = clamp(s / b.length, 0, 1); return x < b.low ? b.tail * ((b.low - x) / b.low) ** 2 : b.nose * ((x - b.low) / (1 - b.low)) ** (b.lift ?? 2.4); };
// How much of its lift a fin keeps: the water cannot pull on its far side by more than the air above presses on it, about 1e5 N/m2; near that it tears off in bubbles. So the limit sits on the lift, and a fin that runs straight feels nothing of it, however fast [A: one atmosphere for the whole lift, and how softly it comes]
const ATMOSPHERE = 1e5, torn = lift => (1 + (lift / ATMOSPHERE) ** 4) ** -0.25;
export const finForce = beta => { // lift and drag coefficients of the fin set at leeway beta >= 0
  const s = Math.sin(beta), c = Math.cos(beta), cl = Math.min(FIN.slope * beta, FIN.peak), cd = FIN.cd0 + FIN.k * cl * cl, f = smooth(0.35, 0.52, beta), n = 1.38 * s; return [cl + (n * c - cl) * f, cd + (n * s + FIN.cd0 - cd) * f];
};
export class Hull {
  // at: position of the board's origin (middle of its length, lowest point of the bottom) in the body's axes. planing: attached lift counts (surfboards); foil boards push through the water instead.
  constructor(board, at, { planing = true, fins = true } = {}) {
    this.b = board; this.at = at; this.planing = planing; this.fins = fins; const L = board.length, n = STATIONS, dx = this.dx = L / n; this.n = n * LANES; this.X = []; this.Y = []; this.Z = []; this.A = []; this.T = []; this.NX = []; this.NY = []; this.dz = []; this.B = [];
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * dx, w = beamAt(board, s) - (planing ? board.tuck ?? TUCK : 0), e = 0.02, sl = (rockerAt(board, s + e) - rockerAt(board, s - e)) / (2 * e), l = Math.sqrt(1 + sl * sl);
      for (let j = 0; j < LANES; j++) { this.X.push(at[0] + s - L / 2); this.Y.push(at[1] + rockerAt(board, s)); this.Z.push(at[2] + (j - 1) * w / LANES); this.dz.push(w / LANES); this.B.push(w); this.A.push(dx * w / LANES); this.NX.push(-sl / l); this.NY.push(1 / l); this.T.push(board.thick * (1 - 0.55 * Math.abs(2 * s / L - 1) ** 2)); } }
    this.area = this.A.reduce((a, b) => a + b, 0); this.volume = this.A.reduce((v, a, i) => v + a * this.T[i], 0);
    this.wet = new Float64Array(this.n); this.last = new Float64Array(this.n); this.back = new Float64Array(this.n); this.met = new Float64Array(this.n); this.vn = new Float64Array(this.n); this.dep = new Float64Array(this.n); this.low = new Float64Array(this.n); this.bot = new Float64Array(this.n); this.top = new Float64Array(this.n); this.over = new Uint8Array(this.n); // depth of the bottom and of the side that is lower, how far bottom and deck are in the water 0..1, overturned
    this.half = board.beam / 2 * 0.8; this.finArea = board.fin ?? FIN.area; /* m2, all of them together */ this.fx = at[0] - L / 2 + 0.24; this.fy = at[1] + rockerAt(board, 0.24) - FIN.depth; this.S = [0, 0, 0, 0, 0, 0]; this.reset();
  }
  reset() { this.waveDrag?.force.fill(0); this.last.fill(-1); this.nose = this.runs = null; this.hollow = this.bow = this.bite = 0; this.dries = false; this.lift = 0; this.wetted = 0; this.float = 0; this.finLoad = 0; }
  clear() { this.waveDrag?.force.fill(0); this.runs = this.nose = null; this.last.fill(0); this.wet.fill(0); this.lift = this.wetted = this.float = this.finLoad = 0; }
  // k: the body (forces go to k.push and k.press). water: plane of the water per grid place and rail, see Core.blend(). load: the weight used to scale wave drag.
  apply(k, dt, load) {
    const { b, n, X, Y, Z, A, T, NX, NY, B, wet, last, vn, dep, low, bot, top, over, S } = this, L = b.length, x0 = this.at[0] - L / 2, V = k.vb, W = k.wb, u = [0, 0, 0]; let any = 0, deep = 0, lift = 0, flo = 0, cx = 0, ut = 0, hx = 0, hd = 0, give = 0; const { back, met } = this; back.fill(0);
    this.hollow = this.bite = 0; this.dries = this.planing && !b.wave && !b.drag && !b.round; /* surfboards: the drag of floating foil boards and bodies was matched to sources without it */ if (this.dries) { const e = L - 0.02; k.plane(GRID - 1, 0.5, S); this.nose = S[0] * (x0 + e) + S[1] * (this.at[1] + rockerAt(b, e)) + S[2] * this.at[2] + T[0] - S[3]; this.bow = 1 - smooth(-0.03, 0.03, -this.nose); } else this.nose = null; // nose: how high the deck at the tip stands over the water, m, below 0 under it; bow: 1 with it out of the water, 0 under it
    for (let i = 0; i < n; i++) {
      k.plane(clamp((X[i] - x0) / L, 0, 1) * (GRID - 1), clamp((Z[i] - this.at[2]) / (2 * this.half) + 0.5, 0, 1), S); // S: normal in body axes, offset, and the index weights kept in k.pu
      const pu = k.pu, d = S[3] - (S[0] * X[i] + S[1] * Y[i] + S[2] * Z[i]), e = 0.5 * (Math.abs(S[0] * NY[i] - S[1] * NX[i]) * this.dx + Math.abs(S[2]) * this.dz[i]) + 0.004, lo = S[1] >= 0 ? d : d - S[1] * T[i], c = clamp(0.5 + lo / (2 * e), 0, 1), o = clamp(-S[1], 0, 1); dep[i] = d; low[i] = lo; wet[i] = c; over[i] = S[1] < 0 ? 1 : 0; // o: how far it is overturned. Then the deck is the wet side: judged by its bottom a board floated with all its thickness under and slid on without drag
      u[0] = V[0] + W[1] * Z[i] - W[2] * Y[i] - pu[0]; u[1] = V[1] + W[2] * X[i] - W[0] * Z[i] - pu[1]; u[2] = V[2] + W[0] * Y[i] - W[1] * X[i] - pu[2]; const v = u[0] * NX[i] + u[1] * NY[i]; vn[i] = v;
      const dry = this.dries ? dryDeck(Math.hypot(V[0] - pu[0], V[2] - pu[2]), d) * (1 - o) * this.bow * smooth(0, PRESSED, -v / (Math.hypot(u[0], u[1], u[2]) + 1e-9)) : 0;
      const deck = top[i] = smooth(0, 0.08, d - T[i]) * (1 - o) * (1 - dry) + o, sole = bot[i] = o ? 1 - o * (1 - smooth(0, 0.08, d)) : 1;
      if (c > 0) {
        if (d > deep) deep = d; any += c * A[i]; const rho = RHO * (1 - pu[3]), t0 = u[0] - v * NX[i], t1 = u[1] - v * NY[i], sp = Math.sqrt(t0 * t0 + t1 * t1 + u[2] * u[2]), q = 0.5 * rho * A[i] * c;
        const drag = v < 0 ? sole : -deck, f = q * CROSS * v * v * drag, rad = 450 / 0.9 * A[i] * c / (1 + sp * sp / 4), m = rho * Math.PI / 8 * B[i] * A[i] * c * (this.planing ? 1 : 0.6), was = last[i] < 0 ? m : Math.min(last[i], m); if (this.planing && v < 0 && last[i] > m) { back[i] = (m - last[i]) * v / dt; met[i] = -rho * Math.PI / 8 * B[i] * A[i] / this.dx * v * sp; } // see at the lift
        // d(n·u)/dt from rotation at fixed spin. The point's centripetal acceleration
        // cancels (W×r)·(W×n), leaving only the centre velocity relative to local water.
        const swing = -m * ((V[0] - pu[0]) * -W[2] * NY[i] + (V[1] - pu[1]) * W[2] * NX[i] + (V[2] - pu[2]) * (W[0] * NY[i] - W[1] * NX[i])); k.press(X[i], Y[i], Z[i], NX[i], NY[i], 0, f - rad * v + swing, 2 * q * CROSS * Math.abs(v * drag) + rad, m, was, v, pu[4] * NX[i] + pu[5] * NY[i]); lift += f - rad * v; last[i] = m;
        const s = -q * (b.skin ?? skinned(sp, L / 2)) * (sole + deck) * sp; k.push(X[i], Y[i], Z[i], s * t0, s * t1, s * u[2]);
        const clip = z => z <= 0 ? 0 : z < T[i] ? z * z / 2 : T[i] * z - T[i] * T[i] / 2, sy = Math.max(0.15, Math.abs(S[1])), tall = (clip((lo + e) / sy) - clip((lo - e) / sy)) / (2 * e / sy), fb = rho * k.geff * A[i] * tall * (1 - dry); /* tall: sunk part of the board's thickness, counted from the side that is lower; it pushes at its middle */ k.push(X[i], Y[i] + (S[1] >= 0 ? tall / 2 : T[i] - tall / 2), Z[i], fb * S[0], fb * S[1], fb * S[2]); flo += fb; cx += fb * X[i]; if (dry > 0 && d > 0) { const f = rho * k.geff * A[i] * c * d * dry * smooth(0, b.beam, X[i] - x0); /* at the edge of the tail the pressure is that of the air: a strip of half the beam carries nothing, which is what Savitsky's formula leaves of the full depth at 2 and at 4 beams of wetted length */ k.push(X[i], Y[i], Z[i], f * NX[i], f * NY[i], 0); this.hollow += f; hx += f * X[i]; hd -= f * (NX[i] - S[0]); } ut += c * A[i];
      } else { if (this.planing && v < 0 && last[i] > 0) { back[i] = -last[i] * v / dt; met[i] = -RHO * Math.PI / 8 * B[i] * A[i] / this.dx * v * Math.hypot(u[0], u[1], u[2]); } last[i] = 0; }
    }
    this.runs = this.dries && deep > 0.02 ? Math.hypot(V[0] - k.pu[0], V[2] - k.pu[2]) / Math.sqrt(G * deep) : null; /* for the instruments: the speed over sqrt(g depth) at the deepest place; from DRY[1] down the water closes over the board, at DRY[0] it is closed */ this.wetted = any / this.area; this.float = flo; this.finLoad = 0; if (any <= 0) { this.lift = 0; return; }
    for (let j = 0; j < LANES; j++) { // rails: water pushed aside by the sunk edge; and the attached planing lift, one lane at a time
      let l = 0, area = 0, mx = 0, dk = 0, sole = 0; for (let i = 0; i < STATIONS; i++) { const p = i * LANES + j, c = wet[p]; l += c * this.dx; area += c * A[p]; mx += c * this.dx * X[p]; dk = Math.max(dk, top[p]); sole = Math.max(sole, bot[p]); }
      if (!this.planing || l < 0.005) continue; mx /= l; const lo = mx - l / 2, beam = area * LANES / l, As = beam / l, C = 0.5 * Math.PI * As / (1 + As);
      const at = x => { const s = x - x0, e = 0.02, sl = (rockerAt(b, s + e) - rockerAt(b, s - e)) / (2 * e), h = Math.sqrt(1 + sl * sl), z = (j - 1) * (beamAt(b, s) - (b.tuck ?? TUCK)) / LANES + this.at[2], y = this.at[1] + rockerAt(b, s); k.plane(clamp(s / L, 0, 1) * (GRID - 1), clamp((z - this.at[2]) / (2 * this.half) + 0.5, 0, 1), S); const pu = k.pu, a = V[0] + W[1] * z - W[2] * y - pu[0], c = V[1] + W[2] * x - W[0] * z - pu[1], w = V[2] + W[0] * y - W[1] * x - pu[2]; return { x, y, z, nx: -sl / h, ny: 1 / h, v: (-a * sl + c) / h, U: Math.sqrt(a * a + c * c + w * w), rho: RHO * (1 - pu[3]) }; };
      // Thin-aerofoil split: the angle at mid length loads the front (7/8 of the wetted length); the bend of the rocker, angle at 1/4 less angle at 1/2, unloads the middle. Together the lift reads the angle at 1/4 from the tail.
      const front = at(lo + 0.875 * l), mid = at(lo + 0.5 * l), rear = at(lo + 0.25 * l), K = 0.5 * mid.rho * area * C * mid.U, both = dk > 0 ? -dk : 0, ang = v => v < 0 ? -v * sole : v * both, f1 = K * ang(mid.v), sum = K * ang(rear.v), f2 = f1 >= 0 ? clamp(sum - f1, -f1, f1) : clamp(sum - f1, f1, -f1);
      k.press(front.x, front.y, front.z, front.nx, front.ny, 0, f1, f1 ? K : 0, 0, 0, front.v, 0); k.push(mid.x, mid.y, mid.z, f2 * mid.nx, f2 * mid.ny, 0); lift += f1 + f2;
      // This lift is the push of the water that comes under the front edge of the wet part while the board runs over it. Where that edge runs forward as well more comes: that is the blow above. Where it runs back less comes, and the push falls by as much, at the most by all that its front edge meets when it stands still under the board (met, N): then no new water is met, and water that is left behind does not pull (Tveitnes 2001). Without this every bump pushed the board up and gave nothing back: 1 cm of chop carried .1 of his weight.
      let owed = 0, most = 0; for (let p = j; p < n; p += LANES) if (back[p]) { const fore = p + LANES < n ? wet[p + LANES] : 0, aft = p >= LANES ? wet[p - LANES] : 0; if (fore > 0) back[p] *= aft / (aft + fore); owed += back[p]; most += back[p] * met[p]; } // only a front edge of a wet part meets new water: where it is dry ahead and wet behind in full, where it dries at the tail or behind a wet place nothing, in the middle of a hollow half
      if (owed > 0) { const part = Math.min(1, most / owed / owed); for (let p = j; p < n; p += LANES) { back[p] *= part; give += back[p]; } }
    }
    if (give > 0) { const part = Math.min(1, Math.max(0, k.F[1] + k.J[1] / dt) / give); for (let p = 0; p < n; p++) if (back[p]) k.push(X[p], Y[p], Z[p], -part * back[p] * NX[p], -part * back[p] * NY[p], 0); } // and never more than the water pushes in all: a bottom that is open to the air at its tail and rails is not sucked down by water it does not meet
    for (let i = 0; i < STATIONS; i++) for (let r = 0; r < LANES; r += 2) { const p = i * LANES + r, h = clamp(low[p], 0, T[p]); if (h <= 0) continue; const y = Y[p] + (over[p] ? T[p] - h / 2 : h / 2), z = Z[p]; k.plane(clamp((X[p] - x0) / L, 0, 1) * (GRID - 1), r / 2, S); const w = V[2] + W[0] * y - W[1] * X[p] - k.pu[2]; if (r === 0 ? w < 0 : w > 0) { const g = 0.5 * RHO * this.dx * h * Math.abs(w); k.press(X[p], y, z, 0, 0, 1, -g * w, 2 * g, 0, 0, w, 0); } }
    // Water that overtakes the board from behind stops at its tail: the pressure of the flow on what is sunk of the end.
    for (let j = 0; j < LANES; j++) { const h = clamp(low[j], 0, T[j]); if (h <= 0) continue; const x = x0, y = Y[j] + (over[j] ? T[j] - h / 2 : h / 2), z = Z[j]; k.plane(0, clamp((z - this.at[2]) / (2 * this.half) + 0.5, 0, 1), S); const w = k.pu[0] - V[0] - W[1] * z + W[2] * y; if (w > 0) k.push(x, y, z, 0.5 * RHO * (1 - k.pu[3]) * END * this.dz[j] * h * w * w, 0, 0); }
    // A sharp edge without fins holds the board like a long shallow keel (slender body, the surface as a mirror): pi/2 rho h^2 U w for the edge that is sunk by h, at the middle of what is sunk.
    if (b.tuck && !b.round && !this.fins) for (let r = 0; r < LANES; r += 2) { let hm = 0, s0 = 0, l = 0; for (let i = 0; i < STATIONS; i++) { const p = i * LANES + r, h = clamp(dep[p], 0, T[p]); if (h > 0) { l += this.dx; s0 += h * X[p]; hm += h; } } if (l <= 0) continue; const x = s0 / hm, h = hm * this.dx / l, z = Z[r]; k.plane(clamp((x - x0) / L, 0, 1) * (GRID - 1), r / 2, S); const U = Math.abs(V[0] - k.pu[0]), w = V[2] + W[0] * this.at[1] - W[1] * x - k.pu[2]; if (r === 0 ? w < 0 : w > 0) { const c = Math.PI / 2 * RHO * h * h * U; k.press(x, this.at[1] + h / 2, z, 0, 0, 1, -c * w, c, 0, 0, w, 0); } }
    this.lift = lift;
    if (this.dries && lift > 0) { k.plane((GRID - 1) / 2, 0.5, S); const side = S[2] < 0 ? 1 : -1, r = side > 0 ? 2 : 0; let m = 0, l = 0; for (let i = 0; i < STATIONS; i++) { const p = i * LANES + r; m += wet[p] * X[p]; l += wet[p]; } if (l > 0) { const x = m / l; k.plane(clamp((x - x0) / L, 0, 1) * (GRID - 1), r / 2, S); const y = this.at[1] + b.thick / 2, z = this.at[2] + side * b.beam / 2, a = V[0] + W[1] * z - W[2] * y - k.pu[0], w = side * (V[2] + W[0] * y - W[1] * x - k.pu[2]); if (a > 0.5) { this.bite = side * PULL * lift * bites(Math.asin(clamp(-side * S[2], 0, 1)), Math.atan2(w, a), Math.asin(clamp(S[0], 0, 1))) * smooth(0, 0.3, S[1]); k.push(x, y, z, 0, 0, this.bite); } } }
    if (this.fins) this.fin(k, S);
    // Drag of a board that still floats: b.wave = [N, m/s] scales a hump at the hull's own wave speed (foil boards); other boards use 30 v^2, under the 35 v^2 reported for a prone surfer, up to the last hump of wave drag (half of sqrt(g L), about 2 m/s) and less and less beyond it: a board that planes leaves its waves behind. A blunt body with a drag of its own keeps it at any speed, unless it planes too: then what fades it is its speed forward through the water, for foam that overtakes it from behind it does not leave behind.
    const still = flo + this.hollow, share = Math.min(1.3, still / load); if (share > 0.01) {
      // Instantaneous resistance acts near the centre of displacement.
      // Use that point's velocity relative to its local water. In pitch the
      // stern can be moving down even as the board origin is moving up.
      const x = (cx + hx) / still, y = this.at[1] + 0.02, z = this.at[2];
      k.plane(clamp((x - x0) / L, 0, 1) * (GRID - 1), 0.5, S);
      const a = V[0] + W[1] * z - W[2] * y - k.pu[0];
      const c = V[1] + W[2] * x - W[0] * z - k.pu[1];
      const w = V[2] + W[0] * y - W[1] * x - k.pu[2];
      const U = Math.sqrt(a * a + c * c + w * w) + 1e-9;
      let R;
      if (b.wave) { const s = U / b.wave[1], f = s < 1 ? (2 * s * s / (1 + s ** 4)) ** 2 : (2 * s / (1 + s * s)) ** b.wave[2]; R = b.wave[0] * share * share * f; } else if (b.planes) { const under = clamp((share - SUNK[0]) / (SUNK[1] - SUNK[0]), 0, 1); R = b.drag * U * U * share * share * (under + (1 - under) / (1 + (Math.max(0, a) ** 2 / (0.25 * G * L)) ** 2)); } else R = (b.drag ?? 30) * U * U * share * share / (b.drag && !b.planes ? 1 : 1 + (U * U / (0.25 * G * L)) ** 2);
      R = Math.max(0, R - Math.max(0, hd)); /* the hollow makes waves too, and that part of their drag is already in the pressure on the slanting bottom */ const g = -Math.min(R / U, 60 / dt * 0.2); k.push(x, y, z, g * a, g * c, g * w);
      if (this.waveDrag) {
        set(this.waveDrag.at, x, y, z);
        set(this.waveDrag.force, g * a, g * c, g * w);
      }
    } else this.waveDrag?.force.fill(0);
  }
  // Air on a board that nobody holds, on every piece that is out of the water: a flat plate, across it 2 sin of the angle of the flow until it stalls at 1.2 [A: thin plates, Hoerner]. w: the wind, body axes. A board weighs a few kilos and has 0.6 m2: thrown up at 27 m/s without this it flew 40 m high. Under a rider it is left out, his own drag is measured with his board.
  wind(k, w) {
    const { n, X, Y, Z, A, NX, NY, wet } = this, V = k.vb, W = k.wb; for (let i = 0; i < n; i++) {
      const dry = 1 - wet[i]; if (dry <= 0) continue; const a = V[0] + W[1] * Z[i] - W[2] * Y[i] - w[0], b = V[1] + W[2] * X[i] - W[0] * Z[i] - w[1], c = V[2] + W[0] * Y[i] - W[1] * X[i] - w[2], v = a * NX[i] + b * NY[i], sp = Math.sqrt(a * a + b * b + c * c), f = -0.5 * AIR * A[i] * dry * sp * Math.sign(v) * Math.min(2 * Math.abs(v), 1.2 * sp);
      k.push(X[i], Y[i], Z[i], f * NX[i], f * NY[i], 0);
    }
  }
  fin(k, S) {
    const V = k.vb, W = k.wb, x = this.fx, y = this.fy, L = this.b.length; k.plane(clamp((x - this.at[0]) / L + 0.5, 0, 1) * (GRID - 1), 0.5, S); const d = S[3] - (S[0] * x + S[1] * y), wet = clamp(0.5 + d / (2 * FIN.depth), 0, 1); if (wet <= 0) return;
    const pu = k.pu, a = V[0] + 0 - W[2] * y - pu[0], w = V[2] + W[0] * y - W[1] * x - pu[2], U = Math.sqrt(a * a + w * w) + 1e-9, beta = Math.atan2(Math.abs(w), Math.abs(a)), [cl, cd] = finForce(beta), q = 0.5 * RHO * (1 - pu[3]) * U * U * this.finArea * wet, most = torn(q * cl / (this.finArea * wet));
    const Lf = -Math.sign(w) * q * cl * most, lz = Math.abs(a) / U; // lift stands square to the flow, toward the side the fin is pushed from
    k.push(x, y, 0, q * cl * most * Math.abs(w) / U * Math.sign(a) - q * cd * a / U, 0, 0); k.press(x, y, 0, 0, 0, 1, Lf * lz - q * cd * w / U, q * most / U * FIN.slope, 0, 0, w, 0); this.finLoad = Lf;
  }
}
