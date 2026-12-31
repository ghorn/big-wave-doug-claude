// How the surf kayak is drawn: the hull from the lines the physics has (kayak.js), cockpit, spray deck, fins, and the paddle in both hands of our rider.
import { Solid, createMesh, meshCode } from './mesh.js'; import { ON, artOf, huesOf } from './paint.js'; import { createAir } from '../play/sea.js'; import { createMarks } from '../play/marks.js'; import { sunk } from '../life/depths.js'; import { HUES } from '../play/vest.js'; import { createSeat, swims } from './seat.js'; import { ahead, qfrom, qrot } from '../play/body.js';
import { KAYAKS, ring, half, crown, keel, LONG, PADDLE } from './kayak.js';
import type { WaveEngine } from '../engine.js';
import type { Camera } from '../draw.js';
import type { Lit } from '../play/sea.js';
import type { Engine as Below } from '../life/figures.js';
import type { Asked, Figure } from '../play/body.js';
import type { CraftInfo, Told } from './run.js';
import type { KayakPose } from './kayak.js';
type Man = Figure & { rider?: string };
const SPARE = ['#ece7da', '#e3a51f', '#24465c'];
const COCK = { x: -0.06, long: 0.40, wide: 0.205 }, HIPS = [-0.22, 0.035, 0];
export function kayakSolid([white, bright, dark]: string[], art?: string | null) {
  const s = new Solid(), X = []; for (let i = 0; i <= 130; i++) X.push(-LONG / 2 + LONG * (0.5 - 0.5 * Math.cos(Math.PI * i / 130)) * 0.998); const paint = (p: number[]) => { const W = half(p[0]), z = Math.abs(p[2]) / Math.max(W, 1e-3), y = (p[1] - keel(p[0])) / Math.max(0.03, crown(p[0]) - keel(p[0])); if (art) return [p[0], y, p[2]]; if (y < 0.16) return white; if (y < 0.40) return dark; return p[0] > 0.62 || p[0] < -0.72 ? bright : p[0] > 0.52 && p[0] < 0.57 || p[0] < -0.62 && p[0] > -0.67 ? dark : white; };
  const fine = (r: number[][]) => { const o: number[][] = []; for (let j = 0; j < r.length; j++) { const a = r[j], b = r[(j + 1) % r.length]; o.push(a, a.map((v, i) => (v + b[i]) / 2)); } return o; }; s.patch(X.map(x => fine(ring(x))), { art: ON.top, c: paint, rough: 0.22, coat: 1, loop: true, ends: true });
  // the rim of the cockpit, and the spray deck drawn over it up to his waist
  const oval = (k: number, y: number | ((x: number, z: number) => number), dx = 0) => Array.from({ length: 28 }, (_, i) => { const a = 2 * Math.PI * i / 28, x = COCK.x + dx + COCK.long * k * Math.cos(a), z = COCK.wide * k * Math.sin(a) * (1 - 0.18 * Math.cos(a)); return [x, typeof y === 'function' ? y(x, z) : y, z]; }), lid = (x: number, z: number) => crown(x) * (1 - 0.32 * Math.min(1, z / half(x)) ** 2);
  s.tube([...oval(1, (x, z) => lid(x, z) + 0.022), oval(1, (x, z) => lid(x, z) + 0.022)[0]], 0.013, { sides: 8, c: '#15181b', rough: 0.4 }); s.patch([oval(1.02, (x, z) => lid(x, z) - 0.02), oval(1.01, (x, z) => lid(x, z) + 0.03), oval(0.80, (x, z) => lid(x, z) + 0.040), oval(0.52, (x, z) => lid(x, z) + 0.075, -0.05), oval(0.40, (x, z) => 0.31, -0.11), oval(0.36, (x, z) => 0.37, -0.11)], { c: '#1a1d21', rough: 0.75, loop: true });
  for (const { p: [at, , z] } of KAYAKS.surf.fins) { const y = keel(at) + 0.004, F = [[0, 0.115], [0.35, 0.085], [0.7, 0.05], [1, 0.012]]; s.patch(F.map(([f, c]) => [[1, 0], [0.4, 0.006], [-0.3, 0.007], [-1, 0], [-0.3, -0.007], [0.4, -0.006]].map(([u, w]) => [at + 0.02 - 0.07 * f + u * c / 2, y - 0.115 * f, z + w * (1 - 0.6 * f)])), { c: '#101418', rough: 0.35, loop: true, ends: true }); }
  s.tube([[1.02, crown(1.0) + 0.0, 0.0], [1.0, crown(1.0) + 0.03, 0], [0.93, crown(0.93) + 0.012, 0]], 0.007, { sides: 6, c: '#202428', rough: 0.7 }); return s;
}
// The paddle, along z from the left blade to the right one; both blades face the way of x
export function paddleSolid(bright = '#d8542a') {
  const s = new Solid(), L = PADDLE.long / 2; s.tube([[0, 0, -L + 0.40], [0, 0, L - 0.40]], 0.015, { sides: 10, c: '#22262a', rough: 0.35, coat: 0.5 });
  for (const g of [1, -1]) { const B = [[0, 0.016, 0.014], [0.05, 0.03, 0.012], [0.12, 0.068, 0.008], [0.22, 0.092, 0.006], [0.32, 0.098, 0.005], [0.40, 0.085, 0.005], [0.45, 0.052, 0.004], [0.468, 0.012, 0.003]], face = (e: number) => B.map(([l, w, d]) => [-1, -0.6, 0, 0.6, 1].map(u => [-0.045 * Math.sin(Math.PI * l / 0.468) * 0.6 + 0.012 * u * u + e * d * (1 - u * u), u * w * (1 + 0.12 * Math.sign(u)), g * (L - 0.468 + l)])); s.patch(face(1), { c: '#f0ece2', rough: 0.3, coat: 0.7 }); s.patch(face(-1), { c: bright, rough: 0.3, coat: 0.7 }); }
  return s;
}
export async function createLook(engine: WaveEngine, man: Man) {
  const gl = engine.gl, art = artOf(man.rider!), hues = art ? huesOf(art) : SPARE; await ahead(gl, [meshCode(), ...art ? [meshCode(art)] : []]); const boat = createMesh(gl, kayakSolid(hues, art), { art }), paddle = createMesh(gl, paddleSolid(hues[1])), air = createAir(engine), marks = createMarks(engine), seat = createSeat(man), out: Asked = { mode: 'swim' }, B = { p: [0, 0, 0], q: [0, 0, 0, 1] }, S = { p: [0, 0, 0], q: [0, 0, 0, 1] }; let to: Asked | null = null, off = 0, heading = 0, trail: number[] | null = null; man.suit?.(HUES[man.rider!] || HUES.doug);
  return { kind: 'surf', long: LONG, wide: 0.56, foil: false, mast: 0, spec: null, wet: null, fresh() { air.forget(); to = null; off = 0; },
    update(pose: KayakPose, o: Told) {
      B.p = pose.p; B.q = pose.q; const at = (v: number[]) => qrot(pose.q, v).map((x, i) => x + pose.p[i]), { c, d } = pose.shaft; const swimming = pose.mode === 'swim'; if (swimming) { if (!off) { const x = qrot(pose.q, [1, 0, 0]); heading = Math.atan2(x[2], x[0]); off = 1; trail = null; } to = swims(out, o.t, pose.rider.com, heading, 0.6); if (!trail) { trail = [...S.p]; } S.p = [trail[0], o.sea ? o.sea(trail[0], pose.p[1], trail[2], pose.p[1]) : pose.p[1], trail[2]]; S.q = [0, 0.3, 0, 0.954]; return; } off = 0;
      // the shaft lies along d, its blades look ahead, square to the way they are pulled
      const D = d, X0 = [1 - D[0] * D[0], -D[0] * D[1], -D[0] * D[2]], l = Math.hypot(...X0) || 1, X = X0.map(v => v / l), Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]]; S.p = at(c); const w = (v: number[]) => qrot(pose.q, v); S.q = qfrom(w(X), w(Y), w(D));
      const g = 0.34, hand = (k: number) => [c[0] + k * g * D[0], c[1] + k * g * D[1], c[2] + k * g * D[2]], turn = Math.max(-0.6, Math.min(0.6, -0.9 * D[0])), leg = (k: number) => ({ hand: hand(k), foot: [0.70, -0.02, k * 0.10], points: 0.3 * k, toes: -0.35, knee: [0.2, 0.5, k * 0.6], elbow: [-0.45, -0.7, k * 0.6] });
      to = seat.sit(o.t, pose, { hips: [HIPS[0] + 0.3 * pose.sits[0], HIPS[1], HIPS[2]], fore: 0.16 + 2.2 * pose.sits[0], side: pose.trunk, twist: turn, back: 0.1, right: leg(1), left: leg(-1), look: pose.down ? null : o.head, mood: pose.down ? 'effort' : o.mood, effort: o.effort });
    },
    frame(e: WaveEngine, t: number, cam: Camera, vp: Float32Array) {
      if (!to) return; const v = air.view(t, cam, vp), body = air.at(v, to.hips!, {}), hull = air.at(v, B.p, { p: B.p, q: B.q, half: [1.15, 0.28], who: 'board' }), lit = (s: Lit) => e.under ? (sunk(e as unknown as Below, v, cam) as unknown as (v: Lit) => Lit)(s) : s; man.place?.(to); marks.shadow(body, { rider: man }); air.lap(body, { rider: man }); man.draw(lit(body), to); boat.draw(lit(hull), { ...B, print: man.print }); paddle.draw(lit(body), S);
    },
    dispose() { boat.dispose(); paddle.dispose(); air.dispose?.(); marks.dispose?.(); } };
}
