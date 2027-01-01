import { smooth } from '../ride/math.js';
import { edgeOf } from '../ride/frame.js';
const AT = new Float64Array(3);
// rad: from where his feet press to his middle, against the push of water square to the board: the edge that his body stands for
function stands(R) { const M = R.R, x = R.footX() + R.u[0], y = R.deck, z = R.u[1]; for (let i = 0; i < 3; i++) AT[i] = R.Xr[i] - R.X[i] - M[3 * i] * x - M[3 * i + 1] * y - M[3 * i + 2] * z; return edgeOf(AT, R.frame); }
// Lean is told from where his feet press to his weight, from the upright: only of that line it is true that in a steady turn tan(lean) = a / g. What the ride keeps (info.bank, refs) goes from the MIDDLE of the board to his weight, and with the feet 5 to 10 cm to one side that is 3 to 10 degrees more. bank, roll: from the upright, rad; press: m to the right of the middle; fore: m forward of his feet, for with the nose up a foot far back also stands lower
export function fromFeet(R, bank, press, roll, fore) { const h = R.Xr[1] - R.X[1] - R.deck * R.R[4] - R.footX() * R.R[3]; return h > 0.2 ? Math.atan2(Math.tan(bank) * h - press * Math.cos(roll), h + press * Math.sin(roll) - fore * R.R[3]) : bank; }
export const gripOf = R => R.mode !== 'stand' ? NaN : Math.abs(R.kind === 'surf' && !R.foil ? stands(R) : fromFeet(R, R.info.bank, R.u[1], R.lat[2] + R.lean0, R.u[0])) / Math.max(0.05, R.top);
export const balanceOf = R => R.mode !== 'stand' ? NaN : 1 - R.info.margin;

// Read at the same cadence as Scope, even with the view shut and sound muted.
// feel[4] is the sideways component of the balance margin from Ride.felt().
// Fore-and-aft strain alone is not a rail warning. Filter time and ramps are estimates.
export function readRail(out, R,
    I, sideways, ease) {
  out.railRaw = out.railCue = 0;
  if (!I || I.line === null || I.look !== null || !R.free || R.kind !== 'surf' ||
      R.mode !== 'stand' || R.foil || R.tow || R.dry || !R.info.carve?.law ||
      !(R.info.wetted > 0) || !R.frame.sense.valid || !Number.isFinite(sideways)) {
    out.railTips = 0;
    return;
  }
  const tips = Math.abs(sideways);
  out.railTips += (tips - out.railTips) * ease;
  // Same 20 ms side push as the edge in the view. Each hull sample was resolved
  // along its own b (right positive), in g. Speed through water at that sample.
  const { shown, curveSpeed } = R.frame.sense, side = shown[2];
  if (!(Math.abs(side) > 0.05 && curveSpeed > 2.5)) return;
  const used = gripOf(R);
  if (!Number.isFinite(used) || Math.max(used, tips, out.railTips) <= 0.55) return;
  const load = Math.sign(side) * smooth(0.05, 0.25, Math.abs(side)) * smooth(2.5, 5, curveSpeed);
  out.railRaw = load * smooth(0.55, 1, Math.max(used, tips));
  out.railCue = Math.fround(load * smooth(0.55, 1, Math.max(used, out.railTips)));
}
