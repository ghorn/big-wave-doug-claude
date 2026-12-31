// Whoever is under white water is found in the picture: the sign the ride has for that (play/sign.js), round the rider of any craft and the ends of the hull. It stands as long as the head is under or water stands between it and the eye, and a little longer, so that the lumps of the foam do not make it flicker.
//   const found = createFound(engine, man, look); engine.extras.push(found), last of all; found.frame() comes with each picture.   look: what the craft is drawn with: long and wide of its hull, which lies as hull says
import { createSign, createVeil, WET } from '../play/sign.js';
import type { WaveEngine } from '../engine.js';
import type { Camera } from '../draw.js';
import type { Figure } from '../play/body.js';
import type { Water } from '../field.js';
import type { Look } from './run.js';
export const HOLD = 0.4; // s
const HEAD = 8, W = {} as Water; // his head among the round limbs, as gear.js reads it
export function createFound(engine: WaveEngine, man: Pick<Figure, 'ca' | 'cb' | 'cape'>, look: Pick<Look, 'long' | 'wide'>, kind = '') {
  const sign = createSign(engine.gl), veil = createVeil(), hull = { p: [0, 0, 0], q: [0, 0, 0, 1], spec: look.wide ? { L: look.long, half: look.wide / 2 } : null, level: 0 }, hips = [0, 0, 0]; let last = NaN; if (kind && !sign.fixed) sign.look = kind; sign.prepare();
  return {
    sign, hull, get on() { return sign.on; }, fresh() { last = NaN; sign.off(); },
    // m of water over his middle, or null: he is seen himself
    asks(t: number, eye: ArrayLike<number>): { level: number; wild: number } | null {
      const c = man.ca, h = hips; for (let i = 0; i < 3; i++) h[i] = 0.5 * (c[4 + i] + man.cb[3 + i]); /* his pelvis */ if (engine.under) { this.fresh(); return null; } const F = engine.field, deep = F.water(h[0], h[1], h[2], t, W).depth || 0, wild = Math.min(1, W.turbulence || 0), head = deep > WET.off ? F.water(c[HEAD], c[HEAD + 1], c[HEAD + 2], t, W).depth || 0 : 0;
      if (sign.asks(deep, head, veil(engine, t, eye, c.subarray(HEAD, HEAD + 3)))) last = t; else if (!(Math.abs(t - last) < HOLD && deep > 0)) return null; return { level: h[1] + deep, wild };
    },
    frame(_: WaveEngine, t: number, cam: Camera, vp: Float32Array) {
      const a = this.asks(t, cam.eye); if (!a) return; const { p } = hull; hull.level = hull.spec ? p[1] + (engine.field.water(p[0], p[1], p[2], t, W).depth || 0) : 0;
      sign.frame(engine, vp, { eye: cam.eye, man, hips, level: a.level, wild: a.wild, t, board: hull.spec && hull });
    },
    dispose() { sign.dispose(); },
  };
}
