// How the driven jet ski is drawn: the hull that tows in the game (src/play/ski.js) without its driver and sled, and our rider on its seat with both hands on the bars, in a vest.
import { createSki } from '../play/ski.js'; import { createAir } from '../play/sea.js'; import { createMarks } from '../play/marks.js'; import { sunk } from '../life/depths.js'; import { HUES } from '../play/vest.js'; import { createSeat, swims } from './seat.js'; import { artCode, artOf, words } from './paint.js'; import { qrot, qaxis } from '../play/body.js';
import type { WaveEngine } from '../engine.js';
import type { Camera } from '../draw.js';
import type { Lit } from '../play/sea.js';
import type { Engine as Below } from '../life/figures.js';
import type { Asked, Figure } from '../play/body.js';
import type { CraftInfo, Told } from './run.js';
import type { SkiPose } from './ski.js';
import type { Effects } from '../play/effects.js';
type Man = Figure & { rider?: string };
const PIVOT = [0.42, 1.0, 0], AXIS = [-0.5, 0.866, 0], TURN = 0.42, GRIP = [0.385, 1.05, 0.315]; // the bars as ski.js turns them, and where the hands are on them
const HIPS = [-0.33, 0.80, 0], FEET = [0.02, 0.135, 0.33];
export async function createLook(engine: WaveEngine, man: Man) {
  const gl = engine.gl, art = artOf(man.rider), ski = await createSki(gl, { alone: true, own: art ? { code: artCode(art), words: words(gl, art), print: man.print } : null }), air = createAir(engine), marks = createMarks(engine), seat = createSeat(man), out: Asked = { mode: 'swim' }, K = { on: 1, x: 0, y: 0, z: 0, h: 0, throttle: 0, steer: 0, hits: 0, hit: 0 }, B = { p: [0, 0, 0], q: [0, 0, 0, 1], throttle: 0, steer: 0, t: 0 }; let to: Asked | null = null, heading = 0, off = 0, last = 0; man.suit?.(HUES[man.rider!] || HUES.doug);
  const grip = (g: number, steer: number) => { const v = qrot(qaxis(AXIS, -steer * TURN), [GRIP[0] - PIVOT[0], GRIP[1] - PIVOT[1], g * GRIP[2]]); return [v[0] + PIVOT[0], v[1] + PIVOT[1], v[2]]; };
  return { kind: 'tow', long: 3.2, foil: false, mast: 0, spec: null, wet: null, fresh() { air.forget(); marks.forget?.('ski'); to = null; off = 0; },
    update(pose: SkiPose, o: Told, info: CraftInfo) {
      B.p = pose.p; B.q = pose.q; B.throttle = pose.throttle; B.steer = pose.steer; B.t = o.t; K.x = pose.p[0]; K.y = pose.p[1]; K.z = pose.p[2]; const x = qrot(pose.q, [1, 0, 0]); K.h = Math.atan2(x[2], x[0]); K.throttle = pose.throttle; K.steer = pose.steer; K.hits = info.hits || 0; K.hit = info.hit || 0;
      if (pose.mode === 'swim') { if (!off) { off = 1; heading = K.h; } const c = pose.rider.com; to = swims(out, o.t, c, heading, 0.6); return; } off = 0;
      const [dx, dy, dz] = pose.sits, up = Math.max(0, dy), hips = [HIPS[0] + 0.45 * dx - 0.10 * up, HIPS[1] + Math.max(-0.03, dy), 0.55 * dz], fore = Math.max(-0.15, Math.min(1.1, 0.30 + 1.1 * dx + 1.3 * up)) /* at least; he leans further where his arms need it */, side = Math.max(-0.7, Math.min(0.7, 1.1 * dz)), leg = (g: number) => ({ hand: grip(g, pose.steer), foot: [FEET[0], FEET[1], g * FEET[2]], points: 0.12 * g, toes: 0, knee: [1, 0.55, g * 0.42], elbow: [-0.5, -0.45, g * 0.8] });
      to = seat.sit(o.t, pose, { hips, fore, side: side + 0.10 * pose.steer, twist: 0.22 * pose.steer, right: leg(1), left: leg(-1), look: o.head, mood: o.mood, effort: o.effort });
    },
    throws(dt: number, effects: Effects, W: Parameters<Effects['ski']>[2]) { effects.ski(dt, K, W); }, // the water it throws aside: as for the one that tows
    hum: (I: CraftInfo) => ({ d: 3, side: 0, speed: I.speed, gas: I.trigger, air: I.air, hits: I.hits, hit: I.hit }),
    frame(e: WaveEngine, t: number, cam: Camera, vp: Float32Array) {
      if (!to) return; const v = air.view(t, cam, vp), body = air.at(v, to.hips!, {}), hull = air.at(v, B.p, { p: B.p, q: B.q, half: [2.1, 0.6], who: 'ski' }), lit = (s: Lit) => e.under ? (sunk(e as unknown as Below, v, cam) as unknown as (v: Lit) => Lit)(s) : s; man.place?.(to); marks.shadow(body, { rider: man }); marks.shadow(hull, { board: { p: B.p, q: B.q, kind: 'ski' }, who: 'ski' }); air.lap(body, { rider: man }); man.draw(lit(body), to); ski.draw(lit(hull), B);
    },
    dispose() { ski.dispose(); air.dispose?.(); marks.dispose?.(); } };
}
