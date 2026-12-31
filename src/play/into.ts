// What to say on the start "Into a wave" (INTO in spots.js), one line each time: he pulls until the wave carries him, then flags the wing and rides the wave alone. It only reads the water and says when; he does it.
//   const into = createInto();   each frame of the ride: into.step(t, { p, field, speed, dir, flagged, may }) -> '' or 'pull', 'now', 'along', 'left' once when a line is due
//   p: his board. speed: m/s. dir: +1 the open side is his right. flagged: the wing hangs behind him. may: he could flag it now
// height: m above the water. down: s he lies on it with the wing flagged until he is told to take it again
// The line waits until the wave really drives him (speed). Flagged at once he stays on it for 17 s, then for 19: the middle one of 32 waves, simulated thumbs.
export const WHEN = { slope: 0.12, speed: 7.5, slow: 6, late: 1.5, tall: 1, look: 0.2, near: 1.5, reach: 14, down: 2 }; // the water falls away ahead of him by so much; m/s, and once it has done that for so many s, this is enough: longer he does not get, and nearly all come to flag it (31 of 32 rides, not 26); the wave stands so high beside him, m; s between looks; m before and behind him for the slope, and for the height
import type { Water } from './air.js';
export type Said = '' | 'pull' | 'now' | 'along' | 'left';
export interface Now { p: number[]; field: Water; speed?: number; dir?: number; height?: number; flagged?: boolean; may?: boolean }
export const INTO_SAYS = { card: () => 'A wave comes from behind. Pull all the way until it drives you, then flag the wing.', pull: () => 'Pull all the way: the wave comes from behind', now: () => 'Now! Tap Flag wing', along: (dir: number) => `On the wave: steer gently ${dir > 0 ? 'right' : 'left'}`, left: () => 'The wave has left you. Tap Grab wing' };
export function createInto() {
  let last: number, said: Said, tilts: number, wet: number; const at = (F: Water, p: number[], x: number, t: number) => F.contact(p[0] + x, 1e3, p[2], t).surface.y, into = {
    reset() { last = -1e9; said = ''; tilts = wet = NaN; },
    step(t: number, { p, field, speed = 0, dir = 1, height = 1, flagged = false, may = false }: Now): Said {
      if (!said) return said = 'pull'; if (flagged) { if (said !== 'along' && said !== 'left') return said = 'along'; if (height > 0.03 || wet !== wet) wet = t; return said === 'along' && t - wet > WHEN.down ? said = 'left' : ''; } if (said !== 'pull' || !may || t - last < WHEN.look && t >= last) return ''; last = t;
      if ((at(field, p, -WHEN.near, t) - at(field, p, WHEN.near, t)) / (2 * WHEN.near) < WHEN.slope) return ''; let hi = -1e9, low = 1e9; for (let x = -WHEN.reach; x <= WHEN.reach; x += 2) { const y = at(field, p, x, t); hi = Math.max(hi, y); low = Math.min(low, y); } if (!(hi - low > WHEN.tall)) return ''; if (tilts !== tilts) tilts = t; return speed > (t - tilts > WHEN.late ? WHEN.slow : WHEN.speed) ? said = 'now' : '';
    }
  }; into.reset(); return into;
}
