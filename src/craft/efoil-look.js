// How the e-foil and its rider are drawn: board, mast, foil and man are those of the surf foil (Gear); new are the pod of the motor on the mast, its screw, and the remote in his hand.
import { Gear } from '../play/gear.js'; import { createAir } from '../play/sea.js'; import { sunk } from '../life/depths.js'; import { Solid, createMesh } from './mesh.js'; import { qfrom, qconj, qrot } from '../play/body.js'; import { artOf, huesOf } from './paint.js';
import { deckAt, halfAt, thickAt } from '../play/shapes.js';
const POD = '#23272b', BLADE = '#cfd3d6';
// The pod: 60 mm across and 0.27 m long, half of it before the mast; behind it the screw of `D` m, three blades (docs/VEHICLES.md)
export function podOf(D, hue = POD) {
  const s = new Solid(), R = 0.031, at = [0, 0]; s.turned([[0.15, 0.001], [0.142, 0.012], [0.125, 0.021], [0.10, 0.028], [0.06, R], [-0.07, R], [-0.082, 0.029]], at, { c: p => p[0] > 0.09 ? hue : POD, rough: 0.35, coat: 0.6 }); s.turned([[-0.084, 0.028], [-0.11, 0.026], [-0.135, 0.017], [-0.15, 0.002]], at, { c: '#3a4046', rough: 0.4, part: 1 });
  const r0 = 0.02, r1 = D / 2; for (let b = 0; b < 3; b++) { const a = b * 2 * Math.PI / 3, rows = []; for (let i = 0; i <= 8; i++) { const f = i / 8, r = r0 + (r1 - r0) * f, chord = 0.034 * (0.75 + 1.1 * f * (1 - f)) * Math.sqrt(1.02 - f ** 6), twist = Math.atan2(0.16, 2 * Math.PI * r); rows.push([-1, -0.5, 0, 0.5, 1].map(u => { const c = u * chord / 2, x = -0.108 + c * Math.sin(twist), t = c * Math.cos(twist); return [x, r * Math.cos(a) - t * Math.sin(a), r * Math.sin(a) + t * Math.cos(a)]; })); } s.patch(rows, { c: BLADE, rough: 0.35, part: 1 }); }
  return s;
}
// The remote in his right hand: a pistol grip along y, a head with the trigger before his finger, along x
export function remoteSolid() {
  const s = new Solid(); s.tube([[-0.004, -0.058, 0], [0.002, 0.0, 0], [0.004, 0.046, 0]], 0.0155, { sides: 10, c: '#1e2226', rough: 0.6 }); s.tube([[-0.030, 0.060, 0], [0.042, 0.064, 0]], 0.021, { sides: 10, c: '#2b3137', rough: 0.45, coat: 0.4 });
  s.tube([[0.040, 0.046, 0], [0.034, 0.018, 0], [0.042, -0.004, 0]], 0.006, { sides: 6, c: '#e3a51f', rough: 0.4 }); s.tube([[-0.018, 0.082, 0], [0.018, 0.084, 0]], 0.008, { sides: 6, wide: 1.6, c: '#9fd8e6', rough: 0.2 }); return s;
}
// Effective heel and forefoot (fore, up) in metres relative to the rig's sole.
const SOLE = {
  doug: { heel: [-0.083, 0.006], toe: [0.059, 0.0035] },
  ella: { heel: [-0.084, 0.003], toe: [0.089, 0.0025] },
  base: { heel: [-0.104, 0.0005], toe: [0.126, 0.002] }
};
// Metres below the rear knee joint at thigh angles -0.25, 0.25 and 0.80 rad
// forward of vertical. Estimated from the nearest skinned meshes. The low
// point can roll onto the upper shin or leggings. See efoil-knee-pose.mjs.
const KNEE = {
  doug: [0.060, 0.060, 0.066],
  ella: [0.042, 0.048, 0.053],
  laird: [0.059, 0.062, 0.068],
  ryan: [0.056, 0.059, 0.064],
  thomas: [0.057, 0.061, 0.064],
  brent: [0.055, 0.060, 0.063],
  fabriel: [0.0575, 0.0615, 0.065],
  savannah: [0.0485, 0.051, 0.0555]
};
// Recorded state, including in a film. Let the normal skeleton blend prone → one knee → standing.
export function takeStance(gear, pose, info, o) {
  const low = pose.mode === 'kneel', up = low && (info.stepping || 0) > 0.5;
  gear.update(up ? { ...pose, mode: 'stand' } : pose, o);
  gear.to.oneKnee = low && !up && (info.oneKnee || 0) > 0.5;
  gear.to.foilDeck = low || pose.mode === 'stand' ? [...pose.board.deck] : undefined;
  gear.to.kneeFit = undefined;
  if (gear.to.oneKnee) {
    const feet = gear.to.feet = pose.rider.feet, s = gear.spec;
    if (s && feet?.[0] && feet[1]) {
      const { deck, q } = pose.board, inv = qconj(q);
      const local = p => qrot(inv, p.map((v, i) => v - deck[i]));
      const [x,, z] = local(feet[0]), [rear,, side] = local(feet[1]);
      // Middle of the drawn deck: boards.ts RIM runs from 1.03 at the
      // stringer to 1.00 at 45% of the half-beam. The ride's plane is flat.
      const height = (at, across) => {
        const u = Math.max(-1, Math.min(1, 2 * at / s.L));
        return deckAt(s, u) + 0.015 * thickAt(s, u) * Math.max(0, 1 - Math.abs(across) / (0.45 * halfAt(s, u)));
      };
      // Sole spans the local rocker from heel to toe. Rear animation target
      // is 40 cm behind the pressure station (EFoil.soles).
      const who = gear.man?.rider;
      const { heel, toe } = SOLE[who === 'doug' || who === 'ella' ? who : 'base'];
      const cap = who && Object.hasOwn(KNEE, who) ? KNEE[who] : KNEE.doug;
      const a = height(x + heel[0], z) - heel[1], b = height(x + toe[0], z) - toe[1];
      const slope = (b - a) / (toe[0] - heel[0]);
      gear.to.kneeFit = { slope, sole: a - heel[0] * slope, knee: height(rear + 0.40, side), cap };
    }
  }
}
export async function createLook(engine, man, craft) {
  const gl = engine.gl, ride = craft.ride, stance = man.stance, gear = new Gear({ kind: 'surffoil', gear: 'easy', stance }); gear.as({ kind: 'surffoil', gear: 'easy', stance, parts: { board: ride.gear.board, foil: ride.gear.foil } }); gear.man = man; gear.ski = null; gear.dress(); gear.prepare(gl, engine);
  const pod = createMesh(gl, podOf(ride.motor.m.D, artOf(man.rider) ? huesOf(man.rider)[1] : POD)), remote = createMesh(gl, remoteSolid()), air = createAir(engine), S = gear.spec, at = [S.mast, 0.10 - S.deep, 0], turn = { p: [0, 0, 0], q: [0, 0, 0, 1] }; let spin = 0, seen = null;
  const local = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  return { gear, kind: 'surffoil', long: S.L, foil: true, mast: S.mast, get spec() { return gear.spec; }, get wet() { return gear.wet; },
    fresh() { gear.fresh = true; air.forget(); },
    update(pose, o, info) { takeStance(gear, pose, info, o); spin = (spin + (o.dt || 0) * Math.min(12, (info.rpm || 0) / 60) * 2 * Math.PI) % (2 * Math.PI); /* drawn no faster than 12 turns a second: more would only flicker */ turn.q[0] = Math.sin(spin / 2); turn.q[3] = Math.cos(spin / 2); seen = pose; },
    frame(e, t, cam, vp) { gear.frame(e, t, cam, vp); if (!seen) return; const D = seen.board.deck, q = seen.board.q, o = local(q, at), v = air.view(t, cam, vp), lit = air.at(v, D, { p: D, q }); pod.draw(engine.under ? (sunk(engine, v, cam))(lit) : lit, { p: [D[0] + o[0], D[1] + o[1], D[2] + o[2]], q, parts: [turn] });
      const h = man.solved && man.rig, P = h && ((a, b = 0) => man.at('handR', h.thumb.grip.map((v, i) => v + a * h.dir[i] + b * h.stem[i]))), c = P && P(0); if (!c) return; const to = v => { const d = v.map((x, i) => x - c[i]), l = Math.hypot(...d) || 1; return d.map(x => x / l); }, X = to(P(0.1)), Y = to(P(0, 0.1)), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; remote.draw(engine.under ? (sunk(engine, v, cam))(lit) : lit, { p: c, q: qfrom(X, Y, Z) }); },
    hum: I => ({ who: 'efoil', d: 1.5, side: 0, speed: I.speed, rpm: I.rpm, watts: I.watts, wet: I.screw }), // docs/SOUND.md
    dispose() { pod.dispose(); remote.dispose(); } };
}
