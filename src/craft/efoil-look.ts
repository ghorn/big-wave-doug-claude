// How the e-foil and its rider are drawn: board, mast, foil and man are those of the surf foil (Gear); new are the pod of the motor on the mast, its screw, and the remote in his hand.
import { Gear } from '../play/gear.js'; import { createAir } from '../play/sea.js'; import { sunk } from '../life/depths.js'; import { Solid, createMesh } from './mesh.js'; import { qfrom } from '../play/body.js'; import { artOf, huesOf } from './paint.js';
import type { WaveEngine } from '../engine.js';
import type { Camera } from '../draw.js';
import type { Lit } from '../play/sea.js';
import type { Engine as Below } from '../life/figures.js';
import type { Asked, Figure } from '../play/body.js';
import type { CraftInfo, Told } from './run.js';
import type { EFoilCraft } from './efoil.js';
import type { Full } from '../play/game.js';
type Man = Figure & { rider?: string };
const POD = '#23272b', BLADE = '#cfd3d6';
// The pod: 60 mm across and 0.27 m long, half of it before the mast; behind it the screw of `D` m, three blades (docs/VEHICLES.md)
export function podOf(D: number, hue: string = POD) {
  const s = new Solid(), R = 0.031, at = [0, 0]; s.turned([[0.15, 0.001], [0.142, 0.012], [0.125, 0.021], [0.10, 0.028], [0.06, R], [-0.07, R], [-0.082, 0.029]], at, { c: p => p[0] > 0.09 ? hue : POD, rough: 0.35, coat: 0.6 }); s.turned([[-0.084, 0.028], [-0.11, 0.026], [-0.135, 0.017], [-0.15, 0.002]], at, { c: '#3a4046', rough: 0.4, part: 1 });
  const r0 = 0.02, r1 = D / 2; for (let b = 0; b < 3; b++) { const a = b * 2 * Math.PI / 3, rows = []; for (let i = 0; i <= 8; i++) { const f = i / 8, r = r0 + (r1 - r0) * f, chord = 0.034 * (0.75 + 1.1 * f * (1 - f)) * Math.sqrt(1.02 - f ** 6), twist = Math.atan2(0.16, 2 * Math.PI * r); rows.push([-1, -0.5, 0, 0.5, 1].map(u => { const c = u * chord / 2, x = -0.108 + c * Math.sin(twist), t = c * Math.cos(twist); return [x, r * Math.cos(a) - t * Math.sin(a), r * Math.sin(a) + t * Math.cos(a)]; })); } s.patch(rows, { c: BLADE, rough: 0.35, part: 1 }); }
  return s;
}
// The remote in his right hand: a pistol grip along y, a head with the trigger before his finger, along x
export function remoteSolid() {
  const s = new Solid(); s.tube([[-0.004, -0.058, 0], [0.002, 0.0, 0], [0.004, 0.046, 0]], 0.0155, { sides: 10, c: '#1e2226', rough: 0.6 }); s.tube([[-0.030, 0.060, 0], [0.042, 0.064, 0]], 0.021, { sides: 10, c: '#2b3137', rough: 0.45, coat: 0.4 });
  s.tube([[0.040, 0.046, 0], [0.034, 0.018, 0], [0.042, -0.004, 0]], 0.006, { sides: 6, c: '#e3a51f', rough: 0.4 }); s.tube([[-0.018, 0.082, 0], [0.018, 0.084, 0]], 0.008, { sides: 6, wide: 1.6, c: '#9fd8e6', rough: 0.2 }); return s;
}
export async function createLook(engine: WaveEngine, man: Man, craft: EFoilCraft) {
  const gl = engine.gl, ride = craft.ride, stance = man.stance, gear = new Gear({ kind: 'surffoil', gear: 'easy', stance }); gear.as({ kind: 'surffoil', gear: 'easy', stance, parts: { board: ride.gear.board, foil: ride.gear.foil } }); gear.man = man; gear.ski = null; gear.dress(); gear.prepare(gl, engine);
  const pod = createMesh(gl, podOf(ride.motor.m.D, artOf(man.rider) ? huesOf(man.rider!)[1]! : POD)), remote = createMesh(gl, remoteSolid()), air = createAir(engine), S = gear.spec!, at: number[] = [S.mast!, 0.10 - S.deep!, 0], turn = { p: [0, 0, 0], q: [0, 0, 0, 1] }; let spin = 0, seen: Full | null = null;
  const local = (q: number[], v: number[]) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  return { gear, kind: 'surffoil', long: S.L, foil: true, mast: S.mast, get spec() { return gear.spec; }, get wet() { return gear.wet; },
    fresh() { gear.fresh = true; air.forget(); },
    update(pose: Full, o: NonNullable<Parameters<Gear['update']>[1]>, info: CraftInfo) { gear.update(pose, o); spin = (spin + (o.dt || 0) * Math.min(12, (info.rpm || 0) / 60) * 2 * Math.PI) % (2 * Math.PI); /* drawn no faster than 12 turns a second: more would only flicker */ turn.q[0] = Math.sin(spin / 2); turn.q[3] = Math.cos(spin / 2); seen = pose; },
    frame(e: WaveEngine, t: number, cam: Camera, vp: Float32Array) { gear.frame(e, t, cam, vp); if (!seen) return; const D = seen.board.deck, q = seen.board.q, o = local(q, at), v = air.view(t, cam, vp), lit = air.at(v, D, { p: D, q }); pod.draw(engine.under ? (sunk(engine as unknown as Below, v, cam) as unknown as (v: Lit) => Lit)(lit) : lit, { p: [D[0] + o[0], D[1] + o[1], D[2] + o[2]], q, parts: [turn] });
      const h = man.solved && man.rig, P = h && ((a: number, b = 0) => man.at('handR', h.thumb.grip.map((v, i) => v + a * h.dir[i] + b * h.stem[i]))), c = P && P(0); if (!c) return; const to = (v: number[]) => { const d = v.map((x, i) => x - c[i]), l = Math.hypot(...d) || 1; return d.map(x => x / l); }, X = to(P(0.1)), Y = to(P(0, 0.1)), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; remote.draw(engine.under ? (sunk(engine as unknown as Below, v, cam) as unknown as (v: Lit) => Lit)(lit) : lit, { p: c, q: qfrom(X, Y, Z) }); },
    hum: (I: CraftInfo) => ({ who: 'efoil', d: 1.5, side: 0, speed: I.speed, rpm: I.rpm, watts: I.watts, wet: I.screw }), // docs/SOUND.md
    dispose() { pod.dispose(); remote.dispose(); } };
}
