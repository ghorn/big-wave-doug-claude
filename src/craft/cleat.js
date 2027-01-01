// Keys and stick still pay out or haul in at the chosen rate. Touch chooses a position.
import { HANDS, roped } from './sail.js';
import { clamp } from '../input/intent.js';
export const CLEAT = { idle: 0.03, moves: 0.14 }; // of what the thumb asks: up to the first it does nothing, from the second on it counts in full [chosen]: about 0.12 and 0.40 of the way to the rim, so that a thumb that leans does not creep the sheet
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const pull = ({ on, y }) => on ? y * smooth(CLEAT.idle, CLEAT.moves, Math.abs(y)) : 0;
export const standing = ({ at, least, most }) => Math.max(-1, Math.min(1, 2 * (at - least) / (most - least) - 1));

// Convert a chosen sheet position to the ordinary logged rate. Ask for at most
// the remaining rope this step, even under no load. The boat still decides
// how fast the hands can actually haul and whether the boom will take rope.
export function sheetRate(c, target, dt) {
  const { at, least, most } = c.sheets;
  const error = least + (target + 1) * (most - least) / 2 - at;
  if (Math.abs(error) < 1e-5 || !dt) return 0;
  const limit = error > 0 ? HANDS.runs : HANDS.hauls;
  return clamp(error * roped(c.set.rig.sheet, at) / (limit * dt));
}
