// NOT THE REAL PHYSICS. A stand-in ride so that the touch controls can be tried and tested before src/ride/ exists. Same interface as createRide().
// Honest parts: the balance law (balance.js), the foil's lift, drag and tilted flow, leg work that is metered, wind force that grows with its square.
// Made up: a surfboard turns half as hard again as its bank alone would give; a foil trims itself to follow the slope of the water; the deck is a damped spring, leeway is half of the wing's side force and costs nothing, water currents along the surface are ignored,
// all of the work in a quick leg stroke comes back as thrust (a real foil gives less, and only with the right pitch),
// the wing has no angle of its own (the sheet number is its angle of attack), nothing jumps, paddles or swims, and a fall is only a balance lost.
// World axes are the engine's: x shoreward, y up, z to the right facing shore. Heading 0 is +x and grows to starboard.
import { G0, Axis } from './balance.js'; import { gainOf } from './assist.js'; import { clamp, mix, wrap, neutral, type Intent } from './intent.js';
import type { Air, Board, Sea, Start, Water } from './tasks.js';
import type { Pose, Ride } from './run.js';
// The numbers of a board. From hump on, and steady: only with a foil; tilt, hull: only without; sail: only with a wing
interface Gear { mass: number; k: number; c: number; I: number; kp: number; cp: number; Ip: number; bank: number; quick: number; calm: number; most: number; whip: number; steady?: boolean; tilt?: number; hull?: number; hump?: number; area?: number; aspect?: number; mast?: number; cruise?: number; par?: number; sail?: number }
// U: speed; ...V: the speed of the angle before it; h, hv: length of the legs and its speed; up: acceleration of the feet; pull: the wing's force, N; ySurf, slopeV: the water's height under him and how fast it changes
interface State extends Record<'x' | 'z' | 'y' | 'U' | 'heading' | 'bank' | 'bankV' | 'pitch' | 'pitchV' | 'vy' | 'h' | 'hv' | 'up' | 'ax' | 'reserve' | 'sheet' | 'twist' | 'look' | 'turn' | 'trim' | 'out' | 'foilDepth' | 'load' | 'lift' | 'hand' | 'work' | 'fluid' | 'wingAngle' | 't0' | 'ySurf' | 'crouchV' | 'tilt' | 'swing' | 'auto' | 'leanTo' | 'busy', number> { pull: number[]; mode: string; reason: string; slopeV: number | null }
interface Info { standin: true; speed: number; waterSpeed: number; liftShare: number; foilDepth: number; ventilated: boolean; legReserve: number; loads: { legs: number; hands: number }; margin: number; reason: string; work: number; height: number }
export interface StandIn extends Ride { kind: Board; info: Info; state: State; axes: { side: Axis; fore: Axis }; reset(s?: Omit<Start, 'y'> & { y?: number | null }): StandIn; step(t: number, dt: number, intent: Intent): StandIn; pose(out?: Partial<Pose>): Partial<Pose> }
export const STANDIN = true, STEP = 1 / 240, RIDER = 75, HIGH = 1, LOW = 0.65, UM = { side: 0.12, fore: 0.35 };
const FLAT: Water = { y: 0, nx: 0, ny: 1, nz: 0, u: 0, v: 0, w: 0 }, STILL: Air = (x, y, z, t, out = [0, 0, 0]) => { out[0] = out[1] = out[2] = 0; return out; };
const smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const GEAR: Record<Board, Gear> = {
  surf: { mass: 4, k: 105, c: 80, I: 5, kp: 2600, cp: 300, Ip: 9, bank: 0.62, quick: 1, calm: 0.3, most: 0.18, whip: 2, tilt: 1, hull: 1.25 },
  surffoil: { mass: 9, k: 0, c: 90, I: 5, kp: 1500, cp: 260, Ip: 7, bank: 0.6, steady: true, quick: 1, calm: 0.3, most: 0.16, whip: 2, hump: 80, area: 0.155, aspect: 7.5, mast: 0.75, cruise: 6.4, par: 0.0024 },
  wing: { mass: 14, k: 0, c: 90, I: 6, kp: 1700, cp: 300, Ip: 9, bank: 0.6, steady: true, quick: 1, calm: 0.2, most: 0.18, whip: 2, hump: 105, area: 0.13, aspect: 8.5, mast: 0.8, cruise: 7, par: 0.0024, sail: 5 }
};
const RHO = 1025, AIR = 1.2, HAND = 350;

