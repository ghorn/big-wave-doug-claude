// How much of what holds him he uses up at the moment, for the ear, the spray and the eye: the live view draws the same two numbers ("Used of what holds him" in signals.js). Only to read, straight from the ride, with or without the view, raw as the ride has them: whoever shows them makes them smooth
//   gripOf     his lean against the water he stands on, as a share of the most that board and feet hold at this speed and load. 0 no edge; 1 all of it; more than 1 is more than holds, and it is not held at 1
//   balanceOf  how far he is off his balance, as a share of what his feet can catch. 0 on it, 1 at the end of it. THIS one goes up before a fall: past .6 for about .2 s before half of the falls on giants, .4 s on small waves, and in 3 to 16 percent of the time in which nothing happens; gripOf is past .6 before a fall for hardly longer than a tenth of a second (13, 31 December, a thumb held at Expert)
// From one picture to the next, a small thumb held, 6 waves each: gripOf changes by less than .02 (Steamer) to .05 (Nazaré) in 95 of 100, balanceOf by less than .02 to .13; smoothed over .1 s, on giants a third to a half of that
// NaN where nobody stands. A foil and a wing have both: there the lean counts from the upright
import type { Ride } from '../ride/index.js';
import { edgeOf } from '../ride/frame.js';
const AT = new Float64Array(3);
// rad: from where his feet press to his middle, against the push of water square to the board: the edge that his body stands for
function stands(R: Ride): number { const M = R.R, x = R.footX() + R.u[0], y = R.deck, z = R.u[1]; for (let i = 0; i < 3; i++) AT[i] = R.Xr[i] - R.X[i] - M[3 * i] * x - M[3 * i + 1] * y - M[3 * i + 2] * z; return edgeOf(AT, R.frame); }
// Lean is told from where his feet press to his weight, from the upright: only of that line it is true that in a steady turn tan(lean) = a / g. What the ride keeps (info.bank, refs) goes from the MIDDLE of the board to his weight, and with the feet 5 to 10 cm to one side that is 3 to 10 degrees more. bank, roll: from the upright, rad; press: m to the right of the middle; fore: m forward of his feet, for with the nose up a foot far back also stands lower
export function fromFeet(R: Ride, bank: number, press: number, roll: number, fore: number): number { const h = R.Xr[1] - R.X[1] - R.deck * R.R[4] - R.footX() * R.R[3]; return h > 0.2 ? Math.atan2(Math.tan(bank) * h - press * Math.cos(roll), h + press * Math.sin(roll) - fore * R.R[3]) : bank; }
export const gripOf = (R: Ride): number => R.mode !== 'stand' ? NaN : Math.abs(R.kind === 'surf' && !R.foil ? stands(R) : fromFeet(R, R.info.bank, R.u[1], R.lat[2] + R.lean0, R.u[0])) / Math.max(0.05, R.top!);
export const balanceOf = (R: Ride): number => R.mode !== 'stand' ? NaN : 1 - R.info.margin;
