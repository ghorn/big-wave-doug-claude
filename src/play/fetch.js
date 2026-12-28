// After a fall where they tow, the ski comes for him: from the channel, in the calm between the waves, past him with the sled at his side. He climbs on, and the driver takes him out of the way of the next wave, back to the channel.
// No screen and no page in here: game.js moves it with the clock of the ride. It reads the water and never writes to it.
//   const F = createFetch(field, dir); F.step(dt, t, { p: him, floats: he is up and has his breath, eye: the camera or null, which only chooses the side he passes on }); then F.p, F.h (heading), F.pitch, F.rise (how much higher it lies than the water), F.throttle, F.steer: the ski; F.phase: 'come' | 'wait' | 'grab' | 'away'; F.man: null, or where on the sled he is, in the world.
import { CONTACT, FLOW } from '../field.js';
// What the driver does, chosen: from how far he comes, m; top speed with nobody and with somebody on the sled, m/s; how hard he speeds up, brakes and turns, m/s2; his tightest turn, m; where he waits for the calm, m; how much calm he wants, s; how far beside him he passes, m.
export const DRIVE = { from: 80, fast: 16, loaded: 13, gas: 4, brake: 3.5, side: 6, turn: 4.5, hold: 32, calm: 6.5, past: 1.35, sees: 0.9 };
export const SLED = [-2.75, 0.13, 0], CLIMBS = 2; // where his hips lie on it, in the ski's own space; s: how long he needs to get on (createClimb in falls.js)
const WAYS = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.8, -1.8]; // rad off the straight way to the channel
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export function createFetch(field, dir) {
  const pt = new Float64Array(3), out = new Float64Array(CONTACT.stride), flow = new Float64Array(FLOW.stride), read = (x, z, t, y = 1e3) => { pt[0] = x; pt[1] = y; pt[2] = z; field.contactMany(pt, t, out, 1, 0.5, flow); };
  const wild = (x, z, t) => { read(x, z, t); return out[CONTACT.depth] < 1.5 || flow[FLOW.turbulence] > 0.4 || out[CONTACT.roof] < 1e9 || out[CONTACT.ny] < 0.75; }; // white, hollow, steep or shallow: no place for a ski
  const h0 = Math.atan2(-0.94 * dir, -0.34), fx = Math.cos(h0), fz = Math.sin(h0), nx = -fz, nz = fx; // he comes from the channel and from the shore side, so that he looks at the next wave; with a gap under 0.95 m he creeps and steers clear first
  const F = { phase: 'come', s: 0, p: null, h: h0, v: DRIVE.fast, pitch: 0, throttle: 1, steer: 0, rise: 0, man: null, left: DRIVE.from, held: 0 }; let side = 0, go = false, look = 0, out_ = 0, way = 0, pace = 0, drift = 0, last = null, from = null;
  const place = p => [p[0] - fx * (SLED[0] + 0.4) + nx * side * DRIVE.past, p[2] - fz * (SLED[0] + 0.4) + nz * side * DRIVE.past]; // where the ski stops
  // Away: along the reef to the channel, or whatever way near it stays clear of the wave for the next seconds; slower if that is what it takes. Each way is driven ahead with the turn it needs.
  const plan = (P, t) => { let best = 1e9; const there = F.at > 12; /* far enough: there he only idles, and moves when something comes */ for (const v of there ? [1, DRIVE.loaded] : [DRIVE.loaded, 6]) for (const a of WAYS) { let x = P[0], z = P[2], h = F.h, s = F.v, bad = 0.6 * Math.abs(a) + (there === v < DRIVE.loaded ? 0 : 1) + (out_ === way + a ? -0.2 : 0); for (let q = 1; q <= 10 && bad < best; q++) { const w = Math.min(s / DRIVE.turn, DRIVE.side / Math.max(s, 1)) * 0.5; h += clamp(wrap(way + a - h), -w, w); s = Math.min(v, s + DRIVE.gas * 0.5); x += Math.cos(h) * s * 0.5; z += Math.sin(h) * s * 0.5; if (wild(x, z, t + q * 0.5)) bad += 12 / (q + 3); } if (bad < best) { best = bad; out_ = way + a; pace = v; } } };
  F.step = (dt, t, him) => {
    F.s += dt; const D = DRIVE, p = him.p; if (F.s < D.sees) return F;
    if (!side || him.eye && F.left > 24) side = him.eye && (p[0] - him.eye[0]) * nx + (p[2] - him.eye[2]) * nz < 0 ? -1 : 1; /* on the far side of him, or the ski would hide him */ if (!F.p) { const a = place(p); F.p = [a[0] - fx * D.from, 0, a[1] - fz * D.from]; read(F.p[0], F.p[2], t); F.p[1] = out[0]; }
    const P = F.p; let want = 0, turn = 0; look -= dt;
    if (F.phase === 'come' || F.phase === 'wait') {
      if (F.left < 14 && F.left > 2 && side * ((P[0] - p[0]) * nx + (P[2] - p[2]) * nz) < 0) side = -side; // he was carried across: then past him on the other side
      const [ax, az] = place(p), left = F.left = (ax - P[0]) * fx + (az - P[2]) * fz, off = (ax - P[0]) * nx + (az - P[2]) * nz, gap = side * ((P[0] - p[0]) * nx + (P[2] - p[2]) * nz); if (last) { const k = 1 - Math.exp(-dt / 0.4); drift += (clamp(((p[0] - last[0]) * nx + (p[2] - last[1]) * nz) / dt, -8, 8) - drift) * k; } last = [p[0], p[2]]; // how fast he is carried across the driver's way; the driver steers for where he will be
      if (look <= 0) { look = 0.2; const need = left > D.hold - 2 ? D.calm : left > 10 ? 1.5 : 0; go = true; for (let q = 0; q <= need && go; q += 0.5) go = !wild(p[0], p[2], t + q); }
      const room = left > 2 && left < 9 && gap < 0.95 ? Math.min(left, 0.6) : go || left < 10 ? left : left > D.hold - 2 ? left - D.hold : 0; want = Math.min(D.fast, Math.sqrt(1.4 * D.brake * Math.max(0, room))); if (!go && left >= 10) F.held += dt;
      turn = wrap(h0 + Math.atan((off + drift * Math.min(left / Math.max(F.v, 2), 2)) / Math.max(2.5, 0.6 * F.v)) - F.h); if (left < 0.25 && F.v < 1) { F.phase = 'wait'; want = 0; } else if (F.phase === 'wait') { want = clamp(left * 1.2, -1, 1.5); turn = 0; if (left > 5) F.phase = 'come'; } // he drifts and swims; the ski keeps beside him, astern too
      if (F.phase === 'wait' && him.floats) { F.phase = 'grab'; F.at = 0; from = [...p]; }
    } else if (F.phase === 'grab') { F.at += dt; if (F.at > CLIMBS + 0.4) { F.phase = 'away'; F.at = 0; way = dir * Math.PI / 2; look = 0; } }
    else { F.at += dt; if (look <= 0) { look = 0.25; plan(P, t); } want = pace; turn = wrap(out_ - F.h); }
    const w = clamp(turn * 2.5, -1, 1) * Math.min(Math.abs(F.v) / D.turn, D.side / Math.max(F.v, 1)); F.h = wrap(F.h + w * dt); F.steer += (clamp(w * F.v / D.side, -1, 1) - F.steer) * (1 - Math.exp(-dt / 0.15));
    const was = F.v; F.v = want > was ? Math.min(want, was + D.gas * dt) : Math.max(want, was - D.brake * dt); F.throttle += ((want > was + 0.05 ? 1 : clamp(F.v / D.fast, 0, 1) * 0.7) - F.throttle) * (1 - Math.exp(-dt / 0.2));
    const c = Math.cos(F.h), s = Math.sin(F.h); read(P[0], P[2], t, P[1] + 1); const lift = out[0], slow = 1 - ss(F.v / 5); P[0] += (c * F.v + out[CONTACT.u] * slow) * dt; P[2] += s * F.v * dt; /* standing, it drifts with the water as he does */ F.rise = 0.16 * ss((F.v - 3) / 7); /* planing, hull and sled lie higher */ P[1] += clamp((lift - P[1]) * (1 - Math.exp(-dt / 0.09)), -12 * dt, 12 * dt);
    read(P[0] - 3 * c, P[2] - 3 * s, t, P[1] + 1); const tail = out[0]; read(P[0] + 1.2 * c, P[2] + 1.2 * s, t, P[1] + 1); const tip = clamp(Math.atan2(out[0] - tail, 4.2), -0.5, 0.5); F.pitch += (tip - F.pitch) * (1 - Math.exp(-dt / 0.15)); // it lies as the water under hull and sled does
    if (F.phase === 'grab' || F.phase === 'away') { const k = F.phase === 'away' ? 1 : ss((F.at - 0.2) / (CLIMBS - 0.2)), M = F.man ||= [0, 0, 0], cp = Math.cos(F.pitch), sp = Math.sin(F.pitch), x = SLED[0] * cp - 0.26 * sp, y = SLED[0] * sp + 0.26 * cp, q = [P[0] + c * x, P[1] + F.rise + y, P[2] + s * x]; for (let i = 0; i < 3; i++) M[i] = from[i] + (q[i] - from[i]) * k; }
    return F; };
  return F;
}