export function createRide({ kind = 'surf', gear = {}, ocean = null, air = null, stance = 1 }: { kind?: Board; gear?: unknown; ocean?: Sea | null; air?: Air | null; stance?: number } = {}): StandIn {
  if (!GEAR[kind]) throw new RangeError('unknown ride ' + kind);
  const g = { ...GEAR[kind], ...(typeof gear === 'object' ? gear : {}) } as Required<Gear>, foil = kind !== 'surf', M = RIDER + g.mass, slope = foil ? 2 * Math.PI * g.aspect / (2 + Math.sqrt(g.aspect ** 2 + 4)) : 0;
  const side = new Axis(UM.side), fore = new Axis(UM.fore), S = {} as State, wind = new Float64Array(3), held = neutral(), info = { standin: true } as Info;
  const surface = (x: number, y: number, z: number, t: number) => ocean ? ocean.contact(x, y, z, t).surface : FLAT;
  const cruiseAlpha = foil ? M * G0 / (0.5 * RHO * g.cruise ** 2 * g.area * slope) : 0;
  function reset({ x = 0, y = null, z = 0, heading = 0, speed = 6, start = 'ride' }: Omit<Start, 'y'> & { y?: number | null } = {}): StandIn {
    const s = surface(x, y ?? 50, z, 0); Object.assign(S, { x, z, y: s.y, U: speed, heading, bank: 0, bankV: 0, pitch: 0, pitchV: 0, vy: foil ? s.v ?? 0 : 0, h: HIGH - 0.35 * (HIGH - LOW), hv: 0, up: 0, ax: 0, reserve: 1, sheet: 0.15, pull: [0, 0, 0], twist: 0, look: 0, turn: 0, trim: 0, mode: 'stand', reason: '', out: 0, foilDepth: 0, load: 1, lift: 0, hand: 0, work: 0, fluid: 0, wingAngle: 0, t0: 0, ySurf: s.y, slopeV: null, crouchV: 0, tilt: 0, swing: 0, auto: 0.5, leanTo: 0, busy: 0 });
    const grade = -(s.nx * Math.cos(heading) + s.nz * Math.sin(heading)) / s.ny; // begin in balance: the deck lies on the water or meets the rising water squarely
    if (foil) { const flying = start !== 'water'; S.y = s.y + (flying ? 0.42 * g.mast : -0.08); S.pitch = Math.atan(grade); S.lift = flying ? M * G0 : 0; S.vy = (s.v ?? 0) + grade * speed; } else { S.pitch = Math.atan(grade); S.slopeV = (s.v ?? 0) + grade * speed; }
    side.reset(); fore.reset(); tell(); return ride;
  }
  function fall(why: string) { S.mode = 'fallen'; S.reason = why; }
  function sub(t: number, dt: number, I: Intent) {
    const A = I.assist, cos = Math.cos(S.heading), sin = Math.sin(S.heading), s = surface(S.x, S.y + 0.1, S.z, t), ny = Math.max(0.2, s.ny), along = -(s.nx * cos + s.nz * sin) / ny, across = -(-s.nx * sin + s.nz * cos) / ny, rise = s.v ?? 0;
    // Legs: the length follows the crouch, no faster or harder than legs can.
    const tired = smooth(0, 0.12, S.reserve), want = mix(HIGH, LOW, I.crouch), wasH = S.h, wasV = S.hv; S.hv += clamp(196 * (want - S.h) - 28 * S.hv, -14, 16 * (0.35 + 0.65 * tired)) * dt; S.hv = clamp(S.hv, -2, 2 * tired + 0.25); S.h = clamp(S.h + S.hv * dt, LOW, HIGH); const legA = (S.hv - wasV) / dt;
    const U = Math.max(S.U, 0.01), clear = S.y - s.y; let drive = 0, sideways = 0, lifted = 0, up = 0, feetUp: number;
    // Wing: lift across the apparent wind on whichever side drives the board ahead, drag along it.
    if (kind === 'wing') {
      (air ?? STILL)(S.x, Math.max(S.y, s.y) + 2, S.z, t, wind); const ax = wind[0] - U * cos, az = wind[2] - U * sin, V = Math.hypot(ax, az) + 1e-6, q = 0.5 * AIR * V * V * g.sail;
      const most = clamp(0.42 * M * G0 * 0.6 / Math.max(q, 1), 0, 1) * 0.7; S.auto += (most - S.auto) * (1 - Math.exp(-dt / 0.25)); // the best trim spills gusts, a quarter of a second late
      const ask = mix(I.sheet, S.auto * smooth(0.02, 0.45, I.sheet), A.S), wasS = S.sheet; S.sheet += clamp(ask - S.sheet, -4 * dt, 4 * dt);
      const CL = Math.min(1, S.sheet / 0.7), CD = 0.05 + 0.145 * CL * CL + 0.35 * smooth(0.75, 1, S.sheet), ex = ax / V, ez = az / V; let lx = -ez, lz = ex; const f0 = lx * cos + lz * sin, sg = Math.tanh(5 * f0);
      const swing = I.wingYaw * 0.6; S.swing += (I.wingYaw - S.swing) * (1 - Math.exp(-dt / 0.08)); S.tilt += (I.wingTilt - S.tilt) * (1 - Math.exp(-dt / 0.08));
      let fx = q * (CL * lx * sg + CD * ex), fz = q * (CL * lz * sg + CD * ez); const c = Math.cos(swing), n = Math.sin(swing); [fx, fz] = [fx * c - fz * n, fx * n + fz * c];
      const F = Math.hypot(fx, fz), cap = F > HAND ? HAND / F : 1, flat = Math.cos(0.5 * S.tilt); fx *= cap * flat; fz *= cap * flat; up = F * cap * 0.45 * Math.max(0, S.tilt) * smooth(0, 60, F);
      const pump = clamp((S.sheet - wasS) / dt, 0, 2.5) * 22 * smooth(1.5, 5, V); // a stroke of the wing: hand work, metered with the legs
      drive = fx * cos + fz * sin + pump; sideways = -fx * sin + fz * cos; S.pull = [fx, up, fz]; S.hand = Math.hypot(F * cap, up); S.work += Math.max(0, pump * U * dt); S.wingAngle = Math.atan2(lz * sg, lx * sg) + swing; S.reserve -= pump * U * dt / 15000;
    }
    const N0 = RIDER * Math.max(0, G0 + S.up + legA) - 0.6 * up; // what the feet carry
    // Rolling and pitching the deck. A surfboard sits on the water; a foil only feels the feet.
    const N = clamp(N0, 0, 2.6 * RIDER * G0), onHull = foil ? smooth(0.06, -0.02, clear) : 1, tilt = Math.atan(across), nose = Math.atan(along), stiff = foil ? 260 * onHull : g.k * smooth(0, 5, U) + 40, damp = foil ? g.c * smooth(-1, 6, U) + 60 * onHull : g.c;
    S.bankV += dt * (N * side.push - stiff * (S.bank - (foil ? onHull : 1) * tilt)) / g.I; S.bankV /= 1 + dt * damp / g.I; S.bank += S.bankV * dt; if (Math.abs(S.bank) > 1.2) { S.bank = clamp(S.bank, -1.2, 1.2); S.bankV = 0; }
    // Speed
    const rel = S.bank - (foil ? onHull : 1) * tilt; let drag, vyWas = S.vy;
    if (foil) {
      const depth = g.mast - clear, wet = smooth(0, 0.14, depth), near = 1 - 0.45 * Math.exp(-((Math.max(0, depth) / 0.14) ** 0.7)), q = 0.5 * RHO * U * U, r2 = (U / g.cruise) ** 2, water = rise * smooth(-0.1, 0.05, depth), flow = clamp((S.vy - water) / Math.max(U, 0.5));
      S.pitchV += dt * (-N * fore.push - g.kp * r2 * (S.pitch - along - (rise - water) / Math.max(U, 2)) - 900 * onHull * (S.pitch - nose)) / g.Ip; S.pitchV /= 1 + dt * g.cp * (0.4 + U / g.cruise) / g.Ip; S.pitch += S.pitchV * dt;
      const alpha = clamp(cruiseAlpha + S.pitch - flow, -0.25, 0.4), stalled = smooth(0.21, 0.28, Math.abs(alpha)), CL = slope * alpha * wet * near * (1 - 0.55 * stalled), CD = 0.01 * wet + CL * CL / (Math.PI * g.aspect * 0.65) + 0.9 * Math.max(0, Math.abs(CL) - 0.85) ** 2 + 0.3 * stalled * wet;
      const target = q * g.area * CL; S.lift += (target - S.lift) * (1 - Math.exp(-dt / 0.02)); lifted = S.lift; const share = clamp(1 - lifted / (M * G0), 0, 1), sp = U / 2.7, F = sp <= 1 ? 2 * sp * sp / (1 + sp ** 4) : (2 * sp / (1 + sp * sp)) ** 1.5, carry = clear < 0 ? clamp(-clear * 6500 - 500 * (S.vy - rise), 0, 3 * M * G0) : 0;
      drag = q * (g.area * CD + g.par) + q * 0.014 * 0.12 * Math.max(0, depth) + carry * along + (clear < 0.02 ? g.hump * share * share * F + 3 * U : 0) + 0.5 * AIR * 0.45 * U * U * (kind === 'wing' ? 0.6 : 1);
      const stroke = N * S.hv * smooth(0.12, 0.4, S.hv) * clamp(1.6 * lifted / (M * G0), 0, 1); drag += lifted * flow - Math.min(stroke / Math.max(U, 2), 500); S.fluid = lifted; S.foilDepth = Math.max(0, depth); S.out = depth < 0.05 ? S.out + dt : 0;
      const acc = (lifted * Math.cos(S.bank) + carry + up) / M - G0 - legA * RIDER / M; S.vy += acc * dt; S.y += S.vy * dt; feetUp = acc;
    } else {
      S.pitchV += dt * (-N * fore.push - g.kp * (S.pitch - nose)) / g.Ip; S.pitchV /= 1 + dt * g.cp / g.Ip; S.pitch += S.pitchV * dt;
      const trim = nose - S.pitch, load = clamp((G0 + S.up + legA) / G0, 0, 2.5); drag = g.hull * U * U * (1 - 2.2 * clamp(trim, -0.09, 0.09)) * (1 + 0.9 * rel * rel) * (0.7 + 0.3 * load) + M * (G0 + S.up) * along + 6 * smooth(0, 2, U);
      const v = (s.y - S.ySurf) / dt, vy = S.slopeV === null ? v : S.slopeV + (v - S.slopeV) * (1 - Math.exp(-dt / 0.05)); feetUp = S.slopeV === null ? 0 : clamp((vy - S.slopeV) / dt, -G0, 20); S.slopeV = vy; S.vy = vy; S.y = s.y;
    }
    S.ySurf = s.y; const accel = clamp((drive - drag) / M, -12, 8); S.U = Math.max(0, S.U + accel * dt);
    // Turning: the bank swings the board round; shoulders add a little, more on a surfboard. Half of the wing's side pull is held by leeway.
    S.twist += (I.twist - S.twist) * (1 - Math.exp(-dt / 0.12)); const grip = U * U / (U * U + 5), pullSide = kind === 'wing' ? 0.5 * sideways / M : 0;
    const latA = clamp((G0 + (foil ? 0 : S.up)) * Math.tan(clamp(rel, -1, 1)) * grip * (foil ? 1 : 1.5) * (foil ? clamp(lifted / (M * G0) + onHull, 0, 1.4) : 1) + pullSide * (1 - 0.7 * onHull) + S.twist * (foil ? 0.12 : 0.35) * U * grip, -22, 22), turn = clamp(latA / Math.max(U, 2.5), -2.4, 2.4), lat = turn * U;
    S.turn = turn; S.heading = wrap(S.heading + turn * dt); S.x += U * Math.cos(S.heading) * dt; S.z += U * Math.sin(S.heading) * dt; S.up += (feetUp - S.up) * (1 - Math.exp(-dt / 0.02));
    // What the thumb asks of the body, and what the assists ask of it.
    let roll = I.roll; const gaze = I.look === null ? 0 : clamp(1.7 * wrap(I.look - S.heading) - 0.55 * turn); S.look += (gaze - S.look) * (1 - Math.exp(-dt / 0.1)); roll = clamp(roll + S.look);
    const lean0 = kind === 'wing' ? -Math.atan(0.5 * sideways / (M * G0)) : 0, bankTo = roll * g.bank + lean0, latTo = G0 * Math.tan(bankTo) * grip * (foil ? 1 : 1.5) + pullSide * (1 - 0.7 * onHull), leanTo = Math.atan2(latTo - 0.5 * sideways / RIDER, G0);
    const toSide = foil ? (1 - A.B) * roll : roll * g.tilt, rate = clamp((leanTo - S.leanTo) / 0.12, -g.whip, g.whip); S.leanTo += rate * dt; S.busy += (Math.abs(S.hv) - S.busy) * (1 - Math.exp(-dt / 0.35)); const most = mix(g.most, 0.05, smooth(0.12, 0.4, S.busy)), seek = A.B * clamp(g.quick * (S.leanTo - side.lean) - g.calm * (side.v / S.h - rate), -most, most); // the bank hold: he goes to the lean that this bank needs, rather than being pushed towards it; gentler while the legs are pumping, when it would rock him over
    // On a foil the same thumb axis flies the height, and no simulated pilot could do that and catch him nose to tail too: there the reflex never goes under 1.4.
    let toFore = I.fore; if (foil) { const zt = 0.42 * g.mast - 0.3 * g.mast * I.fore, off = clear - zt, slow = smooth(g.cruise * 0.62, g.cruise * 0.8, U); S.trim = clamp(S.trim + off * dt * 0.7 * A.H * slow, -0.7, 0.7) * (A.H > 0.01 ? 1 : 0); toFore = clamp((1 - A.H) * I.fore + A.H * slow * clamp(2.2 * off + 0.9 * (S.vy - rise - along * U) + S.trim)); }
    const az = Math.max(0, G0 + S.up + legA * 0.25 - 0.6 * up / RIDER), com = { h: S.h, hWas: wasH, az, G: gainOf(A.G) };
    side.step(dt, { ...com, ax: lat, shove: 0.5 * sideways / RIDER, target: toSide, seek, hip: I.hip, deck: S.bank, arms: 0.08 * A.B }); fore.step(dt, { ...com, G: foil && g.steady ? Math.max(com.G, 1.4) : com.G, ax: accel, shove: 0.6 * drive / RIDER, target: toFore, deck: -S.pitch });
    const power = N * S.hv; if (power > 0) { S.work += power * dt; S.reserve -= power * dt / 15000; } S.reserve = clamp(S.reserve + 280 * dt / 15000, 0, 1); S.load = N / (RIDER * G0);
    const a = Math.abs(side.r / S.h), b = Math.abs(fore.r / S.h);
    if (a > 0.62) fall('over the ' + (side.r > 0 ? 'right' : 'left') + ' rail'); else if (b > 0.72) fall(fore.r > 0 ? 'over the nose' : 'off the back');
    else if (![S.U, S.y, S.bank, S.pitch, side.xi, fore.xi].every(Number.isFinite)) fall('lost numbers');
  }
  function tell() {
    const risk = /* turning under him saves more than the feet alone can */ Math.max(Math.abs(side.xi) / UM.side / 1.6, Math.abs(fore.xi) / UM.fore); info.speed = S.U; info.waterSpeed = S.U; info.liftShare = foil ? clamp(S.lift / (M * G0), 0, 2) : 0; info.foilDepth = foil ? S.foilDepth : 0; info.ventilated = foil && S.out > 0;
    info.legReserve = S.reserve; info.loads = { legs: S.load, hands: S.hand / HAND }; info.margin = S.mode === 'fallen' ? 0 : clamp(1.05 - risk, 0.01, 1); info.reason = S.reason; info.work = S.work; info.height = foil ? S.y - S.ySurf : 0;
  }
  const ride: StandIn = {
    kind, reset, info, state: S, axes: { side, fore },
    step(t, dt, intent) { if (S.mode !== 'fallen') { const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)); for (let i = 0; i < n && S.mode !== 'fallen'; i++) sub(t + dt * i / n, dt / n, intent); } tell(); return ride; },
    pose(out = {}) {
      const b = out.board ??= { p: [0, 0, 0], q: [0, 0, 0, 1] }, r = out.rider ??= { com: [0, 0, 0], lean: 0, crouch: 0, twist: 0, feet: [[0, 0, 0], [0, 0, 0]] }, c = Math.cos(S.heading), s = Math.sin(S.heading), hy = Math.sin(-S.heading / 2), hw = Math.cos(S.heading / 2), pz = Math.sin(S.pitch / 2), pw = Math.cos(S.pitch / 2), rx = Math.sin(S.bank / 2), rw = Math.cos(S.bank / 2);
      b.p[0] = S.x; b.p[1] = S.y; b.p[2] = S.z; // heading about up, then pitch about starboard, then bank about the nose
      const x1 = hy * pz, y1 = hy * pw, z1 = hw * pz, w1 = hw * pw; b.q[0] = x1 * rw + w1 * rx; b.q[1] = y1 * rw + z1 * rx; b.q[2] = z1 * rw - y1 * rx; b.q[3] = w1 * rw - x1 * rx;
      const f = Math.tan(clamp(fore.lean, -1.3, 1.3)), l = Math.tan(clamp(side.lean, -1.3, 1.3)), k = S.h / Math.sqrt(1 + f * f + l * l); r.com[0] = S.x + k * (f * c - l * s); r.com[1] = S.y + 0.06 + k; r.com[2] = S.z + k * (f * s + l * c);
      r.lean = side.lean; r.crouch = (HIGH - S.h) / (HIGH - LOW); r.twist = S.twist; for (let i = 0; i < 2; i++) { const d = i ? -0.3 : 0.3, F = r.feet[i]; F[0] = S.x + d * c * Math.cos(S.pitch); F[1] = S.y + 0.06 + d * Math.sin(S.pitch); F[2] = S.z + d * s * Math.cos(S.pitch); }
      if (kind === 'wing') { const w = out.wing ??= { p: [0, 0, 0], q: [0, 0, 0, 1], sheet: 0 }, L = Math.hypot(S.pull[0], S.pull[2]) + 1e-6, d = 0.75; w.p[0] = r.com[0] + S.pull[0] / L * d; w.p[1] = r.com[1] + 0.75; w.p[2] = r.com[2] + S.pull[2] / L * d; w.sheet = S.sheet; const a = -Math.atan2(S.pull[2], S.pull[0]) / 2, e = (0.9 - 0.35 * S.tilt) / 2; w.q[0] = Math.sin(a) * Math.sin(e); w.q[1] = Math.sin(a) * Math.cos(e); w.q[2] = Math.cos(a) * Math.sin(e); w.q[3] = Math.cos(a) * Math.cos(e); } else out.wing = null; // the wing's own x axis is its normal, leaning up the way it pulls
      out.mode = S.mode; return out;
    }
  };
  return reset();
}
