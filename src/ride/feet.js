// Changing feet on a wing foil. After a gybe the wind comes from the other side, and he stands with the wrong foot in front, toeside. When it is quiet he steps over, so that his chest is to the wing again.
// Nothing is added to the ride: for as long as it takes he stands on one foot at a time, and has only a share of his hold on the board. When to do it is his own choice, so a step in the wrong moment throws him.
import { clamp } from './math.js';
export const STEP = { on: 1, long: 0.6, wait: 0.7, side: 0.35, reach: 0.4, lean: 0.12, spin: 0.25, margin: 0.55, off: 0.45 }; // on: whether he does it at all. long: s for the step, wait: s that it must have been quiet before it, side, reach: the shares of his hold across and along the board that are left in the middle of it. Quiet: he leans over less than `lean` rad for a turn, turns slower than `spin` rad/s, has this much of his balance left, and runs at least `off` rad beside straight downwind, where it is not settled from which side the wind will come. All assumed [A]; good riders take about half a second
export function feet(k, by) { // by: the turn that a thumb asks for now, rad/s. Returns how much of the step is on, 0 to 1
  const h = k.h, w = k.wing; if (k.kind !== 'wing' || k.mode !== 'stand' || !w) { k.steps = k.quiet = 0; return 0; }
  if (k.steps > 0) { k.steps = Math.max(0, k.steps - h); return Math.sin(Math.PI * clamp(k.steps / STEP.long, 0, 1)) ** 2; }
  const b = w.blow, down = b ? Math.atan2(b[1], b[0]) - k.headingNow() : 0, left = Math.abs(Math.atan2(Math.sin(down), Math.cos(down)));
  const quiet = STEP.on && w.tack * k.stance > 0 && !by && !(w.flag > 0.5) && left > STEP.off && Math.abs(k.bankRef) < STEP.lean && Math.abs(k.spinF) < STEP.spin && k.margin > STEP.margin; k.quiet = quiet ? (k.quiet || 0) + h : 0;
  if (k.quiet > STEP.wait) { k.stance = -k.stance; k.steps = STEP.long; k.quiet = 0; } return 0;
}
